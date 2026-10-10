import mongoose, { Schema, Document } from "mongoose";

export interface ICpeBackup extends Document {
    deviceId: string;
    serialNumber: string;
    fileName: string;
    fileUrl: string;
    fileSize?: number;
    triggerType: "MANUAL" | "SCHEDULED";
    status: "PENDING" | "COMPLETED" | "FAILED";
    requestedBy: string;
    createdAt: Date;
    completedAt?: Date;
}

const CpeBackupSchema: Schema = new Schema(
    {
        deviceId: { type: String, required: true, index: true },
        serialNumber: { type: String, required: true, index: true },
        fileName: { type: String, required: true },
        fileUrl: { type: String, required: true },
        fileSize: { type: Number },
        triggerType: { type: String, enum: ["MANUAL", "SCHEDULED"], default: "MANUAL" },
        status: { type: String, enum: ["PENDING", "COMPLETED", "FAILED"], default: "PENDING" },
        requestedBy: { type: String, required: true },
        completedAt: { type: Date },
    },
    { timestamps: true },
);

export default mongoose.model<ICpeBackup>("CpeBackup", CpeBackupSchema);
