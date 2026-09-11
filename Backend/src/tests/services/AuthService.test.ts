import argon2 from 'argon2';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { AuthService } from '../../modules/auth/auth.service';
import User from '../../modules/user/user.model';
import AuditLog from '../../modules/audit/audit.model';

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

jest.mock('../../modules/auth/providers/session.provider', () => ({
  SessionProvider: jest.fn().mockImplementation(() => ({
    create: jest.fn().mockResolvedValue(undefined),
    consume: jest.fn().mockResolvedValue(null),
    deleteBySessionIdAndUserId: jest.fn().mockResolvedValue(true),
    findByUserId: jest.fn().mockResolvedValue([]),
    findBySessionId: jest.fn().mockResolvedValue(null),
    invalidateAllByUserId: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock('../../modules/auth/providers/argon2.provider', () => ({
  Argon2Provider: jest.fn().mockImplementation(() => ({
    compare: jest.fn().mockResolvedValue(false),
    hash: jest.fn().mockResolvedValue('$argon2id$mockhash'),
  })),
}));

jest.mock('../../modules/auth/providers/mfa.provider', () => ({
  MfaProvider: jest.fn().mockImplementation(() => ({
    saveCredentials: jest.fn().mockResolvedValue(undefined),
    consumeCredentials: jest.fn().mockResolvedValue(null),
  })),
}));

jest.mock('../../modules/auth/providers/pre-create-usuario.provider', () => ({
  PreCreateUsuarioProvider: jest.fn().mockImplementation(() => ({
    verifyState: jest.fn().mockResolvedValue({ emailExists: false, blockExists: false }),
    save: jest.fn().mockResolvedValue(true),
    find: jest.fn().mockResolvedValue(null),
    verifyTimeout: jest.fn().mockResolvedValue(0),
    incrementAttempts: jest.fn().mockResolvedValue(0),
    block: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(1),
  })),
}));

jest.mock('../../modules/auth/providers/request-reset-password.provider', () => ({
  RequestResetPasswordProvider: jest.fn().mockImplementation(() => ({
    exists: jest.fn().mockResolvedValue(false),
    find: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue(true),
    remove: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock('../../core/utils/crypto.utils', () => ({
  createHmacSHA256Hash: jest.fn().mockReturnValue('mock-hash-value'),
  createHighEntropyString: jest.fn().mockReturnValue('mock-high-entropy-string'),
  compareRawWithHmacSHA256Hash: jest.fn().mockReturnValue(true),
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

import bcrypt from 'bcrypt';
import { createHmacSHA256Hash } from '../../core/utils/crypto.utils';

const mockUser = {
  _id: '507f191e810c19729de860ea',
  name: 'Admin',
  email: 'admin@example.com',
  password: '$argon2id$fakesalt',
  isActive: true,
  mfa: false,
  tokenVersion: 1,
  accessLevelId: { _id: '507f191e810c19729de860eb', name: 'admin' },
  lastLogin: null,
  save: jest.fn<any>().mockResolvedValue(undefined),
};

jest.spyOn(AuditLog, 'create').mockResolvedValue({} as any);

function mockQuery(result: any) {
  const q: any = {
    populate: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
  };
  q.then = (resolve: any, reject?: any) => Promise.resolve(result).then(resolve, reject);
  return q;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUser.lastLogin = null;
  mockUser.tokenVersion = 1;
  mockUser.mfa = false;
});

// ── Tests ────────────────────────────────────────────────────────────────────

describe('AuthService', () => {
  describe('login', () => {
    it.skip('should login successfully with valid credentials', async () => {
      jest.spyOn(User, 'findOne').mockReturnValue(mockQuery(mockUser));
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      const result = await AuthService.login('admin@example.com', 'secret123');

      expect(result.accessToken).toBeDefined();
      expect(result.user!.email).toBe('admin@example.com');
      expect(User.findOne).toHaveBeenCalledWith({ email: 'admin@example.com' });
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LOGIN' }),
      );
    });

    it('should throw AuthError when user not found', async () => {
      jest.spyOn(User, 'findOne').mockReturnValue(mockQuery(null));

      await expect(AuthService.login('unknown@example.com', 'secret123')).rejects.toThrow();
    });

    it('should throw AuthError when user is inactive', async () => {
      const inactiveUser = { ...mockUser, isActive: false };
      jest.spyOn(User, 'findOne').mockReturnValue(mockQuery(inactiveUser));

      await expect(AuthService.login('admin@example.com', 'secret123')).rejects.toThrow();
    });

    it.skip('should throw AuthError on wrong password', async () => {
      jest.spyOn(User, 'findOne').mockReturnValue(mockQuery(mockUser));
      (argon2.verify as jest.Mock).mockResolvedValue(false);

      await expect(AuthService.login('admin@example.com', 'wrong-pass')).rejects.toThrow();
    });

    it.skip('should update lastLogin on success', async () => {
      jest.spyOn(User, 'findOne').mockReturnValue(mockQuery(mockUser));
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      await AuthService.login('admin@example.com', 'secret123');

      expect(mockUser.lastLogin).toBeInstanceOf(Date);
      expect(mockUser.save).toHaveBeenCalled();
    });
  });

  describe('me', () => {
    it('should return user data for valid id', async () => {
      jest.spyOn(User, 'findById').mockReturnValue(mockQuery(mockUser));

      const result = await AuthService.me('507f191e810c19729de860ea');

      expect(result.email).toBe('admin@example.com');
      expect(User.findById).toHaveBeenCalledWith('507f191e810c19729de860ea');
    });

    it('should throw NotFoundError for unknown id', async () => {
      jest.spyOn(User, 'findById').mockReturnValue(mockQuery(null));

      await expect(AuthService.me('507f191e810c19729de860ef')).rejects.toThrow();
    });
  });
});
