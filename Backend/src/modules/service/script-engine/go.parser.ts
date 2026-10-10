import { IParser } from "./parser.interface";
import {
    ScriptValidationResult,
    ParsedCommand,
    ParsedValue,
    ValidationError,
    ValidationWarning,
    ALLOWED_FUNCTIONS,
    SCRIPT_LIMITS,
} from "./types";

type Token =
    | { type: "IDENTIFIER"; value: string; line: number; col: number }
    | { type: "STRING"; value: string; line: number; col: number }
    | { type: "LPAREN"; line: number; col: number }
    | { type: "RPAREN"; line: number; col: number }
    | { type: "DOT"; line: number; col: number }
    | { type: "COMMA"; line: number; col: number }
    | { type: "SEMICOLON"; line: number; col: number }
    | { type: "EOF"; line: number; col: number };

export class GoParser implements IParser {
    readonly language = "go";

    parse(script: string): ScriptValidationResult {
        const errors: ValidationError[] = [];
        const commands: ParsedCommand[] = [];
        const warnings: ValidationWarning[] = [];

        const stats = {
            lines: script.split("\n").length,
            characters: script.length,
            commands: 0,
        };

        if (stats.lines > SCRIPT_LIMITS.maxLines) {
            errors.push({
                line: SCRIPT_LIMITS.maxLines,
                column: 1,
                message: `Script excede o limite de ${SCRIPT_LIMITS.maxLines} linhas (${stats.lines}).`,
                code: "LIMIT_EXCEEDED",
            });
            return { valid: false, commands: [], errors, warnings: warnings, stats };
        }
        if (stats.characters > SCRIPT_LIMITS.maxChars) {
            errors.push({
                line: 1,
                column: 1,
                message: `Script excede o limite de ${SCRIPT_LIMITS.maxChars} caracteres (${stats.characters}).`,
                code: "LIMIT_EXCEEDED",
            });
            return { valid: false, commands: [], errors, warnings: warnings, stats };
        }

        const tokens = this.tokenize(script, errors);
        if (errors.length > 0) {
            return { valid: false, commands: [], errors, warnings: warnings, stats };
        }

        this.parseStatements(tokens, 0, commands, errors, warnings);

        if (commands.length > SCRIPT_LIMITS.maxCommands) {
            errors.push({
                line: 1,
                column: 1,
                message: `Script excede o limite de ${SCRIPT_LIMITS.maxCommands} comandos (${commands.length}).`,
                code: "LIMIT_EXCEEDED",
            });
            return { valid: false, commands: [], errors, warnings: warnings, stats };
        }

        stats.commands = commands.length;
        return {
            valid: errors.length === 0,
            commands,
            errors,
            warnings: warnings,
            stats,
        };
    }

    private tokenize(source: string, errors: ValidationError[]): Token[] {
        const tokens: Token[] = [];
        let i = 0;
        let line = 1;
        let col = 1;

        while (i < source.length) {
            const ch = source[i]!;
            const startCol = col;

            if (ch === "\n") {
                line++;
                col = 1;
                i++;
                continue;
            }
            if (ch === " " || ch === "\t" || ch === "\r") {
                col++;
                i++;
                continue;
            }

            if (ch === "(") {
                tokens.push({ type: "LPAREN", line, col });
                col++;
                i++;
                continue;
            }
            if (ch === ")") {
                tokens.push({ type: "RPAREN", line, col });
                col++;
                i++;
                continue;
            }
            if (ch === ".") {
                tokens.push({ type: "DOT", line, col });
                col++;
                i++;
                continue;
            }
            if (ch === ",") {
                tokens.push({ type: "COMMA", line, col });
                col++;
                i++;
                continue;
            }
            if (ch === ";") {
                tokens.push({ type: "SEMICOLON", line, col });
                col++;
                i++;
                continue;
            }

            if (ch === "/" && i + 1 < source.length && source[i + 1] === "/") {
                while (i < source.length && source[i] !== "\n") {
                    i++;
                    col++;
                }
                continue;
            }

            if (ch === "/" && i + 1 < source.length && source[i + 1] === "*") {
                i += 2;
                col += 2;
                while (i + 1 < source.length) {
                    if (source[i] === "*" && source[i + 1] === "/") {
                        i += 2;
                        col += 2;
                        break;
                    }
                    if (source[i] === "\n") {
                        line++;
                        col = 1;
                    } else {
                        col++;
                    }
                    i++;
                }
                continue;
            }

            if (ch === '"') {
                let str = "";
                col++;
                i++;
                let closed = false;
                while (i < source.length) {
                    if (source[i] === "\\") {
                        str += source[i];
                        if (i + 1 < source.length) {
                            str += source[i + 1];
                            i++;
                            col++;
                        }
                        i++;
                        col++;
                        continue;
                    }
                    if (source[i] === '"') {
                        closed = true;
                        i++;
                        col++;
                        break;
                    }
                    if (source[i] === "\n") {
                        line++;
                        col = 1;
                    } else {
                        col++;
                    }
                    str += source[i];
                    i++;
                }
                if (!closed) {
                    errors.push({ line, column: startCol, message: "String não foi fechada.", code: "SYNTAX_ERROR" });
                    return tokens;
                }
                tokens.push({ type: "STRING", value: str, line, col: startCol });
                continue;
            }

            if (ch === "`") {
                let str = "";
                col++;
                i++;
                let closed = false;
                while (i < source.length) {
                    if (source[i] === "`") {
                        closed = true;
                        i++;
                        col++;
                        break;
                    }
                    if (source[i] === "\n") {
                        line++;
                        col = 1;
                    } else {
                        col++;
                    }
                    str += source[i];
                    i++;
                }
                if (!closed) {
                    errors.push({
                        line,
                        column: startCol,
                        message: "String raw não foi fechada.",
                        code: "SYNTAX_ERROR",
                    });
                    return tokens;
                }
                tokens.push({ type: "STRING", value: str, line, col: startCol });
                continue;
            }

            if (/[a-zA-Z_]/.test(ch)) {
                let word = "";
                while (i < source.length && /[a-zA-Z0-9_]/.test(source[i]!)) {
                    word += source[i]!;
                    i++;
                    col++;
                }
                tokens.push({ type: "IDENTIFIER", value: word, line, col: startCol });
                continue;
            }

            errors.push({ line, column: col, message: `Caractere inesperado "${ch}".`, code: "SYNTAX_ERROR" });
            col++;
            i++;
        }

        tokens.push({ type: "EOF", line, col });
        return tokens;
    }

