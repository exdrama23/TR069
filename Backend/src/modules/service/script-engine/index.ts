import { IParser } from "./parser.interface";
import { JavaScriptParser } from "./javascript.parser";
import { PythonParser } from "./python.parser";
import { GoParser } from "./go.parser";
import { ScriptLanguage, ScriptValidationResult } from "./types";

const parsers = new Map<string, IParser>();

[JavaScriptParser, PythonParser, GoParser].forEach(ParserClass => {
    const instance = new ParserClass();
    parsers.set(instance.language, instance);
});

export function getParser(language: string): IParser | undefined {
    return parsers.get(language);
}

export function parseScript(language: ScriptLanguage | string, script: string): ScriptValidationResult {
    const parser = getParser(language);
    if (!parser) {
        return {
            valid: false,
            commands: [],
            errors: [
                {
                    line: 1,
                    column: 1,
                    message: `Linguagem "${language}" não suportada. Use: javascript, python ou go.`,
                    code: "SYNTAX_ERROR",
                },
            ],
            warnings: [],
            stats: { lines: 0, commands: 0, characters: 0 },
        };
    }
    return parser.parse(script);
}

export type { IParser } from "./parser.interface";
