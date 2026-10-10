import { parse } from "csv-parse/sync";
import { ValidationError } from "../../core/utils/errorClasses";
import { csvDeviceRowSchema, type CsvDeviceRow } from "./dto/csv-import.schema";

export interface CsvRowError {
    line: number;
    serialNumber?: string;
    message: string;
}

export interface ParsedCsv {
    total: number;
    valid: CsvDeviceRow[];
    errors: CsvRowError[];
    skippedDuplicatesInFile: number;
}

/**
 * Núcleo puro do import CSV: parse + validação, sem I/O.
 * Propositalmente sem imports de banco/cache/fila para ser
 * unit-testável de forma hermética.
 */
export function parseBuffer(buffer: Buffer): Record<string, string>[] {
    const text = buffer.toString("utf-8");
    const attempts: Array<"," | ";"> = [",", ";"];
    for (const delimiter of attempts) {
        try {
            const records = parse(text, {
                columns: true,
                skip_empty_lines: true,
                trim: true,
                bom: true,
                delimiter,
            }) as Record<string, string>[];
            const first = records[0];
            if (first && Object.keys(first).length > 1) return records;
            // Delimitador errado gera 1 coluna só — tenta o próximo.
        } catch {
            // Parse falhou com este delimitador — tenta o próximo.
        }
    }
    throw new ValidationError(
        "Não foi possível interpretar o CSV (use vírgula ou ponto-e-vírgula como separador, com linha de cabeçalho).",
    );
}

export function normalizeRow(raw: Record<string, string>): Record<string, string> {
    const lowered: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
        lowered[key.trim().toLowerCase()] = typeof value === "string" ? value : String(value ?? "");
    }
    return {
        serialNumber: lowered["serialnumber"] ?? "",
        modelName: lowered["modelname"] ?? lowered["model"] ?? "",
        ipAddress: lowered["ipaddress"] ?? lowered["ip"] ?? "",
        pppoeUser: lowered["pppoeuser"] ?? lowered["pppoe"] ?? lowered["login"] ?? "",
        city: lowered["city"] ?? lowered["cidade"] ?? "",
        address: lowered["address"] ?? lowered["endereco"] ?? lowered["endereço"] ?? "",
        state: lowered["state"] ?? lowered["estado"] ?? lowered["uf"] ?? "",
    };
}

export function validateRows(rawRows: Record<string, string>[]): ParsedCsv {
    const errors: CsvRowError[] = [];
    const valid: CsvDeviceRow[] = [];
    const seen = new Set<string>();
    let skippedDuplicatesInFile = 0;

    rawRows.forEach((raw, index) => {
        const line = index + 2; // +1 cabeçalho, +1 base-1
        const normalized = normalizeRow(raw);
        const parsed = csvDeviceRowSchema.safeParse(normalized);
        if (!parsed.success) {
            errors.push({
                line,
                serialNumber: normalized.serialNumber || undefined,
                message: parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "),
            });
            return;
        }
        const serial = parsed.data.serialNumber;
        if (seen.has(serial)) {
            skippedDuplicatesInFile++;
            errors.push({ line, serialNumber: serial, message: "serialNumber duplicado no arquivo (ignorado)." });
            return;
        }
        seen.add(serial);
        valid.push(parsed.data);
    });

    return { total: rawRows.length, valid, errors, skippedDuplicatesInFile };
}
