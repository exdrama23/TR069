import type { Request, Response } from "express";
import AccessLevel from "../auth/auth.model";
import { UserService } from "./user.service";
import { success, created } from "../../core/utils/response";
import { Auth, Validate } from "../../core/middleware/routeConfig";
import { createUserSchema, updateUserSchema } from "./dto/user.schema";
import type { CreateUserInput, UpdateUserInput } from "./dto/user.schema";
import { AuthRequest } from "../../core/middleware/types";

export class UserController {
    @Auth()
    static async list(req: Request, res: Response) {
        const users = await UserService.list();
        return success(res, users);
    }

    @Auth()
    @Validate(createUserSchema, "body")
    static async create(req: Request, res: Response) {
        const data = req.body as CreateUserInput;
        const user = await UserService.create(data, (req as AuthRequest).user?.email || "unknown");
        return created(res, user);
    }

    @Auth()
    @Validate(updateUserSchema, "body")
    static async update(req: Request, res: Response) {
        const data = req.body as UpdateUserInput;
        const user = await UserService.update(req.params.id as string, data);
        return success(res, user);
    }

    @Auth()
    static async remove(req: Request, res: Response) {
        const user = await UserService.remove(req.params.id as string);
        return success(res, user);
    }

    @Auth()
    static async listAccessLevels(req: Request, res: Response) {
        const levels = await AccessLevel.find();
        return success(res, levels);
    }
}
