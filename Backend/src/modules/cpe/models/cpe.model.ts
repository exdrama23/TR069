import mongoose, { Document, Schema } from 'mongoose';

export interface ICpeModel extends Document {
  serialNumber: string;
  modelName: string;
  ipAddress?: string;
  pppoeUser?: string;
  status: 'Pending' | 'Online' | 'Offline' | 'Warning';
  genieAcsId?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  city?: string;
  state?: string;
  createdAt: Date;
  updatedAt: Date;
}

const cpeSchema = new Schema<ICpeModel>(
  {
    serialNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    modelName: {
      type: String,
      required: true,
    },
    ipAddress: {
      type: String,
      default: null,
    },
    pppoeUser: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['Pending', 'Online', 'Offline', 'Warning'],
      default: 'Pending',
    },
    genieAcsId: {
      type: String,
      default: null,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    address: {
      type: String,
      default: null,
    },
    city: {
      type: String,
      default: null,
    },
    state: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<ICpeModel>('Cpe', cpeSchema);
