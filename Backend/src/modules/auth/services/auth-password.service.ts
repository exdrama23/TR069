import 'reflect-metadata';
import bcrypt from 'bcrypt';
import { injectable, inject } from 'tsyringe';

import User from '../../user/user.model';
import AuditLog from '../../audit/audit.model';
import logger from '../../../core/logger/logger';
import { AuthError, ForbiddenError, NotFoundError } from '../../../core/utils/errorClasses';
import {
  compareRawWithHmacSHA256Hash,
  createHighEntropyString,
  createHmacSHA256Hash,
} from '../../../core/utils/crypto.utils';
import { Argon2Provider } from '../providers/argon2.provider';
import { SessionProvider } from '../providers/session.provider';
import { RequestResetPasswordProvider } from '../providers/request-reset-password.provider';
import type { AccessTokenPayload } from '../entities/access-token-payload.entity';

@injectable()
export class AuthPasswordService {
  private readonly argon2 = new Argon2Provider();

  constructor(
    @inject(RequestResetPasswordProvider)
    private readonly resetProvider: RequestResetPasswordProvider,
    @inject(SessionProvider)
    private readonly sessionProvider: SessionProvider,
  ) {}

  // -------------------------------------------------------------------------
  // Helpers privados — extraídos de auth.service.ts (linhas 30-42 e 67-76)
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
  // forgetPassword — extraído de auth.service.ts (544-569)
  // Mantém idempotência: não revela se e-mail existe; early return se já
  // existe solicitação pendente ou usuário não encontrado.
  // -------------------------------------------------------------------------

  async forgetPassword(email: string, _userAgent = '', _ip = ''): Promise<void> {
    const alreadyExists = await this.resetProvider.exists(email);
    if (alreadyExists) return;

    const user = await User.findOne({ email });
    if (!user) return;

    const token = createHighEntropyString();
    const tokenHash = createHmacSHA256Hash(token);

    const created = await this.resetProvider.create(email, { tokenHash });
    if (!created) return;

    logger.info({ email }, '[PASSWORD_RESET] Token gerado e enviado ao e-mail do usuário');

    await this.saveAuditLog(
      'PASSWORD_FORGET',
      `Solicitação de redefinição de senha para ${email}.`,
      email,
      user.name,
    );
  }

  // -------------------------------------------------------------------------
  // resetPassword — extraído de auth.service.ts (571-614)
  // Valida token HMAC, garante nova senha ≠ anterior, incrementa
  // tokenVersion e invalida todas as sessões via SessionProvider.
  // -------------------------------------------------------------------------

  async resetPassword(
    email: string,
    token: string,
    novaSenha: string,
    _userAgent = '',
    _ip = '',
  ): Promise<void> {
    const request = await this.resetProvider.find(email);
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
      const igualAnterior = await this.comparePassword(user.password, novaSenha);
      if (igualAnterior) {
        throw new AuthError('A nova senha não pode ser igual à anterior.');
      }
    }

    await this.resetProvider.remove(email);

    const newPasswordHash = await this.argon2.hash(novaSenha);

    user.password = newPasswordHash;
    user.tokenVersion += 1;
    await user.save();

    await this.sessionProvider.invalidateAllByUserId(String(user._id), user.tokenVersion);

    await this.saveAuditLog(
      'PASSWORD_RESET',
      `Senha redefinida para ${email}. Todas as sessões foram invalidadas.`,
      email,
      user.name,
    );
  }

  // -------------------------------------------------------------------------
  // removeAccount — extraído de auth.service.ts (616-648)
  // Gestão de conta/senha: valida sessão, confirma senha (se houver),
  // remove usuário e invalida sessões com tokenVersion +1.
  // -------------------------------------------------------------------------

  async removeAccount(
    senha: string | undefined,
    user: AccessTokenPayload,
    _userAgent = '',
    _ip = '',
  ): Promise<void> {
    const session = await this.sessionProvider.findBySessionId(user.sessionId);
    if (!session) throw new NotFoundError('Sessão');

    const usuario = await User.findById(user.sub);
    if (!usuario) throw new NotFoundError('Usuário');

    if (usuario.password) {
      if (!senha) {
        throw new ForbiddenError('Senha obrigatória para remover a conta.');
      }
      const validPassword = await this.comparePassword(usuario.password, senha);
      if (!validPassword) throw new ForbiddenError('Senha inválida.');
    }

    await User.findByIdAndDelete(user.sub);

    await this.sessionProvider.invalidateAllByUserId(user.sub, (usuario.tokenVersion ?? 0) + 1);

    await AuditLog.create({
      deviceId: 'system',
      serialNumber: 'AUTH',
      action: 'REMOVE_ACCOUNT',
      details: `Conta ${usuario.email} removida.`,
      user: usuario.email,
      timestamp: new Date(),
    });
  }
}
