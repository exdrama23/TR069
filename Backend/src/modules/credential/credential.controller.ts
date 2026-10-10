import type { Request, Response } from "express";
import { CredentialService } from "./credential.service";
import { qs } from "../../core/utils/query";
import { success, created } from "../../core/utils/response";
import { Auth, Validate } from "../../core/middleware/routeConfig";
import { ValidationError } from "../../core/utils/errorClasses";
import { AuthRequest } from "../../core/middleware/types";
import { createCredentialSchema, updateCredentialSchema } from "./dto/credential.schema";

export class CredentialController {
    @Auth()
    @Validate(createCredentialSchema, "body")
    static async create(req: Request, res: Response) {
        const credential = await CredentialService.create(req.body, (req as AuthRequest).user?.email || "unknown");
        return created(res, credential);
    }

    @Auth()
    static async list(req: Request, res: Response) {
        const credentials = await CredentialService.list();
        return success(res, credentials);
    }

    @Auth()
    static async getById(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID is required");
        const credential = await CredentialService.getById(id);
        return success(res, credential);
    }

    @Auth()
    @Validate(updateCredentialSchema, "body")
    static async update(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID is required");
        const credential = await CredentialService.update(id, req.body);
        return success(res, credential);
    }

    @Auth()
    static async delete(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID is required");
        await CredentialService.delete(id);
        return success(res, { message: "Credential deleted" });
    }
}
