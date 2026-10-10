import { Worker, Job } from "bullmq";
import redisConfig from "../../../infra/redis/config";
import { registerWorker } from "../../../infra/queues/registry";
import logger from "../../../core/logger/logger";
import Cpe from "../../cpe/models/cpe.model";
import AuditLog from "../../audit/audit.model";
import { CsvImportService } from "../csv-import.service";
import type { CsvDeviceRow } from "../dto/csv-import.schema";

const INSERT_BATCH_SIZE = 500;

function toDoc(row: CsvDeviceRow): Record<string, unknown> {
    const doc: Record<string, unknown> = {
        serialNumber: row.serialNumber,
        modelName: row.modelName,
        status: "Pending",
        genieAcsId: null,
    };
    if (row.ipAddress) doc.ipAddress = row.ipAddress;
    if (row.pppoeUser) doc.pppoeUser = row.pppoeUser;
    if (row.city) doc.city = row.city;
    if (row.address) doc.address = row.address;
    if (row.state) doc.state = row.state;
    return doc;
}

export const csvImportWorker = new Worker(
    "csv-import-queue",
    async (job: Job<{ previewId: string; fileName: string; userEmail: string }>) => {
        const { previewId, fileName, userEmail } = job.data;

        const staged = await CsvImportService.consumeStaged(previewId);
        if (!staged) {
            throw new Error("Preview expirado — envie o CSV novamente.");
        }

        const rows = staged.rows;
        let inserted = 0;
        let skipped = 0;

        logger.info({ jobId: job.id, fileName, total: rows.length }, "Importação CSV iniciada");

        for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
            const batch = rows.slice(i, i + INSERT_BATCH_SIZE).map(toDoc);
            try {
                const created = await Cpe.insertMany(batch, { ordered: false });
                inserted += created.length;
            } catch (error: unknown) {
                // ordered:false: inseridos vão, duplicados (11000) são contados e pulados.
                const mongoError = error as {
                    insertedDocs?: unknown[];
                    result?: { nInserted?: number };
                    writeErrors?: Array<{ code?: number }>;
                };
                const docs = mongoError?.insertedDocs?.length ?? mongoError?.result?.nInserted ?? 0;
                const writeErrors: Array<{ code?: number }> = mongoError?.writeErrors ?? [];
                const dupes = writeErrors.filter(e => e.code === 11000).length;
                const realErrors = writeErrors.filter(e => e.code !== 11000);
                inserted += docs;
                skipped += dupes;
                if (realErrors.length > 0) {
                    logger.error(
                        { jobId: job.id, realErrors: realErrors.length },
                        "Erros reais no lote CSV — abortando",
                    );
                    throw error;
                }
            }

            const done = Math.min(i + INSERT_BATCH_SIZE, rows.length);
            await job.updateProgress(Math.round((done / rows.length) * 100));
        }

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "CSV-IMPORT",
            action: "CSV Import Concluído",
            details: `Importação "${fileName}" concluída: ${inserted} criados, ${skipped} duplicados ignorados, de ${rows.length} linhas.`,
            user: userEmail,
            timestamp: new Date(),
        });

        logger.info({ jobId: job.id, fileName, inserted, skipped }, "Importação CSV concluída");
        return { inserted, skipped, total: rows.length };
    },
    {
        connection: redisConfig,
        concurrency: 2,
    },
);

csvImportWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Importação CSV falhou");
});

registerWorker(csvImportWorker);
