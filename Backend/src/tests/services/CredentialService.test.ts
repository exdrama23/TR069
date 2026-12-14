import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { CredentialService } from '../../modules/credential/credential.service';
import Credential from '../../modules/credential/credential.model';
import AuditLog from '../../modules/audit/audit.model';
import { NotFoundError } from '../../core/utils/errorClasses';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  return {
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
  } as never;
}

const mockCredential = {
  _id: '507f191e810c19729de860ea',
  name: 'ISP Credential',
  type: 'PPPoE',
  username: 'user@isp',
  password: 'encrypted-password',
  enabled: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('CredentialService', () => {
  describe('list', () => {
    it('should return all credentials', async () => {
      jest.spyOn(Credential, 'find').mockReturnValue(mockQuery([mockCredential]));
      const credentials = await CredentialService.list();
      expect(credentials).toHaveLength(1);
      expect(credentials[0]!.name).toBe('ISP Credential');
    });
  });

  describe('getById', () => {
    it('should return credential when found', async () => {
      jest.spyOn(Credential, 'findById').mockReturnValue(mockQuery(mockCredential));
      const credential = await CredentialService.getById('507f191e810c19729de860ea');
      expect(credential.name).toBe('ISP Credential');
    });

    it('should throw NotFoundError when not found', async () => {
      jest.spyOn(Credential, 'findById').mockReturnValue(mockQuery(null));
      await expect(CredentialService.getById('507f191e810c19729de860ef')).rejects.toThrow(NotFoundError);
    });
  });

  describe('create', () => {
    it('should create credential and audit log', async () => {
      jest.spyOn(Credential, 'create').mockResolvedValue(mockCredential as never);

      const credential = await CredentialService.create(
        { name: 'ISP Credential', type: 'PPPoE', username: 'user', password: 'pass' } as never,
        'admin',
      );

      expect(credential.name).toBe('ISP Credential');
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Create Credential' }),
      );
    });
  });

  describe('update', () => {
    it('should update and return credential when found', async () => {
      const updated = { ...mockCredential, name: 'Updated Credential' };
      jest.spyOn(Credential, 'findByIdAndUpdate').mockReturnValue(mockQuery(updated));

      const credential = await CredentialService.update('507f191e810c19729de860ea', { name: 'Updated Credential' } as never);
      expect(credential.name).toBe('Updated Credential');
    });

    it('should throw NotFoundError when not found', async () => {
      jest.spyOn(Credential, 'findByIdAndUpdate').mockReturnValue(mockQuery(null));
      await expect(CredentialService.update('507f191e810c19729de860ef', {} as never)).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('should delete credential by id', async () => {
      jest.spyOn(Credential, 'findByIdAndDelete').mockReturnValue(mockQuery(mockCredential));
      await expect(CredentialService.delete('507f191e810c19729de860ea')).resolves.toBeUndefined();
    });
  });
});
