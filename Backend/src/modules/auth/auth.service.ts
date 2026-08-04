import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { env } from '../../config/env.config';
import User from '../user/user.model';
import type { IUser } from '../user/user.model';
import AccessLevel from './auth.model';
import AuditLog from '../audit/audit.model';
import logger from '../../core/logger/logger';
import { AuthError, NotFoundError, ForbiddenError } from '../../core/utils/errorClasses';
import {
  createHmacSHA256Hash,
  createHighEntropyString,
  compareRawWithHmacSHA256Hash,
} from '../../core/utils/crypto.utils';
import { Argon2Provider } from './providers/argon2.provider';
import { SessionProvider } from './providers/session.provider';
import { PreCreateUsuarioProvider } from './providers/pre-create-usuario.provider';
import { RequestResetPasswordProvider } from './providers/request-reset-password.provider';
import { MfaProvider } from './providers/mfa.provider';
import type { AccessTokenPayload } from './entities/access-token-payload.entity';
import type { Session } from './entities/session.entity';

const argon2 = new Argon2Provider();
const sessionProvider = new SessionProvider();
const preCreateProvider = new PreCreateUsuarioProvider();
const resetProvider = new RequestResetPasswordProvider();
const mfaProvider = new MfaProvider();

async function comparePassword(hash: string, password: string): Promise<boolean> {
  try {
    const match = await argon2.compare(hash, password);
    if (match) return true;
  } catch {
    // hash não é argon2 — tenta bcrypt
  }
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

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

async function findUserWithAccessLevel(email: string) {
  return User.findOne({ email }).populate<{ accessLevelId: { _id: string; name: string; permissions: string[] } }>('accessLevelId');
}

async function saveAuditLog(action: string, details: string, userEmail: string, userName: string) {
  await AuditLog.create({
    deviceId: 'system',
    serialNumber: 'AUTH',
    action,
    details,
    user: userName,
    timestamp: new Date(),
  });
}

async function createSession(
  user: IUser,
  accessLevel: { _id: string; name: string },
  userAgent: string,
  ip: string,
  rememberMe: boolean,
  sessionContext?: { createdAt: Date; id: string },
) {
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

  await sessionProvider.create(String(user._id), refreshTokenHash, session);

  return { accessToken, refreshToken, sessionId };
}

function generateMfaCode() {
  const code = crypto.randomInt(0, 100000000).toString().padStart(8, '0');
  const codeHash = createHmacSHA256Hash(code);
  const mfaToken = `MFA-${createHighEntropyString()}`;
  const mfaTokenHash = createHmacSHA256Hash(mfaToken);
  return { code, codeHash, mfaToken, mfaTokenHash };
}

function generateConfirmCode() {
  const codigo = crypto.randomInt(0, 100000000).toString().padStart(8, '0');
  const codigoHash = createHmacSHA256Hash(codigo);
  const confirmToken = `CT-${createHighEntropyString()}`;
  const confirmTokenHash = createHmacSHA256Hash(confirmToken);
  return { codigo, codigoHash, confirmToken, confirmTokenHash };
}

export class AuthService {
  static async login(
    email: string,
    password: string,
    userAgent = '',
    ip = '',
    lembreMe = false,
  ): Promise<LoginResult> {
    const user = await findUserWithAccessLevel(email);
    if (!user || !user.isActive) {
      throw new AuthError('Credenciais inválidas');
    }

    if (!user.password) {
      throw new AuthError('Esta conta não possui senha configurada.');
    }

    const isMatch = await comparePassword(user.password, password);
    if (!isMatch) {
      throw new AuthError('Credenciais inválidas');
    }

    const accessLevel = user.accessLevelId as unknown as { _id: string; name: string };

    if (user.mfa) {
      const { code, codeHash, mfaToken, mfaTokenHash } = generateMfaCode();
      await mfaProvider.saveCredentials(user.email, accessLevel.name, mfaTokenHash, codeHash);
      logger.info({ email: user.email, code }, '[MFA] Código gerado');

      await saveAuditLog(
        'MFA_CODE_GENERATED',
        `Código MFA enviado para ${user.email}.`,
        user.email,
        user.name,
      );

      return {
        mfaRequired: true,
        accessToken: mfaToken,
      };
    }

    const { accessToken, refreshToken, sessionId } = await createSession(
      user as any,
      accessLevel,
      userAgent,
      ip,
      lembreMe,
    );

    user.lastLogin = new Date();
    await user.save();

    await saveAuditLog(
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

  static async refresh(
    oldRefreshToken: string | undefined,
    userAgent = '',
    ip = '',
  ): Promise<{ accessToken: string; refreshToken: string; rememberMe: boolean }> {
    if (!oldRefreshToken) {
      throw new AuthError('Refresh token ausente.');
    }

    const oldRefreshTokenHash = createHmacSHA256Hash(oldRefreshToken);
    const session = await sessionProvider.consume(oldRefreshTokenHash);

    if (!session) {
      throw new AuthError('Refresh token inválido.');
    }

    const user = await User.findById(session.userId);
    if (!user || !user.isActive) {
      throw new AuthError('Usuário não encontrado ou inativo.');
    }

    const userPopulated = await User.findById(session.userId).populate<{
      accessLevelId: { _id: string; name: string };
    }>('accessLevelId');

    if (!userPopulated) {
      throw new AuthError('Usuário não encontrado.');
    }

    const accessLevelDoc = userPopulated.accessLevelId as unknown as { _id: string; name: string };

    const { accessToken, refreshToken } = await createSession(
      userPopulated as any,
      accessLevelDoc,
      userAgent,
      ip,
      session.rememberMe,
      { createdAt: session.createdAt, id: session.id },
    );

    await saveAuditLog(
      'REFRESH_TOKEN',
      `Sessão ${session.id} renovada.`,
      userPopulated.email,
      userPopulated.name,
    );

    return { accessToken, refreshToken, rememberMe: session.rememberMe };
  }

  static async logout(
    user: AccessTokenPayload,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    await sessionProvider.deleteBySessionIdAndUserId(user.sessionId, user.sub);

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'LOGOUT',
      details: `Logout da sessão ${user.sessionId}.`,
      user: user.email,
      timestamp: new Date(),
    });
  }

  static async globalLogout(
    user: AccessTokenPayload,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    const userDoc = await User.findById(user.sub);
    if (!userDoc) throw new NotFoundError('Usuário');

    userDoc.tokenVersion += 1;
    await userDoc.save();

    await sessionProvider.invalidateAllByUserId(user.sub, userDoc.tokenVersion);

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'LOGOUT_GLOBAL',
      details: `Logout global do usuário ${user.email}.`,
      user: user.email,
      timestamp: new Date(),
    });
  }

  static async me(userId: string): Promise<MeResult> {
    const user = await User.findById(userId).populate('accessLevelId').select('-password');
    if (!user) throw new NotFoundError('Usuário');
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      accessLevel: user.accessLevelId,
    };
  }

  static async findSessions(user: AccessTokenPayload) {
    const sessions = await sessionProvider.findByUserId(user.sub);
    return sessions.map(ses => ({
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

  static async findSessionBySessionId(sessionId: string, user: AccessTokenPayload) {
    const session = await sessionProvider.findBySessionId(sessionId);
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

  static async remoteLogoutBySessionId(
    sessionId: string,
    user: AccessTokenPayload,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    const removed = await sessionProvider.deleteBySessionIdAndUserId(sessionId, user.sub);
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

  static async preRegister(
    data: { name: string; email: string; password: string; accessLevelId?: string },
    userAgent = '',
    ip = '',
  ): Promise<{ confirmToken: string }> {
    const state = await preCreateProvider.verifyState(data.email);
    if (state.emailExists) {
      throw new AuthError('Já existe um cadastro com este email aguardando confirmação.');
    }
    if (state.blockExists) {
      throw new AuthError('Pré-cadastro bloqueado temporariamente. Tente mais tarde.');
    }

    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      throw new AuthError('Já existe um usuário cadastrado com este email.');
    }

    const passwordHash = await argon2.hash(data.password);

    const { codigo, codigoHash, confirmToken, confirmTokenHash } = generateConfirmCode();

    const saved = await preCreateProvider.save({
      usuario: {
        name: data.name,
        email: data.email,
        password: passwordHash,
        accessLevelId: data.accessLevelId,
      },
      confirmTokenHash,
      codigoHash,
    });

    if (!saved) {
      throw new AuthError('Não foi possível processar o pré-cadastro. Tente novamente.');
    }

    logger.info({ email: data.email, codigo }, '[REGISTER] Código de verificação');

    await saveAuditLog(
      'PRE_REGISTER',
      `Pré-cadastro para ${data.email}. Código enviado.`,
      data.email,
      data.name,
    );

    return { confirmToken };
  }

  static async resendCode(
    email: string,
    providedConfirmToken: string | undefined,
    userAgent = '',
    ip = '',
  ): Promise<{ confirmToken: string }> {
    if (!providedConfirmToken) {
      throw new AuthError('Token de confirmação ausente.');
    }

    const timeout = await preCreateProvider.verifyTimeout(email);
    if (timeout > 0) {
      throw new AuthError(`Aguarde ${timeout} segundos para reenviar o código.`);
    }

    const preCreate = await preCreateProvider.find(email);
    if (!preCreate) {
      throw new NotFoundError('Pré-cadastro');
    }

    const validConfirmToken = compareRawWithHmacSHA256Hash(providedConfirmToken, preCreate.confirmTokenHash);
    if (!validConfirmToken) {
      throw new AuthError('Token de confirmação inválido.');
    }

    const { codigo, codigoHash, confirmToken, confirmTokenHash } = generateConfirmCode();

    const saved = await preCreateProvider.save({
      ...preCreate,
      confirmTokenHash,
      codigoHash,
    });

    if (!saved) {
      throw new AuthError('Não foi possível reenviar o código. Tente novamente.');
    }

    logger.info({ email, codigo }, '[REGISTER] Novo código de verificação');

    return { confirmToken };
  }

  static async confirmRegister(
    email: string,
    codigo: string,
    providedConfirmToken: string | undefined,
    userAgent = '',
    ip = '',
  ) {
    if (!providedConfirmToken) {
      throw new AuthError('Token de confirmação ausente.');
    }

    const preCreate = await preCreateProvider.find(email);
    if (!preCreate) {
      throw new NotFoundError('Pré-cadastro');
    }

    const validConfirmToken = compareRawWithHmacSHA256Hash(providedConfirmToken, preCreate.confirmTokenHash);
    if (!validConfirmToken) {
      throw new AuthError('Token de confirmação inválido.');
    }

    const validCode = compareRawWithHmacSHA256Hash(codigo, preCreate.codigoHash);
    if (!validCode) {
      const attempts = await preCreateProvider.incrementAttempts(email);
      if (attempts >= 5) {
        await preCreateProvider.block(email);
        throw new AuthError('Código errado muitas vezes. Pré-cadastro bloqueado temporariamente.');
      }
      throw new AuthError('Código inválido.');
    }

    const removed = await preCreateProvider.delete(email);
    if (removed <= 0) {
      throw new AuthError('Pré-cadastro expirado ou já confirmado.');
    }

    let accessLevelId = preCreate.usuario.accessLevelId;
    if (!accessLevelId) {
      const defaultLevel = await AccessLevel.findOne();
      accessLevelId = String(defaultLevel?._id ?? '');
    }

    const newUser = await User.create({
      name: preCreate.usuario.name,
      email: preCreate.usuario.email,
      password: preCreate.usuario.password,
      accessLevelId,
      isActive: true,
      tokenVersion: 1,
      mfa: false,
    });

    await saveAuditLog(
      'REGISTER_CONFIRM',
      `Usuário ${newUser.email} cadastrado com sucesso.`,
      newUser.email,
      newUser.name,
    );

    return {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      accessLevel: accessLevelId,
    };
  }

  static async forgetPassword(
    email: string,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    const alreadyExists = await resetProvider.exists(email);
    if (alreadyExists) return;

    const user = await User.findOne({ email });
    if (!user) return;

    const token = createHighEntropyString();
    const tokenHash = createHmacSHA256Hash(token);

    const created = await resetProvider.create(email, { tokenHash });
    if (!created) return;

    logger.info({ email, token }, '[PASSWORD_RESET] Token gerado');

    await saveAuditLog(
      'PASSWORD_FORGET',
      `Solicitação de redefinição de senha para ${email}.`,
      email,
      user.name,
    );
  }

  static async resetPassword(
    email: string,
    token: string,
    novaSenha: string,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    const request = await resetProvider.find(email);
    if (!request) {
      throw new NotFoundError('Solicitação de redefinição de senha');
    }

    const tokenValido = compareRawWithHmacSHA256Hash(token, request.tokenHash);
    if (!tokenValido) {
      throw new NotFoundError('Solicitação de redefinição de senha');
    }

    const user = await User.findOne({ email });
    if (!user) throw new NotFoundError('Usuário');

    if (user.password) {
      const igualAnterior = await comparePassword(user.password, novaSenha);
      if (igualAnterior) {
        throw new AuthError('A nova senha não pode ser igual à anterior.');
      }
    }

    await resetProvider.remove(email);

    const newPasswordHash = await argon2.hash(novaSenha);

    user.password = newPasswordHash;
    user.tokenVersion += 1;
    await user.save();

    await sessionProvider.invalidateAllByUserId(String(user._id), user.tokenVersion);

    await saveAuditLog(
      'PASSWORD_RESET',
      `Senha redefinida para ${email}. Todas as sessões foram invalidadas.`,
      email,
      user.name,
    );
  }

  static async removeAccount(
    senha: string | undefined,
    user: AccessTokenPayload,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    const session = await sessionProvider.findBySessionId(user.sessionId);
    if (!session) throw new NotFoundError('Sessão');

    const usuario = await User.findById(user.sub);
    if (!usuario) throw new NotFoundError('Usuário');

    if (usuario.password) {
      if (!senha) {
        throw new ForbiddenError('Senha obrigatória para remover a conta.');
      }
      const validPassword = await comparePassword(usuario.password, senha);
      if (!validPassword) throw new ForbiddenError('Senha inválida.');
    }

    await User.findByIdAndDelete(user.sub);

    await sessionProvider.invalidateAllByUserId(user.sub, (usuario.tokenVersion ?? 0) + 1);

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'REMOVE_ACCOUNT',
      details: `Conta ${usuario.email} removida.`,
      user: usuario.email,
      timestamp: new Date(),
    });
  }

  static async updateMfa(
    ativo: boolean,
    user: AccessTokenPayload,
    userAgent = '',
    ip = '',
  ): Promise<void> {
    const usuario = await User.findById(user.sub);
    if (!usuario) throw new NotFoundError('Usuário');

    if (usuario.mfa === ativo) return;

    usuario.mfa = ativo;
    await usuario.save();

    await saveAuditLog(
      'MFA_UPDATE',
      `MFA ${ativo ? 'ativado' : 'desativado'} para ${usuario.email}.`,
      usuario.email,
      usuario.name,
    );
  }

  static async loginMfa(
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

    const session = await mfaProvider.consumeCredentials(mfaTokenHash, codeHash);
    if (!session) {
      throw new AuthError('Credenciais MFA inválidas.');
    }

    const { email } = session;

    const user = await findUserWithAccessLevel(email);
    if (!user || !user.isActive) {
      throw new AuthError('Usuário não encontrado.');
    }

    const accessLevel = user.accessLevelId as unknown as { _id: string; name: string };

    const { accessToken, refreshToken } = await createSession(
      user as any,
      accessLevel,
      userAgent,
      ip,
      lembreMe,
    );

    user.lastLogin = new Date();
    await user.save();

    await saveAuditLog(
      'LOGIN_MFA',
      `Usuário ${user.email} autenticado com MFA.`,
      user.email,
      user.name,
    );

    return { accessToken, refreshToken };
  }
}
