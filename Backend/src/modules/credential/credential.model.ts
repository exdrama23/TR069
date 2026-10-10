import mongoose, { Schema, Document } from "mongoose";

export interface ICredential extends Document {
    name: string;
    type: "IXC" | "GENIEACS" | "SNMP" | "OTHER";
    url?: string;
    username?: string;
    password?: string; // Em produção, usar criptografia reversible
    token?: string;
    isActive: boolean;
    createdAt: Date;
}

const CredentialSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        type: { type: String, enum: ["IXC", "GENIEACS", "SNMP", "OTHER"], required: true },
        url: { type: String },
        username: { type: String },
        password: { type: String },
        token: { type: String },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true },
);

export default mongoose.model<ICredential>("Credential", CredentialSchema);
