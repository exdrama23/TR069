import mongoose, { Schema, Document } from "mongoose";

export interface IFirmware extends Document {
    fileName: string;
    vendor: string;
    productClass: string;
    hardwareVersion: string;
    softwareVersion: string;
    fileUrl: string;
    fileSize: number;
    md5Checksum: string;
    uploadedBy: string;
    createdAt: Date;
}

const FirmwareSchema: Schema = new Schema(
    {
        fileName: { type: String, required: true },
        vendor: { type: String, required: true },
        productClass: { type: String, required: true },
        hardwareVersion: { type: String, required: true },
        softwareVersion: { type: String, required: true },
        fileUrl: { type: String, required: true },
        fileSize: { type: Number, required: true },
        md5Checksum: { type: String, required: true },
        uploadedBy: { type: String, required: true },
    },
    { timestamps: true },
);

export default mongoose.model<IFirmware>("Firmware", FirmwareSchema);
