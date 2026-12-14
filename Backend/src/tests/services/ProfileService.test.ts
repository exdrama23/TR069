import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { ProfileService } from '../../modules/profile/profile.service';
import Profile from '../../modules/profile/profile.model';
import AuditLog from '../../modules/audit/audit.model';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  return {
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
  } as never;
}

const mockProfile = {
  _id: '507f191e810c19729de860ea',
  name: 'Corporate Profile',
  description: 'Perfil para clientes corporativos',
  enabled: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ProfileService', () => {
  describe('list', () => {
    it('should return all profiles', async () => {
      jest.spyOn(Profile, 'find').mockReturnValue(mockQuery([mockProfile]));
      const profiles = await ProfileService.list();
      expect(profiles).toHaveLength(1);
      expect(profiles[0]!.name).toBe('Corporate Profile');
    });
  });

  describe('create', () => {
    it('should create profile and audit log', async () => {
      jest.spyOn(Profile, 'create').mockResolvedValue(mockProfile as never);

      const profile = await ProfileService.create(
        { name: 'Corporate Profile', description: 'Perfil corporativo' } as never,
        'admin',
      );

      expect(profile.name).toBe('Corporate Profile');
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Create Profile' }),
      );
    });
  });

  describe('delete', () => {
    it('should delete profile by id', async () => {
      jest.spyOn(Profile, 'findByIdAndDelete').mockReturnValue(mockQuery(mockProfile));
      await expect(ProfileService.delete('507f191e810c19729de860ea')).resolves.toBeUndefined();
    });
  });
});
