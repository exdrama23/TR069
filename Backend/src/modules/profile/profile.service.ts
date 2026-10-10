import { ProfileRepository } from "./profile.repository";
import AuditLog from "../audit/audit.model";
import type { IProfile } from "./profile.model";
import type { CreateProfileInput } from "./dto/profile.schema";

const profileRepo = new ProfileRepository();

export class ProfileService {
    static async list(): Promise<IProfile[]> {
        return profileRepo.find();
    }

    static async create(data: CreateProfileInput, createdBy: string): Promise<IProfile> {
        const profile = await profileRepo.create(data as Partial<IProfile>);

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "PROF",
            action: "Create Profile",
            details: `Perfil de configuração "${profile.name}" criado.`,
            user: createdBy,
            timestamp: new Date(),
        });

        return profile;
    }

    static async delete(id: string): Promise<void> {
        await profileRepo.deleteById(id);
    }
}
