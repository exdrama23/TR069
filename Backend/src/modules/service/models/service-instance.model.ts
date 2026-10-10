import mongoose, { Schema, Document } from "mongoose";

export interface IServiceInstance extends Document {
    definitionId: mongoose.Types.ObjectId;
    deviceId: string;
    serialNumber?: string;
    variableValues: Record<string, string>;
    status: "pending" | "running" | "success" | "failed";
    logs: { time: Date; message: string }[];
    startedAt?: Date;
    completedAt?: Date;
    createdBy: string;
}

const ServiceInstanceSchema: Schema = new Schema(
    {
        definitionId: { type: Schema.Types.ObjectId, ref: "ServiceDefinition", required: true },
        deviceId: { type: String, required: true },
        serialNumber: { type: String },
        variableValues: { type: Schema.Types.Mixed, default: {} },
        status: {
            type: String,
            enum: ["pending", "running", "success", "failed"],
            default: "pending",
        },
        logs: [
            {
                time: { type: Date, default: Date.now },
                message: String,
            },
        ],
        startedAt: { type: Date },
        completedAt: { type: Date },
        createdBy: { type: String, required: true },
    },
    { timestamps: true },
);

ServiceInstanceSchema.index({ status: 1 });
ServiceInstanceSchema.index({ deviceId: 1, status: 1 });

export default mongoose.model<IServiceInstance>("ServiceInstance", ServiceInstanceSchema);
