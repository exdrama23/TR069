import mongoose, { Schema, Document } from "mongoose";

export interface IProvisioningPreset extends Document {
    name: string;
    conditions: {
        productClass?: string;
        hardwareVersion?: string;
        softwareVersion?: string;
        manufacturer?: string;
        [key: string]: unknown;
    };
    configTemplateId: mongoose.Types.ObjectId;
    priority: number;
    enabled: boolean;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}

const ProvisioningPresetSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        conditions: { type: Schema.Types.Mixed, required: true },
        configTemplateId: { type: Schema.Types.ObjectId, ref: "CpeTemplate", required: true },
        priority: { type: Number, default: 0 },
        enabled: { type: Boolean, default: true },
        createdBy: { type: String, required: true },
    },
    { timestamps: true },
);

// Índice para prioridade e performance nas buscas por condições
ProvisioningPresetSchema.index({ priority: -1, enabled: 1 });

export default mongoose.model<IProvisioningPreset>("ProvisioningPreset", ProvisioningPresetSchema);
