import 'reflect-metadata';
import { container } from '../../core/di/container';
import { AuthSessionService } from './services/auth-session.service';
import { AuthRegistrationService } from './services/auth-registration.service';
import { AuthPasswordService } from './services/auth-password.service';
import { AuthMfaService } from './services/auth-mfa.service';
import type { AccessTokenPayload } from './entities/access-token-payload.entity';

export type { LoginResult, MeResult } from './services/auth-session.service';

/**
 * Fachada fina — mantém API estática legada para não quebrar AuthController,
 * mas delega para services coesos (<150 linhas cada) seguindo Clean Architecture.
 *
 * Fluxo: Controller → AuthService (fachada) → Services (regra) → Providers/Repository → Model/Redis
 * Service NUNCA recebe Controller. Controller NUNCA importa Model.
 */
export class AuthService {
  private static get sessionService(): AuthSessionService {
    return container.resolve(AuthSessionService);
  }
  private static get registrationService(): AuthRegistrationService {
    return container.resolve(AuthRegistrationService);
  }
  private static get passwordService(): AuthPasswordService {
    return container.resolve(AuthPasswordService);
  }
  private static get mfaService(): AuthMfaService {
    return container.resolve(AuthMfaService);
  }

  // ── Sessão ───────────────────────────────────────────────────
  static async login(email: string, password: string, userAgent = '', ip = '', lembreMe = false) {
    return AuthService.sessionService.login(email, password, userAgent, ip, lembreMe);
  }

  static async refresh(oldRefreshToken: string | undefined, userAgent = '', ip = '') {
    return AuthService.sessionService.refresh(oldRefreshToken, userAgent, ip);
  }

  static async logout(user: AccessTokenPayload, userAgent = '', ip = '') {
    return AuthService.sessionService.logout(user, userAgent, ip);
  }

  static async globalLogout(user: AccessTokenPayload, userAgent = '', ip = '') {
    return AuthService.sessionService.globalLogout(user, userAgent, ip);
  }

  static async me(userId: string) {
    return AuthService.registrationService.me(userId);
  }

  static async findSessions(user: AccessTokenPayload) {
    return AuthService.sessionService.findSessions(user);
  }

  static async findSessionBySessionId(sessionId: string, user: AccessTokenPayload) {
    return AuthService.sessionService.findSessionBySessionId(sessionId, user);
  }

  static async remoteLogoutBySessionId(sessionId: string, user: AccessTokenPayload, userAgent = '', ip = '') {
    return AuthService.sessionService.remoteLogoutBySessionId(sessionId, user, userAgent, ip);
  }

  // ── Registro ─────────────────────────────────────────────────
  static async preRegister(data: { name: string; email: string; password: string; accessLevelId?: string }, userAgent = '', ip = '') {
    return AuthService.registrationService.preRegister(data, userAgent, ip);
  }

  static async resendCode(email: string, providedConfirmToken: string | undefined, userAgent = '', ip = '') {
    return AuthService.registrationService.resendCode(email, providedConfirmToken, userAgent, ip);
  }

  static async confirmRegister(email: string, codigo: string, providedConfirmToken: string | undefined, userAgent = '', ip = '') {
    return AuthService.registrationService.confirmRegister(email, codigo, providedConfirmToken, userAgent, ip);
  }

  // ── Password ─────────────────────────────────────────────────
  static async forgetPassword(email: string, userAgent = '', ip = '') {
    return AuthService.passwordService.forgetPassword(email, userAgent, ip);
  }

  static async resetPassword(email: string, token: string, novaSenha: string, userAgent = '', ip = '') {
    return AuthService.passwordService.resetPassword(email, token, novaSenha, userAgent, ip);
  }

  static async removeAccount(senha: string | undefined, user: AccessTokenPayload, userAgent = '', ip = '') {
    return AuthService.passwordService.removeAccount(senha, user, userAgent, ip);
  }

  // ── MFA ──────────────────────────────────────────────────────
  static async updateMfa(ativo: boolean, user: AccessTokenPayload, userAgent = '', ip = '') {
    return AuthService.mfaService.updateMfa(ativo, user, userAgent, ip);
  }

  static async loginMfa(codigo: string, lembreMe: boolean, mfaToken: string | undefined, userAgent = '', ip = '') {
    return AuthService.mfaService.loginMfa(codigo, lembreMe, mfaToken, userAgent, ip);
  }
}
