import { FileRepository } from "./file.repository";
import AuditLog from "../audit/audit.model";
import type { IFileMetadata } from "./file.model";
import type { CreateFileInput } from "./dto/file.schema";

const fileRepo = new FileRepository();

export class FileService {
    static async list(): Promise<IFileMetadata[]> {
        return fileRepo.find();
    }

    static async create(data: CreateFileInput, createdBy: string): Promise<IFileMetadata> {
        const file = await fileRepo.create(data as Partial<IFileMetadata>);

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "FILE",
            action: "Upload File Metadata",
            details: `Arquivo "${file.name}" (${file.type}) registrado.`,
            user: createdBy,
            timestamp: new Date(),
        });

        return file;
    }

    static async delete(id: string): Promise<void> {
        await fileRepo.deleteById(id);
    }
}
