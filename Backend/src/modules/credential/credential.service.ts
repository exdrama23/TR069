import { CredentialRepository } from "./credential.repository";
import AuditLog from "../audit/audit.model";
import { NotFoundError } from "../../core/utils/errorClasses";
import type { ICredential } from "./credential.model";
import type { CreateCredentialInput, UpdateCredentialInput } from "./dto/credential.schema";

const credentialRepo = new CredentialRepository();

export class CredentialService {
    static async list(): Promise<ICredential[]> {
        return credentialRepo.find();
    }

    static async getById(id: string): Promise<ICredential> {
        const credential = await credentialRepo.findById(id);
        if (!credential) throw new NotFoundError("Credential");
        return credential;
    }

    static async create(data: CreateCredentialInput, createdBy: string): Promise<ICredential> {
        const credential = await credentialRepo.create(data as Partial<ICredential>);

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "CRED",
            action: "Create Credential",
            details: `Credencial "${credential.name}" (${credential.type}) criada.`,
            user: createdBy,
            timestamp: new Date(),
        });

        return credential;
    }

    static async update(id: string, data: UpdateCredentialInput): Promise<ICredential> {
        const credential = await credentialRepo.updateById(id, data as Partial<ICredential>);
        if (!credential) throw new NotFoundError("Credential");
        return credential;
    }

    static async delete(id: string): Promise<void> {
        await credentialRepo.deleteById(id);
    }
}
