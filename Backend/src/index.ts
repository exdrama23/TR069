import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db';
import cpeRoutes from './routes/cpe.routes';
import webhookRoutes from './routes/webhook.routes';
import auditRoutes from './routes/audit.routes';
import monitoringRoutes from './routes/monitoring.routes';
import bulkActionRoutes from './routes/bulkAction.routes';
import templateRoutes from './routes/template.routes';

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });


connectDB();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());


app.use('/api/cpes', cpeRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/bulk-actions', bulkActionRoutes);
app.use('/api/templates', templateRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
});