    private parseStatements(
        tokens: Token[],
        pos: number,
        commands: ParsedCommand[],
        errors: ValidationError[],
        _warnings: ValidationWarning[],
    ): void {
        while (pos < tokens.length) {
            const t = tokens[pos]!;

            if (t.type === "EOF") break;
            if (t.type === "SEMICOLON") {
                pos++;
                continue;
            }

            if (t.type === "IDENTIFIER") {
                if (!(ALLOWED_FUNCTIONS as readonly string[]).includes(t.value)) {
                    errors.push({
                        line: t.line,
                        column: t.col,
                        message: `Função "${t.value}" não permitida. Use apenas ${ALLOWED_FUNCTIONS.map(f => `${f}()`).join(", ")}.`,
                        code: "FORBIDDEN_FUNCTION",
                    });
                    pos++;
                    continue;
                }

                const cmd = this.parseCall(tokens, pos, errors);
                if (cmd) commands.push(cmd);
                pos = this.skipToSemicolon(tokens, pos + 1);
                continue;
            }

            errors.push({
                line: t.line,
                column: t.col,
                message: "Instrução não permitida. Use apenas chamadas de função como set().",
                code: "FORBIDDEN_FUNCTION",
            });
            pos++;
        }
    }

    private parseCall(tokens: Token[], pos: number, errors: ValidationError[]): ParsedCommand | null {
        const funcToken = tokens[pos]!;
        const next = tokens[pos + 1];
        if (!next || next.type !== "LPAREN") {
            errors.push({
                line: funcToken.line,
                column: funcToken.col,
                message: 'Esperado "(" após nome da função.',
                code: "SYNTAX_ERROR",
            });
            return null;
        }

        const closeParen = this.findCloseParen(tokens, pos + 2);
        if (closeParen < 0) {
            errors.push({
                line: funcToken.line,
                column: funcToken.col,
                message: "Parêntese não fechado.",
                code: "SYNTAX_ERROR",
            });
            return null;
        }

        const argsTokens = tokens.slice(pos + 2, closeParen);
        const args = this.extractArgs(argsTokens);
        if (args.length !== 2) {
            errors.push({
                line: funcToken.line,
                column: funcToken.col,
                message: `set() requer exatamente 2 argumentos: path e value. Recebeu ${args.length}.`,
                code: "INVALID_ARGUMENT",
            });
            return null;
        }

        const pathArgTokens = args[0]!;
        if (pathArgTokens.length !== 1 || pathArgTokens[0]!.type !== "STRING") {
            errors.push({
                line: pathArgTokens[0]?.line || funcToken.line,
                column: pathArgTokens[0]?.col || funcToken.col,
                message: "O primeiro argumento de set() deve ser uma string literal (caminho TR-069).",
                code: "INVALID_ARGUMENT",
            });
            return null;
        }

        const path = pathArgTokens[0]!.value;
        const value = this.parseValueTokens(args[1]!);

        if (!value) {
            errors.push({
                line: args[1]![0]?.line || funcToken.line,
                column: args[1]![0]?.col || funcToken.col,
                message: "Valor inválido em set(). Use string literal ou variables.{nome}.",
                code: "INVALID_ARGUMENT",
            });
            return null;
        }

        return {
            function: "set",
            path,
            value,
            line: funcToken.line,
            column: funcToken.col,
        };
    }

    private parseValueTokens(toks: Token[]): ParsedValue | null {
        if (toks.length === 1 && toks[0]!.type === "STRING") {
            return { type: "literal", value: toks[0]!.value };
        }

        if (
            toks.length === 3 &&
            toks[0]!.type === "IDENTIFIER" &&
            toks[0]!.value === "variables" &&
            toks[1]!.type === "DOT" &&
            toks[2]!.type === "IDENTIFIER"
        ) {
            return { type: "variable", name: toks[2]!.value };
        }

        return null;
    }

    private findCloseParen(tokens: Token[], start: number): number {
        let depth = 1;
        for (let i = start; i < tokens.length; i++) {
            const t = tokens[i]!;
            if (t.type === "LPAREN") depth++;
            if (t.type === "RPAREN") {
                depth--;
                if (depth === 0) return i;
            }
        }
        return -1;
    }

    private extractArgs(tokens: Token[]): Token[][] {
        const args: Token[][] = [];
        let current: Token[] = [];
        for (const t of tokens) {
            if (t.type === "COMMA") {
                if (current.length > 0) args.push(current);
                current = [];
            } else {
                current.push(t);
            }
        }
        if (current.length > 0) args.push(current);
        return args;
    }

    private skipToSemicolon(tokens: Token[], start: number): number {
        for (let i = start; i < tokens.length; i++) {
            const t = tokens[i]!;
            if (t.type === "SEMICOLON" || t.type === "EOF") return i + 1;
        }
        return tokens.length;
    }
}
