import type { Request, Response } from "express";
import { ProfileService } from "./profile.service";
import { success, created } from "../../core/utils/response";
import { Auth, Validate } from "../../core/middleware/routeConfig";
import { AuthRequest } from "../../core/middleware/types";
import { createProfileSchema } from "./dto/profile.schema";

export class ProfileController {
    @Auth()
    @Validate(createProfileSchema, "body")
    static async create(req: Request, res: Response) {
        const profile = await ProfileService.create(req.body, (req as AuthRequest).user?.email || "unknown");
        return created(res, profile);
    }

    @Auth()
    static async list(req: Request, res: Response) {
        const profiles = await ProfileService.list();
        return success(res, profiles);
    }

    @Auth()
    static async delete(req: Request, res: Response) {
        await ProfileService.delete(req.params.id as string);
        return success(res, { message: "Profile deleted" });
    }
}
