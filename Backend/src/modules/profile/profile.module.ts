import { container } from "../../core/di/container";
import { ProfileController } from "./profile.controller";
import { ProfileService } from "./profile.service";
import { ProfileRepository } from "./profile.repository";
import { profileRoutes } from "./profile.routes";
export { ProfileController, ProfileService, ProfileRepository, profileRoutes };
export function registerProfileModule(): void {
    container.registerSingleton(ProfileRepository);
}
