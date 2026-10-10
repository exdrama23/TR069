import mongoose, { Schema, Document } from "mongoose";

export interface IMessageTemplate extends Document {
    name: string;
    type: string;
    protocol: "USP" | "CWMP";
    payload: string;
    isDefault: boolean;
    language: string;
    createdAt: Date;
}

const MessageTemplateSchema: Schema = new Schema({
    name: { type: String, required: true },
    type: { type: String, required: true },
    protocol: { type: String, enum: ["USP", "CWMP"], required: true },
    payload: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
    language: { type: String, default: "json" },
    createdAt: { type: Date, default: Date.now },
});

export default mongoose.model<IMessageTemplate>("MessageTemplate", MessageTemplateSchema);
