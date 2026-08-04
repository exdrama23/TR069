import 'reflect-metadata';
import express from 'express';
import http from 'http';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.config';
import { registerDependencies } from './core/di/register';
import logger from './core/logger/logger';
import connectDB from './infra/database/connection';
import { createSocketServer } from './core/sockets';
import cpeRoutes from './modules/cpe/cpe.routes';
import webhookRoutes from './modules/webhook/webhook.routes';
import auditRoutes from './modules/audit/audit.routes';
import monitoringRoutes from './modules/monitoring/monitoring.routes';
import bulkActionRoutes from './modules/bulk-action/bulk-action.routes';
import templateRoutes from './modules/template/template.routes';
import mapRoutes from './modules/map/map.routes';
import provisioningRoutes from './modules/provisioning/provisioning.routes';
import credentialRoutes from './modules/credential/credential.routes';
import profileRoutes from './modules/profile/profile.routes';
import fileRoutes from './modules/file/file.routes';
import userRoutes from './modules/user/user.routes';
import messageTemplateRoutes from './modules/message-template/message-template.routes';
import serviceRoutes from './modules/service/service.routes';
import settingsRoutes from './modules/settings/settings.routes';
import authRoutes from './modules/auth/auth.routes';
import firmwareRoutes from './modules/firmware/firmware.routes';
import backupRoutes from './modules/backup/backup.routes';
import wifiRoutes from './modules/wifi/wifi.routes';
import swaggerUi from 'swagger-ui-express';
import { generateOpenApiDoc } from './core/config/openapi';
import { errorHandler } from './core/middleware/errorHandler';
import { startScheduledTasks } from './tasks/index';
import './modules/wifi/queues/wifi.worker';
import './modules/firmware/queues/firmware.worker';
import './modules/template/queues/template.worker';
import './modules/bulk-action/queues/bulk-action.worker';
import './modules/backup/queues/backup.worker';
import './modules/bulk-action/queues/scheduler.worker';
import './modules/service/queues/service.worker';
import './modules/monitoring/queues/monitoring.worker';

registerDependencies();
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
  credentials: true,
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
app.use(cookieParser(env.COOKIES_KEY));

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
app.use('/api/automations', provisioningRoutes);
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

// Criar servidor HTTP para Socket.io
const server = http.createServer(app);

// Inicializar Socket.io
const io = createSocketServer(server);
logger.info('Socket.io server initialized');

server.listen(env.PORT, '0.0.0.0', () => {
  logger.info(`Server running on port ${env.PORT}`);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Unhandled Rejection at Promise');
});

process.on('uncaughtException', (error) => {
  logger.error({ error }, 'Uncaught Exception thrown');
  // Em producao, fechar o servidor graciosamente e sair para evitar estado corrompido
  process.exit(1);
});
