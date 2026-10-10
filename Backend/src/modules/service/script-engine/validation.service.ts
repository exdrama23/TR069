import { parseScript, getParser } from "./index";
import { isPathAllowed } from "./whitelist";
import { ScriptLanguage, SUPPORTED_LANGUAGES, ScriptValidationResult, ValidationError, ParsedCommand } from "./types";

interface ValidateOptions {
    language: ScriptLanguage | string;
    script: string;
    allowedVariables?: string[] | undefined;
    extraPathPrefixes?: string[] | undefined;
}

export function validateScript(options: ValidateOptions): ScriptValidationResult {
    const { language, script, allowedVariables, extraPathPrefixes = [] } = options;

    let result = parseScript(language, script);

    if (!result.valid) {
        const match = detectLanguageMismatch(language, script);
        if (match) {
            result = {
                ...result,
                suggestedLanguage: match,
                warnings: [
                    ...result.warnings,
                    {
                        message: `Parece que este script foi escrito em ${match}. Altere a linguagem de script para "${match}" para corrigir os erros de sintaxe.`,
                        code: "LANGUAGE_MISMATCH",
                    },
                ],
            };
        }
        return result;
    }

    const variableErrors: ValidationError[] = [];

    for (const cmd of result.commands) {
        checkPathAllowed(cmd, variableErrors, extraPathPrefixes);
        checkVariablesDefined(cmd, variableErrors, allowedVariables);
    }

    if (variableErrors.length > 0) {
        return {
            ...result,
            valid: false,
            errors: [...result.errors, ...variableErrors],
        };
    }

    return result;
}

function detectLanguageMismatch(selectedLang: string, script: string): ScriptLanguage | null {
    const others = SUPPORTED_LANGUAGES.filter(l => l !== selectedLang);

    for (const lang of others) {
        const parser = getParser(lang);
        if (!parser) continue;

        try {
            const r = parser.parse(script);
            if (r.valid && r.commands.length > 0) {
                return lang;
            }
        } catch {
            // Parser not available or validation failed, try next
        }
    }

    return null;
}

function checkPathAllowed(cmd: ParsedCommand, errors: ValidationError[], extraPrefixes: string[]): void {
    if (!isPathAllowed(cmd.path, extraPrefixes)) {
        errors.push({
            line: cmd.line,
            column: cmd.column,
            message: `Caminho "${cmd.path}" não está na whitelist de parâmetros TR-069 permitidos.`,
            code: "PATH_NOT_ALLOWED",
        });
    }
}

function checkVariablesDefined(
    cmd: ParsedCommand,
    errors: ValidationError[],
    allowedVariables: string[] | undefined,
): void {
    if (cmd.value.type !== "variable" || allowedVariables === undefined) return;

    if (allowedVariables.length === 0 || !allowedVariables.includes(cmd.value.name)) {
        errors.push({
            line: cmd.line,
            column: cmd.column,
            message: `Variável "${cmd.value.name}" não está definida na lista de variáveis do serviço.`,
            code: "UNDEFINED_VARIABLE",
        });
    }
}
