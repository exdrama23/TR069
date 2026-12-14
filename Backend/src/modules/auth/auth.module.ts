import { container } from "../../core/di/container";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AuthRepository } from "./auth.repository";
import { authRoutes } from "./auth.routes";
import { Argon2Provider } from "./providers/argon2.provider";
import { SessionProvider } from "./providers/session.provider";
import { MfaProvider } from "./providers/mfa.provider";
import { PreCreateUsuarioProvider } from "./providers/pre-create-usuario.provider";
import { RequestResetPasswordProvider } from "./providers/request-reset-password.provider";
import { VerificationEmailProvider } from "./providers/verification-email.provider";
import { AuthSessionService } from "./services/auth-session.service";
import { AuthRegistrationService } from "./services/auth-registration.service";
import { AuthPasswordService } from "./services/auth-password.service";
import { AuthMfaService } from "./services/auth-mfa.service";

export { AuthController, AuthService, AuthRepository, authRoutes };

export function registerAuthModule(): void {
    container.registerSingleton(AuthRepository);
    container.registerSingleton(Argon2Provider);
    container.registerSingleton(SessionProvider);
    container.registerSingleton(MfaProvider);
    container.registerSingleton(PreCreateUsuarioProvider);
    container.registerSingleton(RequestResetPasswordProvider);
    container.registerSingleton(VerificationEmailProvider);
    container.registerSingleton(AuthSessionService);
    container.registerSingleton(AuthRegistrationService);
    container.registerSingleton(AuthPasswordService);
    container.registerSingleton(AuthMfaService);
}
