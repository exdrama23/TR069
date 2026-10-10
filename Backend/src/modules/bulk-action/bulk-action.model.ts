import mongoose, { Schema, Document } from "mongoose";

export interface IBulkAction extends Document {
    name: string;
    description?: string;
    type: string;
    devicesCount: number;
    start: string;
    end: string;
    status: "Programado" | "Em Execução" | "Concluído" | "Falha";
    payload: string;
    deviceIds: string[];
    createdAt: Date;
}

const BulkActionSchema: Schema = new Schema({
    name: { type: String, required: true },
    description: { type: String },
    type: { type: String, required: true },
    devicesCount: { type: Number, required: true },
    start: { type: String, required: true },
    end: { type: String, required: true },
    status: {
        type: String,
        enum: ["Programado", "Em Execução", "Concluído", "Falha"],
        default: "Programado",
    },
    payload: { type: String, required: true },
    deviceIds: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
});

// Scheduler consulta por status a cada 30s — sem índice seria COLLSCAN.
BulkActionSchema.index({ status: 1 });

export default mongoose.model<IBulkAction>("BulkAction", BulkActionSchema);
