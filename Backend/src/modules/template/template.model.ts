import mongoose, { Schema, Document } from "mongoose";

export interface ICpeTemplate extends Document {
    name: string;
    targetVendor?: string;
    targetModel?: string;
    parameters: Record<string, unknown>;
    requiredVariables: string[];
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}

const CpeTemplateSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        targetVendor: { type: String },
        targetModel: { type: String },
        parameters: { type: Schema.Types.Mixed, required: true },
        requiredVariables: [{ type: String }],
        createdBy: { type: String, required: true },
    },
    { timestamps: true },
);

export default mongoose.model<ICpeTemplate>("CpeTemplate", CpeTemplateSchema);
