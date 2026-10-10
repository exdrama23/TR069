import mongoose, { Schema, Document } from "mongoose";

export interface IProfile extends Document {
    name: string;
    description?: string;
    parameters: {
        path: string;
        value: string;
        type: string;
    }[];
    createdAt: Date;
    updatedAt: Date;
}

const ProfileSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        description: { type: String },
        parameters: [
            {
                path: { type: String, required: true },
                value: { type: String, required: true },
                type: { type: String, default: "xsd:string" },
            },
        ],
    },
    { timestamps: true },
);

export default mongoose.model<IProfile>("Profile", ProfileSchema);
