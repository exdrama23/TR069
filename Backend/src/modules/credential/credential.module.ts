import { container } from "../../core/di/container";
import { CredentialController } from "./credential.controller";
import { CredentialService } from "./credential.service";
import { CredentialRepository } from "./credential.repository";
import { credentialRoutes } from "./credential.routes";
export { CredentialController, CredentialService, CredentialRepository, credentialRoutes };
export function registerCredentialModule(): void {
    container.registerSingleton(CredentialRepository);
}
