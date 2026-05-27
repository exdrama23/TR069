import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import logger from './services/logger';
import connectDB from './config/db';
import cpeRoutes from './routes/cpe.routes';
import webhookRoutes from './routes/webhook.routes';
import auditRoutes from './routes/audit.routes';
import monitoringRoutes from './routes/monitoring.routes';
import bulkActionRoutes from './routes/bulkAction.routes';
import templateRoutes from './routes/template.routes';
import mapRoutes from './routes/map.routes';
import automationRoutes from './routes/automation.routes';
import credentialRoutes from './routes/credential.routes';
import profileRoutes from './routes/profile.routes';
import fileRoutes from './routes/file.routes';
import userRoutes from './routes/user.routes';
import serviceRoutes from './routes/service.routes';
import settingsRoutes from './routes/settings.routes';
import authRoutes from './routes/auth.routes';
import wifiRoutes from './controllers/WifiController';
import './queues/wifiWorker';

connectDB();

const app = express();
const PORT = env.PORT;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info({ method: req.method, url: req.url }, 'Incoming request');
  next();
});

app.use('/api/cpes', cpeRoutes);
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
app.use('/api/devices', wifiRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});
