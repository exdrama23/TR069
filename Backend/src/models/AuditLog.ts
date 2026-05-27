import mongoose, { Schema, Document } from 'mongoose';

export interface IAuditLog extends Document {
  deviceId: string;
  serialNumber?: string;
  action: string;
  details: string;
  user: string;
  status: 'Sucesso' | 'Falha';
  timestamp: Date;
}

const AuditLogSchema: Schema = new Schema({
  deviceId: { type: String, required: true },
  serialNumber: { type: String },
  action: { type: String, required: true },
  details: { type: String },
  user: { type: String, default: 'System' },
  status: { type: String, enum: ['Sucesso', 'Falha'], default: 'Sucesso' },
  timestamp: { type: Date, default: Date.now },
});

export default mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
