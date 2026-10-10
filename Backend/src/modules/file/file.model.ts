import mongoose, { Schema, Document } from "mongoose";

export interface IFileMetadata extends Document {
    name: string;
    type: "FIRMWARE" | "CONFIG" | "LOG" | "OTHER";
    size: number;
    url: string;
    version?: string;
    createdAt: Date;
}

const FileMetadataSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        type: { type: String, enum: ["FIRMWARE", "CONFIG", "LOG", "OTHER"], required: true },
        size: { type: Number, required: true },
        url: { type: String, required: true },
        version: { type: String },
    },
    { timestamps: true },
);

export default mongoose.model<IFileMetadata>("FileMetadata", FileMetadataSchema);
