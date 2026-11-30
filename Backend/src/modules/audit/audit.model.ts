import mongoose, { Schema, Document } from "mongoose";

export type AuditStatus = "Sucesso" | "Falha" | "Parcial";

export interface IAuditLog extends Document {
    deviceId: string;
    serialNumber?: string;
    action: string;
    details: string;
    user: string;
    status: AuditStatus;
    timestamp: Date;
}

const AuditLogSchema: Schema = new Schema({
    deviceId: { type: String, required: true },
    serialNumber: { type: String },
    action: { type: String, required: true },
    details: { type: String },
    user: { type: String, default: "System" },
    status: { type: String, enum: ["Sucesso", "Falha", "Parcial"], default: "Sucesso" },
    timestamp: { type: Date, default: Date.now },
});

AuditLogSchema.index({ timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ deviceId: 1, timestamp: -1 });
AuditLogSchema.index({ user: 1, timestamp: -1 });

export default mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
