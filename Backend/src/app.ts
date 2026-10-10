import "reflect-metadata";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.config";
import logger from "./core/logger/logger";
import cpeRoutes from "./modules/cpe/cpe.routes";
import webhookRoutes from "./modules/webhook/webhook.routes";
import auditRoutes from "./modules/audit/audit.routes";
import monitoringRoutes from "./modules/monitoring/monitoring.routes";
import bulkActionRoutes from "./modules/bulk-action/bulk-action.routes";
import templateRoutes from "./modules/template/template.routes";
import mapRoutes from "./modules/map/map.routes";
import provisioningRoutes from "./modules/provisioning/provisioning.routes";
import credentialRoutes from "./modules/credential/credential.routes";
import profileRoutes from "./modules/profile/profile.routes";
import fileRoutes from "./modules/file/file.routes";
import userRoutes from "./modules/user/user.routes";
import messageTemplateRoutes from "./modules/message-template/message-template.routes";
import serviceRoutes from "./modules/service/service.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import authRoutes from "./modules/auth/auth.routes";
import firmwareRoutes from "./modules/firmware/firmware.routes";
import backupRoutes from "./modules/backup/backup.routes";
import wifiRoutes from "./modules/wifi/wifi.routes";
import csvImportRoutes from "./modules/csv-import/csv-import.routes";
import statusRoutes from "./modules/status/status.routes";
import swaggerUi from "swagger-ui-express";
import { generateOpenApiDoc } from "./core/config/openapi";
import { errorHandler } from "./core/middleware/errorHandler";
import { metricsMiddleware } from "./infra/metrics/metrics.middleware";
import { metricsRegistry } from "./infra/metrics/metrics.registry";

/**
 * Cria e configura a aplicação Express (sem iniciar servidor ou conectar DB).
 */
export function createApp(): express.Express {
  const app = express();

  app.use(helmet());

  const allowedOrigins = env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Origem não permitida pelo CORS"));
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization", "X-XSRF-TOKEN"],
      credentials: true,
      maxAge: 600,
    }),
  );

  const globalRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Muitas requisições. Tente novamente em 15 minutos." },
  });

  app.use(globalRateLimit);
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser(env.COOKIES_KEY));

  app.use((req, _res, next) => {
    logger.info({ method: req.method, url: req.url }, "Incoming request");
    next();
  });

  app.use(metricsMiddleware);

  app.use("/api/cpes", cpeRoutes);
  app.use("/api/cpes", wifiRoutes);
  app.use("/api/csv-import", csvImportRoutes);
  app.use("/api/status", statusRoutes);
  app.use("/api/webhooks", webhookRoutes);
  app.use("/api/audit", auditRoutes);
  app.use("/api/monitoring", monitoringRoutes);
  app.use("/api/bulk-actions", bulkActionRoutes);
  app.use("/api/templates", templateRoutes);
  app.use("/api/map", mapRoutes);
  app.use("/api/automations", provisioningRoutes);
  app.use("/api/credentials", credentialRoutes);
  app.use("/api/profiles", profileRoutes);
  app.use("/api/files", fileRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/services", serviceRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/message-templates", messageTemplateRoutes);
  app.use("/api/firmwares", firmwareRoutes);
  app.use("/api/backups", backupRoutes);

  const swaggerDoc = generateOpenApiDoc();
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDoc));
  app.get("/api-docs.json", (_req, res) => res.json(swaggerDoc));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date() });
  });

  app.get("/metrics", async (req, res) => {
    if (env.METRICS_TOKEN) {
      const auth = req.headers.authorization;
      if (auth !== `Bearer ${env.METRICS_TOKEN}`) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }
    }
    res.set("Content-Type", metricsRegistry.contentType);
    res.send(await metricsRegistry.metrics());
  });

  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
