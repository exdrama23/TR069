import mongoose, { Schema, Document } from "mongoose";
import argon2 from "argon2";

export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    accessLevelId: mongoose.Types.ObjectId;
    isActive: boolean;
    lastLogin?: Date;
    tokenVersion: number;
    mfa: boolean;
    googleId?: string;
    picture?: string;
    comparePassword(password: string): Promise<boolean>;
}

const UserSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        password: { type: String },
        accessLevelId: { type: Schema.Types.ObjectId, ref: "AccessLevel", required: true },
        isActive: { type: Boolean, default: true },
        lastLogin: { type: Date },
        tokenVersion: { type: Number, default: 1 },
        mfa: { type: Boolean, default: false },
        googleId: { type: String },
        picture: { type: String },
    },
    { timestamps: true },
);

UserSchema.pre("save", async function () {
    if (!this.isModified("password") || !this.password) return;
    if ((this.password as string).startsWith("$argon2")) return;
    this.password = await argon2.hash(this.password as string, {
        type: argon2.argon2id,
        memoryCost: 2 ** 16,
        timeCost: 3,
        parallelism: 2,
    });
});

UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    if (!this.password) return false;
    return argon2.verify(this.password, password);
};

export default mongoose.model<IUser>("User", UserSchema);
