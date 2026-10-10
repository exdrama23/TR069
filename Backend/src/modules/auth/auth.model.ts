import mongoose, { Schema, Document } from "mongoose";

export interface IAccessLevel extends Document {
    name: string;
    permissions: string[]; // ex: ['cpe:reboot', 'audit:view', 'user:manage']
    createdAt: Date;
}

const AccessLevelSchema: Schema = new Schema(
    {
        name: { type: String, required: true, unique: true },
        permissions: [{ type: String }],
    },
    { timestamps: true },
);

export default mongoose.model<IAccessLevel>("AccessLevel", AccessLevelSchema);
