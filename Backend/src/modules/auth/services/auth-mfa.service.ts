import 'reflect-metadata';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { injectable, inject } from 'tsyringe';

import { env } from '../../../config/env.config';
import User from '../../user/user.model';
import type { IUser } from '../../user/user.model';
import AuditLog from '../../audit/audit.model';
import { AuthError, NotFoundError } from '../../../core/utils/errorClasses';
import {
  createHmacSHA256Hash,
  createHighEntropyString,
} from '../../../core/utils/crypto.utils';
import { MfaProvider, MFA_MAX_ATTEMPTS } from '../providers/mfa.provider';
import { SessionProvider } from '../providers/session.provider';
import type { AccessTokenPayload } from '../entities/access-token-payload.entity';
import type { Session } from '../entities/session.entity';

export interface GenerateMfaCodeResult {
  code: string;
  codeHash: string;
  mfaToken: string;
  mfaTokenHash: string;
}

@injectable()
export class AuthMfaService {
  constructor(
    @inject(MfaProvider) private readonly mfaProvider: MfaProvider,
    @inject(SessionProvider) private readonly sessionProvider: SessionProvider,
  ) {}

  // -------------------------------------------------------------------------
  // Helpers privados — equivalentes às funções soltas do auth.service.ts
  // Mantidos aqui para manter o serviço autônomo sem depender da fachada.
  // -------------------------------------------------------------------------

  private async findUserWithAccessLevel(email: string) {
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
      user: userName,
      timestamp: new Date(),
    });
  }

  private async createSession(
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
  // generateMfaCode — extraído de auth.service.ts (123-129)
  // Gera código de 8 dígitos, hashes HMAC e token MFA com prefixo MFA-.
  // Puro/síncrono, sem I/O — mantido como método de instância para
  // testabilidade e para permitir mock de crypto se necessário.
  // -------------------------------------------------------------------------

  generateMfaCode(): GenerateMfaCodeResult {
    const code = crypto.randomInt(0, 100000000).toString().padStart(8, '0');
    const codeHash = createHmacSHA256Hash(code);
    const mfaToken = `MFA-${createHighEntropyString()}`;
    const mfaTokenHash = createHmacSHA256Hash(mfaToken);
    return { code, codeHash, mfaToken, mfaTokenHash };
  }

  // -------------------------------------------------------------------------
  // updateMfa — extraído de auth.service.ts (650-670)
  // Ativa/desativa MFA do usuário autenticado. Idempotente: se já está no
  // estado desejado, retorna sem escrever.
  // -------------------------------------------------------------------------

  async updateMfa(
    ativo: boolean,
    user: AccessTokenPayload,
    _userAgent = '',
    _ip = '',
  ): Promise<void> {
    const usuario = await User.findById(user.sub);
    if (!usuario) throw new NotFoundError('Usuário');

    if (usuario.mfa === ativo) return;

    usuario.mfa = ativo;
    await usuario.save();

    await this.saveAuditLog(
      'MFA_UPDATE',
      `MFA ${ativo ? 'ativado' : 'desativado'} para ${usuario.email}.`,
      usuario.email,
      usuario.name,
    );
  }

  // -------------------------------------------------------------------------
  // loginMfa — extraído de auth.service.ts (672-732)
  // Fluxo de segunda etapa do login MFA. Mantém toda a lógica de lockout:
  // isBlocked → consumeCredentials → incrementAttempts → destroySession →
  // clearAttempts, e só então cria sessão definitiva.
  // -------------------------------------------------------------------------

  async loginMfa(
    codigo: string,
    lembreMe: boolean,
    mfaToken: string | undefined,
    userAgent = '',
    ip = '',
  ): Promise<{ accessToken: string; refreshToken: string }> {
    if (!mfaToken) {
      throw new AuthError('Token MFA ausente.');
    }

    const mfaTokenHash = createHmacSHA256Hash(mfaToken);
    const codeHash = createHmacSHA256Hash(codigo);

    // Lockout: após MFA_MAX_ATTEMPTS tentativas a sessão MFA é bloqueada
    // (protege contra brute-force do código mesmo distribuído por vários IPs).
    if (await this.mfaProvider.isBlocked(mfaTokenHash)) {
      throw new AuthError('Muitas tentativas de código MFA. Tente novamente em 15 minutos.');
    }

    const session = await this.mfaProvider.consumeCredentials(mfaTokenHash, codeHash);
    if (!session) {
      const attempts = await this.mfaProvider.incrementAttempts(mfaTokenHash);
      if (attempts >= MFA_MAX_ATTEMPTS) {
        // Esgota a sessão MFA: o cookie mfaToken deixa de valer
        await this.mfaProvider.destroySession(mfaTokenHash);
      }
      throw new AuthError('Credenciais MFA inválidas.');
    }

    await this.mfaProvider.clearAttempts(mfaTokenHash);

    const { email } = session;

    const user = await this.findUserWithAccessLevel(email);
    if (!user || !user.isActive) {
      throw new AuthError('Usuário não encontrado.');
    }

    const accessLevel = user.accessLevelId as unknown as { _id: string; name: string };

    const { accessToken, refreshToken } = await this.createSession(
      user as unknown as IUser,
      accessLevel,
      userAgent,
      ip,
      lembreMe,
    );

    user.lastLogin = new Date();
    await user.save();

    await this.saveAuditLog(
      'LOGIN_MFA',
      `Usuário ${user.email} autenticado com MFA.`,
      user.email,
      user.name,
    );

    return { accessToken, refreshToken };
  }
}
