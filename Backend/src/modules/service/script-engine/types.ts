export const SUPPORTED_LANGUAGES = ["javascript", "python", "go"] as const;
export type ScriptLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const LANGUAGE_LABELS: Record<ScriptLanguage, string> = {
    javascript: "JavaScript",
    python: "Python",
    go: "Go",
};

export interface ParsedValueLiteral {
    type: "literal";
    value: string;
}

export interface ParsedValueVariable {
    type: "variable";
    name: string;
}

export type ParsedValue = ParsedValueLiteral | ParsedValueVariable;

export interface ParsedCommand {
    function: "set";
    path: string;
    value: ParsedValue;
    line: number;
    column: number;
}

export interface ValidationError {
    line: number;
    column: number;
    message: string;
    code:
        | "SYNTAX_ERROR"
        | "FORBIDDEN_FUNCTION"
        | "INVALID_ARGUMENT"
        | "UNDEFINED_VARIABLE"
        | "PATH_NOT_ALLOWED"
        | "LIMIT_EXCEEDED";
}

export interface ValidationWarning {
    message: string;
    code: "UNUSED_VARIABLE" | "EMPTY_SCRIPT" | "DUPLICATE_PATH" | "LANGUAGE_MISMATCH";
}

export interface ScriptStats {
    lines: number;
    commands: number;
    characters: number;
}

export interface ScriptValidationResult {
    valid: boolean;
    commands: ParsedCommand[];
    errors: ValidationError[];
    warnings: ValidationWarning[];
    stats: ScriptStats;
    suggestedLanguage?: ScriptLanguage;
}

export const SCRIPT_LIMITS = {
    maxChars: 10_000,
    maxLines: 200,
    maxCommands: 50,
};

export const ALLOWED_FUNCTIONS = ["set"] as const;
