import mongoose, { Schema, Document } from 'mongoose';

export interface IAutomation extends Document {
  name: string;
  description?: string;
  triggerType: 'WEBHOOK' | 'STATUS_CHANGE' | 'SCHEDULED';
  condition?: string; // Expressão ou JSON para avaliar
  templateId: mongoose.Types.ObjectId;
  isActive: boolean;
  lastRun?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AutomationSchema: Schema = new Schema({
  name: { type: String, required: true },
  description: { type: String },
  triggerType: { type: String, enum: ['WEBHOOK', 'STATUS_CHANGE', 'SCHEDULED'], required: true },
  condition: { type: String },
  templateId: { type: Schema.Types.ObjectId, ref: 'MessageTemplate', required: true },
  isActive: { type: Boolean, default: true },
  lastRun: { type: Date },
}, { timestamps: true });

export default mongoose.model<IAutomation>('Automation', AutomationSchema);
