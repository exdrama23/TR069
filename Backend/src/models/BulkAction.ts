import mongoose, { Schema, Document } from 'mongoose';

export interface IBulkAction extends Document {
  name: string;
  description?: string;
  type: string;
  devicesCount: number;
  startDate: string;
  endDate: string;
  status: 'Programado' | 'Em Execução' | 'Concluído' | 'Falha';
  payload: string;
  createdAt: Date;
}

const BulkActionSchema: Schema = new Schema({
  name: { type: String, required: true },
  description: { type: String },
  type: { type: String, required: true },
  devicesCount: { type: Number, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['Programado', 'Em Execução', 'Concluído', 'Falha'], 
    default: 'Programado' 
  },
  payload: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IBulkAction>('BulkAction', BulkActionSchema);
