import { randomUUID } from "crypto";
import Cpe from "../cpe/models/cpe.model";
import AuditLog from "../audit/audit.model";
import { ValidationError, NotFoundError } from "../../core/utils/errorClasses";
import { getCache, setCache, delCache } from "../../shared/cache/index";
import logger from "../../core/logger/logger";
import type { CsvDeviceRow } from "./dto/csv-import.schema";
import { parseBuffer, validateRows, type CsvRowError } from "./csv-import.parse";

const STAGE_TTL_SECONDS = 30 * 60;
const STAGE_PREFIX = "csv-import:";
const PREVIEW_SAMPLE_SIZE = 20;
const PREVIEW_ERRORS_SIZE = 50;

export type { CsvRowError } from "./csv-import.parse";

export interface CsvPreview {
    previewId: string;
    fileName: string;
    total: number;
    valid: number;
    invalid: number;
    skippedDuplicatesInFile: number;
    alreadyExists: number;
    errors: CsvRowError[];
    sample: CsvDeviceRow[];
}

function stageKey(previewId: string): string {
    return `${STAGE_PREFIX}${previewId}`;
}

export class CsvImportService {
    static async preview(file: Express.Multer.File | undefined, fileName: string): Promise<CsvPreview> {
        if (!file?.buffer?.length) throw new ValidationError("Arquivo CSV não enviado.");

        const rawRows = parseBuffer(file.buffer);
        const { valid, errors, skippedDuplicatesInFile } = validateRows(rawRows);

        // Serials que já existem no banco (1 query, não N).
        let alreadyExists = 0;
        if (valid.length > 0) {
            const existing = await Cpe.find({ serialNumber: { $in: valid.map(r => r.serialNumber) } })
                .select("serialNumber")
                .lean();
            alreadyExists = existing.length;
        }

        const previewId = randomUUID();
        await setCache(stageKey(previewId), { fileName, rows: valid }, STAGE_TTL_SECONDS);

        logger.info(
            { previewId, fileName, total: rawRows.length, valid: valid.length, alreadyExists },
            "CSV preview gerado",
        );

        return {
            previewId,
            fileName,
            total: rawRows.length,
            valid: valid.length,
            invalid: errors.filter(e => !e.message.includes("duplicado")).length,
            skippedDuplicatesInFile,
            alreadyExists,
            errors: errors.slice(0, PREVIEW_ERRORS_SIZE),
            sample: valid.slice(0, PREVIEW_SAMPLE_SIZE),
        };
    }

    static async confirm(previewId: string, userEmail: string): Promise<{ jobId: string; queued: number }> {
        const staged = await getCache<{ fileName: string; rows: CsvDeviceRow[] }>(stageKey(previewId));
        if (!staged || !Array.isArray(staged.rows)) {
            throw new NotFoundError("Preview expirado ou inválido — envie o CSV novamente.");
        }

        // Import dinâmico: criar a Queue abre conexões Redis — só quando necessário,
        // nunca no load do módulo (evita estourar o limite de clientes em testes).
        const { csvImportQueue } = await import("./queues/csv-import.queue");
        const job = await csvImportQueue.add("import-devices", {
            previewId,
            fileName: staged.fileName,
            userEmail,
        });

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "CSV-IMPORT",
            action: "CSV Import Enfileirado",
            details: `Importação "${staged.fileName}" enfileirada com ${staged.rows.length} dispositivos (job ${job.id}).`,
            user: userEmail,
            timestamp: new Date(),
        });

        return { jobId: String(job.id), queued: staged.rows.length };
    }

    static async jobStatus(
        jobId: string,
    ): Promise<{ state: string; progress: number; result?: unknown; failedReason?: string }> {
        const { csvImportQueue } = await import("./queues/csv-import.queue");
        const job = await csvImportQueue.getJob(jobId);
        if (!job) throw new NotFoundError("Job de importação");
        const state = await job.getState();
        const progress = typeof job.progress === "number" ? job.progress : 0;
        return {
            state,
            progress,
            result: job.returnvalue ?? undefined,
            failedReason: job.failedReason || undefined,
        };
    }

    static async consumeStaged(previewId: string): Promise<{ fileName: string; rows: CsvDeviceRow[] } | null> {
        const key = stageKey(previewId);
        const staged = await getCache<{ fileName: string; rows: CsvDeviceRow[] }>(key);
        if (staged) await delCache(key);
        return staged;
    }
}
