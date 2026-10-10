import { parseScript } from "./index";
import { isPathAllowed } from "./whitelist";
import { ScriptLanguage, ValidationError } from "./types";

interface ExecutionContext {
    language: ScriptLanguage | string;
    script: string;
    variables: Record<string, string>;
    extraPathPrefixes?: string[] | undefined;
}

interface SetParameterTask {
    path: string;
    value: string;
}

export interface ExecutionResult {
    success: boolean;
    tasks: SetParameterTask[];
    errors: ValidationError[];
    resolvedVariables: string[];
}

export function prepareExecution(context: ExecutionContext): ExecutionResult {
    const { language, script, variables, extraPathPrefixes = [] } = context;

    const parseResult = parseScript(language, script);
    if (!parseResult.valid) {
        return { success: false, tasks: [], errors: parseResult.errors, resolvedVariables: [] };
    }

    const errors: ValidationError[] = [];
    const tasks: SetParameterTask[] = [];
    const resolvedVariables: string[] = [];

    for (const cmd of parseResult.commands) {
        if (!isPathAllowed(cmd.path, extraPathPrefixes)) {
            errors.push({
                line: cmd.line,
                column: cmd.column,
                message: `Caminho "${cmd.path}" não está na whitelist de parâmetros TR-069 permitidos.`,
                code: "PATH_NOT_ALLOWED",
            });
            continue;
        }

        let resolvedValue: string;
        if (cmd.value.type === "literal") {
            resolvedValue = cmd.value.value;
        } else {
            const varValue = variables[cmd.value.name];
            if (varValue === undefined) {
                errors.push({
                    line: cmd.line,
                    column: cmd.column,
                    message: `Variável "${cmd.value.name}" não foi fornecida para execução.`,
                    code: "UNDEFINED_VARIABLE",
                });
                continue;
            }
            resolvedValue = varValue;
            resolvedVariables.push(cmd.value.name);
        }

        tasks.push({ path: cmd.path, value: resolvedValue });
    }

    return {
        success: errors.length === 0,
        tasks,
        errors,
        resolvedVariables: [...new Set(resolvedVariables)],
    };
}
