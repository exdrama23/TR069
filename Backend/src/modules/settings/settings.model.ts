import mongoose, { Schema, Document } from "mongoose";

export interface ISettings extends Document {
    systemName: string;
    supportEmail: string;
    theme: "light" | "dark";
    refreshInterval: number;
    integrations: {
        ixcActive: boolean;
        genieAcsActive: boolean;
    };
}

const SettingsSchema: Schema = new Schema(
    {
        systemName: { type: String, default: "TR-069 Management" },
        supportEmail: { type: String, default: "support@example.com" },
        theme: { type: String, enum: ["light", "dark"], default: "light" },
        refreshInterval: { type: Number, default: 30 },
        integrations: {
            ixcActive: { type: Boolean, default: true },
            genieAcsActive: { type: Boolean, default: true },
        },
    },
    { timestamps: true },
);

export default mongoose.model<ISettings>("Settings", SettingsSchema);
