import 'reflect-metadata';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { injectable, inject } from 'tsyringe';

import { env } from '../../../config/env.config';
import User from '../../user/user.model';
import type { IUser } from '../../user/user.model';
import AuditLog from '../../audit/audit.model';
import logger from '../../../core/logger/logger';
import { AuthError, NotFoundError } from '../../../core/utils/errorClasses';
import {
  createHmacSHA256Hash,
  createHighEntropyString,
} from '../../../core/utils/crypto.utils';
import { AuthRepository } from '../auth.repository';
import { SessionProvider } from '../providers/session.provider';
import { MfaProvider } from '../providers/mfa.provider';
import { Argon2Provider } from '../providers/argon2.provider';
import type { AccessTokenPayload } from '../entities/access-token-payload.entity';
import type { Session } from '../entities/session.entity';

// ---------------------------------------------------------------------------
// Types — mantidos aqui para não quebrar compatibilidade com o AuthService
// fachada. Se `types/auth.types.ts` existir, reexporte a partir dele.
// ---------------------------------------------------------------------------
export interface LoginResult {
  accessToken?: string;
  refreshToken?: string;
  user?: {
    id: unknown;
    name: string;
    email: string;
    accessLevel: unknown;
  };
  mfaRequired?: boolean;
}

export interface MeResult {
  id: unknown;
  name: string;
  email: string;
  accessLevel: unknown;
}

export interface SessionDTO {
  id: string;
  userId: string;
  userAgent: string;
  ip: string;
  createdAt: Date;
  refreshedAt: Date;
  rememberMe: boolean;
  isCurrent: boolean;
}

@injectable()
export class AuthSessionService {
  private readonly argon2 = new Argon2Provider();

  constructor(
    @inject(AuthRepository) private readonly authRepository: AuthRepository,
    @inject(SessionProvider) private readonly sessionProvider: SessionProvider,
    // Injetado para manter compatibilidade de assinatura da fachada e para
    // futuros casos onde a sessão precise interagir com MFA (ex: invalidação).
    // Na responsabilidade de sessão atual o provider não é usado diretamente,
    // mas a injeção garante desacoplamento via DI.
    @inject(MfaProvider) private readonly mfaProvider: MfaProvider,
  ) {}

  // -------------------------------------------------------------------------
  // Helpers privados — equivalentes às funções soltas do auth.service.ts
  // -------------------------------------------------------------------------

  private async comparePassword(hash: string, password: string): Promise<boolean> {
    try {
      const match = await this.argon2.compare(hash, password);
      if (match) return true;
    } catch {
      // hash não é argon2 — tenta bcrypt (compatibilidade legada)
    }
    try {
      return await bcrypt.compare(password, hash);
    } catch {
      return false;
    }
  }

  private async findUserWithAccessLevel(email: string) {
    // Repository é fino (BaseRepository sem populate). Para manter Clean
    // Architecture sem vazar Model no Controller, o Service orquestra a
    // população. Ideal futuro: AuthRepository.findByEmailWithAccessLevel().
    return User.findOne({ email }).populate<{
      accessLevelId: { _id: string; name: string; permissions: string[] };
    }>('accessLevelId');
  }

