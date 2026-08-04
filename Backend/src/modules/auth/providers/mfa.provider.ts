import { RedisService } from '../../../infra/redis/redis.service';

const redisService = new RedisService();

const MFA_CREDENTIALS_TTL = 10 * 60;

interface MfaSession {
  email: string;
  role: string;
  codeHash: string;
}

function mfaSessionKey(mfaTokenHash: string) {
  return `mfa:ses:${mfaTokenHash}` as const;
}

export class MfaProvider {
  async saveCredentials(email: string, role: string, mfaTokenHash: string, codeHash: string) {
    const session: MfaSession = { email, role, codeHash };
    await redisService.set(
      mfaSessionKey(mfaTokenHash),
      JSON.stringify(session),
      MFA_CREDENTIALS_TTL,
    );
  }

  async consumeCredentials(mfaTokenHash: string, codeHash: string) {
    const raw = await redisService.getdel(mfaSessionKey(mfaTokenHash), false);
    if (!raw) return null;

    const session: MfaSession = JSON.parse(raw);
    if (session.codeHash !== codeHash) return null;

    return { email: session.email, role: session.role };
  }
}
