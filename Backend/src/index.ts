import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './core/config/env';
import logger from './core/logger/logger';
import connectDB from './core/config/db';
import cpeRoutes from './modules/cpe/routes/cpe.routes';
import webhookRoutes from './modules/webhook/routes/webhook.routes';
import auditRoutes from './modules/audit/routes/audit.routes';
import monitoringRoutes from './modules/monitoring/routes/monitoring.routes';
import bulkActionRoutes from './modules/bulk-action/routes/bulk-action.routes';
import templateRoutes from './modules/template/routes/template.routes';
import mapRoutes from './modules/map/routes/map.routes';
import automationRoutes from './modules/provisioning/routes/provisioning.routes';
import credentialRoutes from './modules/credential/routes/credential.routes';
import profileRoutes from './modules/profile/routes/profile.routes';
import fileRoutes from './modules/file/routes/file.routes';
import userRoutes from './modules/user/routes/user.routes';
import messageTemplateRoutes from './modules/message-template/routes/message-template.routes';
import serviceRoutes from './modules/service/routes/service.routes';
import settingsRoutes from './modules/settings/routes/settings.routes';
import authRoutes from './modules/auth/routes/auth.routes';
import firmwareRoutes from './modules/firmware/routes/firmware.routes';
import backupRoutes from './modules/backup/routes/backup.routes';
import wifiRoutes from './controllers/WifiController';
import swaggerUi from 'swagger-ui-express';
import { generateOpenApiDoc } from './core/config/openapi';
import { errorHandler } from './core/middleware/errorHandler';
import { startScheduledTasks } from './tasks/index';
import './queues/wifiWorker';
import './queues/FirmwareWorker';
import './queues/TemplateWorker';
import './queues/BulkActionWorker';
import './queues/MassBackupWorker';
import './queues/schedulerWorker';
import './queues/serviceWorker';

connectDB();
startScheduledTasks();

const app = express();

app.use(helmet());

const allowedOrigins = env.NODE_ENV === 'production'
  ? [/\.seuprovedor\.com\.br$/]
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));

const globalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Tente novamente em 15 minutos.' },
});

app.use(globalRateLimit);
app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  logger.info({ method: req.method, url: req.url }, 'Incoming request');
  next();
});

app.use('/api/cpes', cpeRoutes);
app.use('/api/cpes', wifiRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/bulk-actions', bulkActionRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/automations', automationRoutes);
app.use('/api/credentials', credentialRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/message-templates', messageTemplateRoutes);
app.use('/api/firmwares', firmwareRoutes);
app.use('/api/backups', backupRoutes);

const swaggerDoc = generateOpenApiDoc();
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
app.get('/api-docs.json', (_req, res) => res.json(swaggerDoc));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.use(errorHandler);

app.listen(env.PORT, '0.0.0.0', () => {
  logger.info(`Server running on port ${env.PORT}`);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Unhandled Rejection at Promise');
});

process.on('uncaughtException', (error) => {
  logger.error({ error }, 'Uncaught Exception thrown');
  // Em produção, você pode querer fechar o servidor graciosamente e sair
});
