import mongoose, { Schema, Document } from "mongoose";

export type ScriptLanguage = "javascript" | "python" | "go";

export interface IServiceDefinitionVariable {
    key: string;
    label: string;
    type: "string" | "number" | "boolean";
    required: boolean;
}

export interface IServiceDefinition extends Document {
    name: string;
    description?: string;
    script: string;
    language: ScriptLanguage;
    variables: IServiceDefinitionVariable[];
    templateId?: mongoose.Types.ObjectId;
}

const ServiceDefinitionSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        description: { type: String },
        script: { type: String, default: "" },
        language: { type: String, enum: ["javascript", "python", "go"], default: "javascript" },
        variables: [
            {
                key: { type: String, required: true },
                label: { type: String, default: "" },
                type: { type: String, enum: ["string", "number", "boolean"], default: "string" },
                required: { type: Boolean, default: false },
            },
        ],
        templateId: { type: Schema.Types.ObjectId, ref: "MessageTemplate" },
    },
    { timestamps: true },
);

export default mongoose.model<IServiceDefinition>("ServiceDefinition", ServiceDefinitionSchema);
