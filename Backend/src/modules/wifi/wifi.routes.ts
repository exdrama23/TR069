import { Request, Response, Router } from "express";
import { z } from "zod";
import logger from "../../core/logger/logger";
import { container } from "../../core/di/container";
import { WifiConfigService } from "./services/wifi-config.service";
import { wifiConfigQueue } from "./queues/wifi.queue";
import { WifiRadioSettingsSchema, WifiAccessPointSettingsSchema } from "./types/wifi.schemas";
import AuditLog from "../audit/audit.model";
import { authMiddleware } from "../../core/middleware/auth";
import { csrfMiddleware } from "../../core/middleware/csrf";
import { requirePermissions } from "../../core/middleware/applyRoute";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { AuthRequest } from "../../core/middleware/types";
import { qs } from "../../core/utils/query";

const router: Router = Router();

router.use(authMiddleware);

router.get("/:id/wifi", requirePermissions(PERMISSIONS.WIFI_VIEW), async (req: Request, res: Response) => {
    try {
        const id = qs(req.params.id);
        if (!id) {
            return res.status(400).json({ error: "Invalid device ID" });
        }
        const settings = await container.resolve(WifiConfigService).getWifiSettings(id);
        res.json(settings);
    } catch (error: unknown) {
        logger.error({ error, deviceId: req.params.id }, "Failed to get Wi-Fi settings");
        res.status(500).json({ error: error instanceof Error ? error.message : "Internal Server Error" });
    }
});

router.post(
    "/:id/wifi/:band",
    requirePermissions(PERMISSIONS.WIFI_MANAGE),
    csrfMiddleware,
    async (req: Request, res: Response) => {
    try {
        const id = qs(req.params.id);
        const band = qs(req.params.band);
        if (!id || !band) {
            return res.status(400).json({ error: "Invalid device ID or band" });
        }
        const { radioSettings, accessPointSettings } = req.body;

        const radioIndex = band === "2.4ghz" ? "1" : "2";

        const validatedRadio = WifiRadioSettingsSchema.parse({
            ...radioSettings,
            deviceId: id,
            radioIndex,
            band: band === "2.4ghz" ? "2.4GHz" : "5GHz",
        });

        const validatedAP = WifiAccessPointSettingsSchema.parse({
            ...accessPointSettings,
            deviceId: id,
            apIndex: radioIndex,
        });

        if (validatedAP.password === "********" || validatedAP.password === "••••••••") {
            delete validatedAP.password;
        }

        logger.info({ deviceId: id, band }, "Wi-Fi configuration update requested");

        const job = await wifiConfigQueue.add(`wifi_config_${id}_${band}`, {
            deviceId: id,
            radioSettings: validatedRadio,
            accessPointSettings: validatedAP,
            userId: (req as AuthRequest).user?.sub,
        });

        const sanitizedDetails = {
            ...validatedRadio,
            ssid: validatedAP.ssid,
            apIndex: validatedAP.apIndex,
        };

        await AuditLog.create({
            deviceId: id,
            action: `wifi_update_${band}`,
            details: JSON.stringify(sanitizedDetails),
            user: (req as AuthRequest).user?.email || "System",
            timestamp: new Date(),
        });

        res.status(202).json({
            jobId: job.id,
            deviceId: id,
            status: "accepted",
            message: `Wi-Fi ${band} configuration update enqueued.`,
        });
    } catch (error: unknown) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: "Validation Error", details: error.issues });
        }
        logger.error({ error }, "Failed to enqueue Wi-Fi update");
        res.status(500).json({ error: error instanceof Error ? error.message : "Internal Server Error" });
    }
});

router.get("/:id/wifi/job/:jobId", requirePermissions(PERMISSIONS.WIFI_VIEW), async (req: Request, res: Response) => {
    try {
        const jobId = qs(req.params.jobId);
        if (!jobId) {
            return res.status(400).json({ error: "Invalid job ID" });
        }
        const job = await wifiConfigQueue.getJob(jobId);

        if (!job) {
            return res.status(404).json({ error: "Job not found" });
        }

        const state = await job.getState();
        const result = job.returnvalue;
        const failedReason = job.failedReason;

        res.json({
            jobId,
            status: state,
            result,
            error: state === "failed" ? failedReason : null,
        });
    } catch (error: unknown) {
        res.status(500).json({ error: error instanceof Error ? error.message : "Internal Server Error" });
    }
});

export { router as wifiRoutes };
export default router;
