import { ScriptValidationResult } from "./types";

export interface IParser {
    readonly language: string;
    parse(script: string): ScriptValidationResult;
}
