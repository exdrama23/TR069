import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ensureMetricsSchema, METRICS_SCHEMA_SQL } from "./migrations";
import { metricsPool } from "./pg";

describe("TimescaleDB migrations e schema de alertas", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("executa migration garantindo coluna region e índice único parcial de alertas ativos", async () => {
        const querySpy = jest.spyOn(metricsPool, "query").mockResolvedValue({ rows: [] } as never);

        await ensureMetricsSchema();

        expect(querySpy).toHaveBeenCalledTimes(1);
        expect(querySpy.mock.calls[0]?.[0]).toBe(METRICS_SCHEMA_SQL);
        expect(METRICS_SCHEMA_SQL).toContain("ADD COLUMN IF NOT EXISTS region");
        expect(METRICS_SCHEMA_SQL).toContain("DELETE FROM alerts a");
        expect(METRICS_SCHEMA_SQL).toContain("USING alerts b");
        expect(METRICS_SCHEMA_SQL).toContain("a.resolved = FALSE");
        expect(METRICS_SCHEMA_SQL).toContain("b.resolved = FALSE");
        expect(METRICS_SCHEMA_SQL).toContain("a.serial_number = b.serial_number");
        expect(METRICS_SCHEMA_SQL).toContain("a.type = b.type");
        expect(METRICS_SCHEMA_SQL).toContain("a.id < b.id");
        expect(METRICS_SCHEMA_SQL).toContain(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_alerts_active_serial_type ON alerts (serial_number, type) WHERE resolved = FALSE",
        );

        const deduplicateIndex = METRICS_SCHEMA_SQL.indexOf("DELETE FROM alerts a");
        const uniqueIndexPos = METRICS_SCHEMA_SQL.indexOf(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_alerts_active_serial_type",
        );
        expect(deduplicateIndex).toBeGreaterThan(-1);
        expect(deduplicateIndex).toBeLessThan(uniqueIndexPos);
    });

    it("mantém timescale-init.sql alinhado com coluna region e índice único parcial em alerts", () => {
        const sqlPath = path.resolve(process.cwd(), "..", "tests", "test-data", "timescale-init.sql");
        const sql = fs.readFileSync(sqlPath, "utf8");

        expect(sql).toContain("region VARCHAR(100) DEFAULT 'GERAL'");
        expect(sql).toContain(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_alerts_active_serial_type ON alerts (serial_number, type) WHERE resolved = FALSE",
        );
    });
});
