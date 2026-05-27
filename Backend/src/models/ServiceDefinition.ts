import mongoose, { Schema, Document } from 'mongoose';

export interface IServiceDefinition extends Document {
  name: string;
  description?: string;
  variables: {
    key: string;
    label: string;
    type: 'string' | 'number' | 'boolean';
    required: boolean;
  }[];
  templateId: mongoose.Types.ObjectId;
}

const ServiceDefinitionSchema: Schema = new Schema({
  name: { type: String, required: true },
  description: { type: String },
  variables: [{
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ['string', 'number', 'boolean'], default: 'string' },
    required: { type: Boolean, default: false }
  }],
  templateId: { type: Schema.Types.ObjectId, ref: 'MessageTemplate' }
}, { timestamps: true });

export default mongoose.model<IServiceDefinition>('ServiceDefinition', ServiceDefinitionSchema);
