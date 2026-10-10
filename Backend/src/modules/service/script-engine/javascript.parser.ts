import * as acorn from "acorn";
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

export class JavaScriptParser implements IParser {
    readonly language = "javascript";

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

        let ast: acorn.Program;
        try {
            ast = acorn.parse(script, { ecmaVersion: 2020, locations: true, sourceType: "script" });
        } catch (e: unknown) {
            const acornError = e as { loc?: { line?: number; column?: number }; message?: string };
            const line = acornError.loc?.line || 1;
            const col = acornError.loc?.column || 1;
            errors.push({
                line,
                column: col,
                message: `Erro de sintaxe: ${acornError.message?.replace(/\(\d+:\d+\)/, "").trim() || "Expressão inválida"}`,
                code: "SYNTAX_ERROR",
            });
            return { valid: false, commands: [], errors, warnings: warnings, stats };
        }

        if (!ast.body || ast.body.length === 0) {
            warnings.push({ message: "Script vazio. Nenhum comando será executado.", code: "EMPTY_SCRIPT" });
            return { valid: true, commands: [], errors, warnings: warnings, stats };
        }

        for (const node of ast.body) {
            if (node.type !== "ExpressionStatement") {
                errors.push({
                    line: node.loc?.start?.line || 1,
                    column: node.loc?.start?.column || 1,
                    message: "Instrução não permitida. Use apenas chamadas de função como set().",
                    code: "FORBIDDEN_FUNCTION",
                });
                continue;
            }

            const expr = node.expression;
            if (expr.type !== "CallExpression") {
                errors.push({
                    line: node.loc?.start?.line || 1,
                    column: node.loc?.start?.column || 1,
                    message: "Expressão não permitida. Use apenas chamadas de função como set().",
                    code: "FORBIDDEN_FUNCTION",
                });
                continue;
            }

            const callee = expr.callee;
            if (callee.type !== "Identifier" || !(ALLOWED_FUNCTIONS as readonly string[]).includes(callee.name)) {
                errors.push({
                    line: callee.loc?.start?.line || 1,
                    column: callee.loc?.start?.column || 1,
                    message: `Função "${callee.type === "Identifier" ? callee.name : "<expressão>"}" não permitida. Use apenas ${ALLOWED_FUNCTIONS.map(f => `${f}()`).join(", ")}.`,
                    code: "FORBIDDEN_FUNCTION",
                });
                continue;
            }

            if (expr.arguments.length !== 2) {
                errors.push({
                    line: node.loc?.start?.line || 1,
                    column: node.loc?.start?.column || 1,
                    message: `set() requer exatamente 2 argumentos: path e value. Recebeu ${expr.arguments.length}.`,
                    code: "INVALID_ARGUMENT",
                });
                continue;
            }

            const pathArg = expr.arguments[0]!;
            if (pathArg.type !== "Literal" || typeof pathArg.value !== "string") {
                errors.push({
                    line: pathArg.loc?.start?.line || 1,
                    column: pathArg.loc?.start?.column || 1,
                    message: "O primeiro argumento de set() deve ser uma string literal (caminho TR-069).",
                    code: "INVALID_ARGUMENT",
                });
                continue;
            }

            const path: string = pathArg.value as string;
            const valueArg = expr.arguments[1]!;
            if (valueArg.type === "SpreadElement") {
                errors.push({
                    line: valueArg.loc?.start?.line || 1,
                    column: valueArg.loc?.start?.column || 1,
                    message: "Operador spread não é permitido em set().",
                    code: "INVALID_ARGUMENT",
                });
                continue;
            }
            const parsedValue = this.parseValueExpression(valueArg);

            if (!parsedValue) {
                errors.push({
                    line: valueArg.loc?.start?.line || 1,
                    column: valueArg.loc?.start?.column || 1,
                    message: 'Valor inválido em set(). Use string literal ou variables.{nome} / variables["{nome}"].',
                    code: "INVALID_ARGUMENT",
                });
                continue;
            }

            commands.push({
                function: "set",
                path,
                value: parsedValue,
                line: node.loc?.start?.line || 1,
                column: node.loc?.start?.column || 1,
            });
        }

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

    private parseValueExpression(node: acorn.Expression): ParsedValue | null {
        if (node.type === "Literal" && typeof node.value === "string") {
            return { type: "literal", value: node.value };
        }

        if (node.type === "MemberExpression") {
            const obj = node.object;
            if (obj.type !== "Identifier" || obj.name !== "variables") {
                return null;
            }

            let varName: string | null = null;
            if (!node.computed && node.property.type === "Identifier") {
                varName = node.property.name;
            } else if (node.computed && node.property.type === "Literal" && typeof node.property.value === "string") {
                varName = node.property.value as string;
            }

            if (varName) {
                return { type: "variable", name: varName };
            }
        }

        return null;
    }
}