  private async saveAuditLog(
    action: string,
    details: string,
    _userEmail: string,
    userName: string,
  ): Promise<void> {
    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action,
      details,
      user: _userEmail,
      timestamp: new Date(),
    });
  }

  // -------------------------------------------------------------------------
  // Core — createSession (extraído de linhas 78-121)
  // -------------------------------------------------------------------------

  async createSession(
    user: IUser,
    accessLevel: { _id: string; name: string },
    userAgent: string,
    ip: string,
    rememberMe: boolean,
    sessionContext?: { createdAt: Date; id: string },
  ): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    const sessionId = sessionContext?.id ?? crypto.randomUUID();
    const emailHash = createHmacSHA256Hash(user.email);

    const accessToken = jwt.sign(
      {
        sub: String(user._id),
        email: user.email,
        emailHash,
        tokenVersion: user.tokenVersion,
        role: accessLevel.name,
        roleId: String(accessLevel._id),
        sessionId,
      } as AccessTokenPayload,
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    const refreshToken = createHighEntropyString();
    const refreshTokenHash = createHmacSHA256Hash(refreshToken);

    const session: Session = {
      id: sessionId,
      userId: String(user._id),
      emailHash,
      userAgent,
      ip,
      createdAt: sessionContext?.createdAt ?? new Date(),
      refreshedAt: new Date(),
      tokenVersion: user.tokenVersion,
      rememberMe,
    };

    await this.sessionProvider.create(String(user._id), refreshTokenHash, session);

    return { accessToken, refreshToken, sessionId };
  }

  // -------------------------------------------------------------------------
  // login — versão "apenas sessão" (sem branching de MFA)
  // Mantém mesma assinatura do AuthService original para compatibilidade.
  // O fluxo com MFA permanece em AuthMfaService / fachada.
  // -------------------------------------------------------------------------

  private generateMfaCode(): { code: string; codeHash: string; mfaToken: string; mfaTokenHash: string } {
    const code = crypto.randomInt(0, 100000000).toString().padStart(8, '0');
    const codeHash = createHmacSHA256Hash(code);
    const mfaToken = `MFA-${createHighEntropyString()}`;
    const mfaTokenHash = createHmacSHA256Hash(mfaToken);
    return { code, codeHash, mfaToken, mfaTokenHash };
  }

  async login(
    email: string,
    password: string,
    userAgent = '',
    ip = '',
    lembreMe = false,
  ): Promise<LoginResult> {
    const user = await this.findUserWithAccessLevel(email);
    if (!user || !user.isActive) {
      throw new AuthError('Credenciais inválidas');
    }

    

    if (!user.password) {
      throw new AuthError('Esta conta não possui senha configurada.');
    }

    const isMatch = await this.comparePassword(user.password, password);
    if (!isMatch) {
      throw new AuthError('Credenciais inválidas');
    }

    const accessLevel = user.accessLevelId as unknown as { _id: string; name: string };

    // Branching MFA — preserva comportamento do monolito original (733 linhas)
    // Se MFA ativo, gera código e retorna mfaRequired sem criar sessão definitiva
    if (user.mfa) {
      const { codeHash, mfaToken, mfaTokenHash } = this.generateMfaCode();
      await this.mfaProvider.saveCredentials(user.email, accessLevel.name, mfaTokenHash, codeHash);
      logger.info({ email: user.email }, '[MFA] Código gerado e enviado ao e-mail do usuário');
      await this.saveAuditLog(
        'MFA_CODE_GENERATED',
        `Código MFA enviado para ${user.email}.`,
        user.email,
        user.name,
      );
      return { mfaRequired: true, accessToken: mfaToken };
    }

    const { accessToken, refreshToken, sessionId } = await this.createSession(
      user as unknown as IUser,
      accessLevel,
      userAgent,
      ip,
      lembreMe,
    );

    user.lastLogin = new Date();
    await user.save();

    await this.saveAuditLog(
      'LOGIN',
      `Usuário ${user.email} autenticado com sucesso. Sessão: ${sessionId}`,
      user.email,
      user.name,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        accessLevel,
      },
    };
  }

  // -------------------------------------------------------------------------
  // refresh (211-281)
  // -------------------------------------------------------------------------

  async refresh(
    oldRefreshToken: string | undefined,
    userAgent = '',
    ip = '',
  ): Promise<{ accessToken: string; refreshToken: string; rememberMe: boolean }> {
    if (!oldRefreshToken) {
      throw new AuthError('Refresh token ausente.');
    }

    const oldRefreshTokenHash = createHmacSHA256Hash(oldRefreshToken);
    const session = await this.sessionProvider.consume(oldRefreshTokenHash);

    if (!session) {
      throw new AuthError('Refresh token invalido.');
    }

    const userPopulated = await User.findById(session.userId).populate<{
      accessLevelId: { _id: string; name: string };
    }>('accessLevelId');

    if (!userPopulated || !userPopulated.isActive) {
      throw new AuthError('Usuario nao encontrado ou inativo.');
    }
    const user = userPopulated;

    if (user.tokenVersion !== session.tokenVersion) {
      throw new AuthError('Sessao revogada (tokenVersion).');
    }

    if (session.userAgent && userAgent && session.userAgent !== userAgent) {
      await this.saveAuditLog(
        'REFRESH_TOKEN_REVOKED',
        `Sessao ${session.id} revogada: userAgent divergente do original.`,
        user.email,
        user.name,
      );
      throw new AuthError('Sessao invalida.');
    }

    if (session.ip && ip && session.ip !== ip) {
      await this.saveAuditLog(
        'REFRESH_TOKEN_IP_CHANGE',
        `Sessao ${session.id} renovada de IP diferente do original.`,
        user.email,
        user.name,
      );
    }

    const accessLevelDoc = userPopulated.accessLevelId as unknown as {
      _id: string;
      name: string;
    };

    const { accessToken, refreshToken } = await this.createSession(
      userPopulated as unknown as IUser,
      accessLevelDoc,
      userAgent,
      ip,
      session.rememberMe,
      { createdAt: session.createdAt, id: session.id },
    );

    await this.saveAuditLog(
      'REFRESH_TOKEN',
      `Sessão ${session.id} renovada.`,
      userPopulated.email,
      userPopulated.name,
    );

    return { accessToken, refreshToken, rememberMe: session.rememberMe };
  }

  // -------------------------------------------------------------------------
  // logout (283-298)
  // -------------------------------------------------------------------------

  async logout(
    user: AccessTokenPayload,
    _userAgent = '',
    _ip = '',
  ): Promise<void> {
    await this.sessionProvider.deleteBySessionIdAndUserId(user.sessionId, user.sub);

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'LOGOUT',
      details: `Logout da sessão ${user.sessionId}.`,
      user: user.email,
      timestamp: new Date(),
    });
  }

  // -------------------------------------------------------------------------
  // globalLogout (300-321)
  // -------------------------------------------------------------------------

  async globalLogout(
    user: AccessTokenPayload,
    _userAgent = '',
    _ip = '',
  ): Promise<void> {
    const userDoc = await User.findById(user.sub);
    if (!userDoc) throw new NotFoundError('Usuário');

    userDoc.tokenVersion += 1;
    await userDoc.save();

    await this.sessionProvider.invalidateAllByUserId(user.sub, userDoc.tokenVersion);

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'LOGOUT_GLOBAL',
      details: `Logout global do usuário ${user.email}.`,
      user: user.email,
      timestamp: new Date(),
    });
  }

  // -------------------------------------------------------------------------
  // findSessions (333-345)
  // -------------------------------------------------------------------------

  async findSessions(user: AccessTokenPayload): Promise<SessionDTO[]> {
    const sessions = await this.sessionProvider.findByUserId(user.sub);
    return sessions.map((ses) => ({
      id: ses.id,
      userId: ses.userId,
      userAgent: ses.userAgent,
      ip: ses.ip,
      createdAt: ses.createdAt,
      refreshedAt: ses.refreshedAt,
      rememberMe: ses.rememberMe,
      isCurrent: ses.id === user.sessionId,
    }));
  }

  // -------------------------------------------------------------------------
  // findSessionBySessionId (348-363)
  // -------------------------------------------------------------------------

  async findSessionBySessionId(
    sessionId: string,
    user: AccessTokenPayload,
  ): Promise<SessionDTO> {
    const session = await this.sessionProvider.findBySessionId(sessionId);
    if (!session || session.userId !== user.sub) {
      throw new NotFoundError('Sessão');
    }
    return {
      id: session.id,
      userId: session.userId,
      userAgent: session.userAgent,
      ip: session.ip,
      createdAt: session.createdAt,
      refreshedAt: session.refreshedAt,
      rememberMe: session.rememberMe,
      isCurrent: session.id === user.sessionId,
    };
  }

  // -------------------------------------------------------------------------
  // remoteLogoutBySessionId (365-384)
  // -------------------------------------------------------------------------

  async remoteLogoutBySessionId(
    sessionId: string,
    user: AccessTokenPayload,
    _userAgent = '',
    _ip = '',
  ): Promise<void> {
    const removed = await this.sessionProvider.deleteBySessionIdAndUserId(
      sessionId,
      user.sub,
    );
    if (!removed) {
      throw new NotFoundError('Sessão');
    }

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'LOGOUT_REMOTO',
      details: `Sessão ${sessionId} removida remotamente.`,
      user: user.email,
      timestamp: new Date(),
    });
  }
}
