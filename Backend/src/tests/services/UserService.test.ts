import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { UserService } from '../../modules/user/user.service';
import User from '../../modules/user/user.model';
import AuditLog from '../../modules/audit/audit.model';
import { NotFoundError } from '../../core/utils/errorClasses';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  return {
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
  } as never;
}

const mockUser = {
  _id: '507f191e810c19729de860ea',
  name: 'John Doe',
  email: 'john@example.com',
  accessLevelId: '507f191e810c19729de860eb',
  isActive: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('UserService', () => {
  describe('list', () => {
    it('should return all users', async () => {
      jest.spyOn(User, 'find').mockReturnValue(mockQuery([mockUser]));
      const users = await UserService.list();
      expect(users).toHaveLength(1);
      expect(users[0]!.email).toBe('john@example.com');
    });

    it('should return empty array when no users exist', async () => {
      jest.spyOn(User, 'find').mockReturnValue(mockQuery([]));
      const users = await UserService.list();
      expect(users).toEqual([]);
    });
  });

  describe('create', () => {
    const createInput = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'secret123',
      accessLevelId: '507f191e810c19729de860eb',
    } as never;

    it('should create user and audit log', async () => {
      jest.spyOn(User, 'create').mockResolvedValue(mockUser as never);

      const user = await UserService.create(createInput, 'admin');

      expect(user.email).toBe('john@example.com');
      expect(User.create).toHaveBeenCalled();
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Create User' }),
      );
    });
  });

  describe('update', () => {
    const updateInput = { name: 'John Updated' } as never;

    it('should update and return user when found', async () => {
      const updatedUser = { ...mockUser, name: 'John Updated' };
      jest.spyOn(User, 'findByIdAndUpdate').mockReturnValue(mockQuery(updatedUser));

      const user = await UserService.update('507f191e810c19729de860ea', updateInput);
      expect(user.name).toBe('John Updated');
    });

    it('should throw NotFoundError when user not found', async () => {
      jest.spyOn(User, 'findByIdAndUpdate').mockReturnValue(mockQuery(null));

      await expect(UserService.update('507f191e810c19729de860ef', updateInput)).rejects.toThrow(NotFoundError);
    });
  });

  describe('remove', () => {
    it('should delete and return user when found', async () => {
      jest.spyOn(User, 'findByIdAndDelete').mockReturnValue(mockQuery(mockUser));

      const user = await UserService.remove('507f191e810c19729de860ea');
      expect(user?.email).toBe('john@example.com');
    });

    it('should throw NotFoundError when user not found', async () => {
      jest.spyOn(User, 'findByIdAndDelete').mockReturnValue(mockQuery(null));

      await expect(UserService.remove('507f191e810c19729de860ef')).rejects.toThrow(NotFoundError);
    });
  });
});
