import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';

import { container } from '../../core/di/container';
import { AuthService } from '../../modules/auth/auth.service';
import { AuthSessionService } from '../../modules/auth/services/auth-session.service';
import { AuthRegistrationService } from '../../modules/auth/services/auth-registration.service';
import { AuthError, NotFoundError } from '../../core/utils/errorClasses';
import User from '../../modules/user/user.model';

import type { LoginResult } from '../../modules/auth/auth.service';
import type { AuthRepository } from '../../modules/auth/auth.repository';
import type { SessionProvider } from '../../modules/auth/providers/session.provider';
import type { MfaProvider } from '../../modules/auth/providers/mfa.provider';
import type { PreCreateUsuarioProvider } from '../../modules/auth/providers/pre-create-usuario.provider';

type FindOneReturn = ReturnType<typeof User.findOne>;
type FindByIdReturn = ReturnType<typeof User.findById>;

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    _id: '507f191e810c19729de860ea',
    name: 'Admin',
    email: 'admin@example.com',
    password: 'not-a-valid-hash',
    isActive: true,
    mfa: false,
    tokenVersion: 1,
    lastLogin: null as Date | null,
    accessLevelId: { _id: '507f191e810c19729de860eb', name: 'admin' },
    save: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    ...overrides,
  };
}

function mockFindOneQuery(result: unknown): FindOneReturn {
  return { populate: () => Promise.resolve(result) } as unknown as FindOneReturn;
}

function mockFindByIdQuery(result: unknown): FindByIdReturn {
  return {
    populate: () => ({ select: () => Promise.resolve(result) }),
  } as unknown as FindByIdReturn;
}

let sessionService: AuthSessionService;
let registrationService: AuthRegistrationService;

beforeEach(() => {
  jest.restoreAllMocks();

  sessionService = new AuthSessionService(
    {} as unknown as AuthRepository,
    {} as unknown as SessionProvider,
    {} as unknown as MfaProvider,
  );
  registrationService = new AuthRegistrationService({} as unknown as PreCreateUsuarioProvider);

  container.registerInstance(AuthSessionService, sessionService);
  container.registerInstance(AuthRegistrationService, registrationService);
});

describe('AuthService (fachada)', () => {
  describe('login', () => {
    it('should delegate to AuthSessionService with all arguments', async () => {
      const expected: LoginResult = { accessToken: 'access-token' };
      const login = jest.spyOn(sessionService, 'login').mockResolvedValue(expected);

      const result = await AuthService.login('admin@example.com', 'secret123', 'jest-agent', '10.0.0.1', true);

      expect(login).toHaveBeenCalledWith('admin@example.com', 'secret123', 'jest-agent', '10.0.0.1', true);
      expect(result).toBe(expected);
    });

    it('should propagate AuthError from the session service', async () => {
      jest.spyOn(sessionService, 'login').mockRejectedValue(new AuthError('Credenciais inválidas'));

      await expect(AuthService.login('unknown@example.com', 'secret123')).rejects.toThrow(AuthError);
    });
  });

  describe('me', () => {
    it('should delegate to AuthRegistrationService', async () => {
      const expected = {
        id: '507f191e810c19729de860ea',
        name: 'Admin',
        email: 'admin@example.com',
        accessLevel: { _id: '507f191e810c19729de860eb', name: 'admin' },
      };
      const me = jest.spyOn(registrationService, 'me').mockResolvedValue(expected);

      const result = await AuthService.me('507f191e810c19729de860ea');

      expect(me).toHaveBeenCalledWith('507f191e810c19729de860ea');
      expect(result).toBe(expected);
    });
  });
});

describe('AuthService.login (comportamento do AuthSessionService)', () => {
  it('should throw AuthError when user not found', async () => {
    jest.spyOn(User, 'findOne').mockReturnValue(mockFindOneQuery(null));

    await expect(AuthService.login('unknown@example.com', 'secret123')).rejects.toThrow(AuthError);
  });

  it('should throw AuthError when user is inactive', async () => {
    jest.spyOn(User, 'findOne').mockReturnValue(mockFindOneQuery(makeUser({ isActive: false })));

    await expect(AuthService.login('admin@example.com', 'secret123')).rejects.toThrow(AuthError);
  });

  it('should throw AuthError when the account has no password', async () => {
    jest.spyOn(User, 'findOne').mockReturnValue(mockFindOneQuery(makeUser({ password: '' })));

    await expect(AuthService.login('admin@example.com', 'secret123')).rejects.toThrow(
      'Esta conta não possui senha configurada.',
    );
  });

  it('should throw AuthError on wrong password', async () => {
    const user = makeUser();
    jest.spyOn(User, 'findOne').mockReturnValue(mockFindOneQuery(user));

    await expect(AuthService.login('admin@example.com', 'wrong-pass')).rejects.toThrow(
      'Credenciais inválidas',
    );
    expect(user.save).not.toHaveBeenCalled();
  });

  it('should not reach the session provider for invalid credentials', async () => {
    const create = jest.fn<SessionProvider['create']>();
    sessionService = new AuthSessionService(
      {} as unknown as AuthRepository,
      { create } as unknown as SessionProvider,
      {} as unknown as MfaProvider,
    );
    container.registerInstance(AuthSessionService, sessionService);
    jest.spyOn(User, 'findOne').mockReturnValue(mockFindOneQuery(null));

    await expect(AuthService.login('unknown@example.com', 'secret123')).rejects.toThrow(AuthError);
    expect(create).not.toHaveBeenCalled();
  });
});

describe('AuthService.me (comportamento do AuthRegistrationService)', () => {
  it('should return user data for valid id', async () => {
    jest.spyOn(User, 'findById').mockReturnValue(mockFindByIdQuery(makeUser()));

    const result = await AuthService.me('507f191e810c19729de860ea');

    expect(result.email).toBe('admin@example.com');
    expect(User.findById).toHaveBeenCalledWith('507f191e810c19729de860ea');
  });

  it('should throw NotFoundError for unknown id', async () => {
    jest.spyOn(User, 'findById').mockReturnValue(mockFindByIdQuery(null));

    await expect(AuthService.me('507f191e810c19729de860ef')).rejects.toThrow(NotFoundError);
  });
});
