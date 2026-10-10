import { container } from "../../core/di/container";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";
import { UserRepository } from "./user.repository";
import { userRoutes } from "./user.routes";

export { UserController, UserService, UserRepository, userRoutes };

export function registerUserModule(): void {
    container.registerSingleton(UserRepository);
}
