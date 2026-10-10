import { UserRepository } from "./user.repository";
import AuditLog from "../audit/audit.model";
import { NotFoundError } from "../../core/utils/errorClasses";
import type { IUser } from "./user.model";
import type { CreateUserInput, UpdateUserInput } from "./dto/user.schema";

const userRepo = new UserRepository();

interface PopulatedAccessLevel {
    _id: string;
    name: string;
    permissions?: string[];
}

export class UserService {
    static async list(): Promise<IUser[]> {
        return userRepo.find();
    }

    static async create(data: CreateUserInput, createdBy: string): Promise<IUser> {
        const user = await userRepo.create(data as unknown as Partial<IUser>);

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "USER",
            action: "Create User",
            details: `Usuário ${user.email} criado.`,
            user: createdBy,
            timestamp: new Date(),
        });

        return user;
    }

    static async update(id: string, data: UpdateUserInput): Promise<IUser> {
        const user = await userRepo.updateById(id, data as unknown as Partial<IUser>);
        if (!user) throw new NotFoundError("Usuário");
        return user;
    }

    static async remove(id: string): Promise<IUser | null> {
        const user = await userRepo.deleteById(id);
        if (!user) throw new NotFoundError("Usuário");
        return user;
    }

    static async findById(id: string): Promise<IUser | null> {
        return userRepo.findById(id);
    }

    static async findByEmail(email: string): Promise<IUser | null> {
        return userRepo.findByEmail(email);
    }

    static async findInternalByEmail(email: string) {
        const user = await userRepo.findByEmail(email);
        if (!user) return null;

        const populated = await user.populate<{ accessLevelId: PopulatedAccessLevel }>("accessLevelId");
        return populated;
    }

    static async findInternalById(id: string) {
        const user = await userRepo.findById(id);
        if (!user) return null;

        const populated = await user.populate<{ accessLevelId: PopulatedAccessLevel }>("accessLevelId");
        return populated;
    }

    static async incrementTokenVersion(userId: string): Promise<number> {
        const user = await userRepo.findById(userId);
        if (!user) throw new NotFoundError("Usuário");

        user.tokenVersion += 1;
        await user.save();

        return user.tokenVersion;
    }

    static async setMfa(userId: string, ativo: boolean): Promise<IUser> {
        const user = await userRepo.findById(userId);
        if (!user) throw new NotFoundError("Usuário");

        user.mfa = ativo;
        await user.save();

        return user;
    }

    static async updateLastLogin(userId: string): Promise<void> {
        const user = await userRepo.findById(userId);
        if (!user) return;

        user.lastLogin = new Date();
        await user.save();
    }
}
