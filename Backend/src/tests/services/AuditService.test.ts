import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { AuditService } from '../../modules/audit/audit.service';
import AuditLog from '../../modules/audit/audit.model';
import { NotFoundError } from '../../core/utils/errorClasses';

function mockQuery<T>(result: T) {
  const q = {
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
    then: <R>(resolve: (val: T) => R, reject?: (err: unknown) => R) => Promise.resolve(result).then(resolve, reject),
  };
  return q as never;
}

const mockLogs = [
  {
    _id: '1',
    deviceId: 'dev1',
    serialNumber: 'GPON123',
    action: 'User Login',
    details: 'Usuário admin autenticado.',
    user: 'admin',
    status: 'success',
    timestamp: new Date('2026-06-30T10:00:00Z'),
    toObject: () => ({
      _id: '1',
      deviceId: 'dev1',
      serialNumber: 'GPON123',
      action: 'User Login',
      details: 'Usuário admin autenticado.',
      user: 'admin',
      status: 'success',
      timestamp: new Date('2026-06-30T10:00:00Z'),
    }),
  },
];

beforeEach(() => {
  jest.clearAllMocks();
});

describe('AuditService', () => {
  describe('getAll', () => {
    it('should return last 50 audit logs', async () => {
      jest.spyOn(AuditLog, 'find').mockReturnValue(mockQuery(mockLogs));

      const logs = await AuditService.getAll();
      expect(logs).toHaveLength(1);
      expect(logs[0]!.action).toBe('User Login');
      expect(AuditLog.find).toHaveBeenCalled();
    });

    it('should return empty array when no logs exist', async () => {
      jest.spyOn(AuditLog, 'find').mockReturnValue(mockQuery([]));

      const logs = await AuditService.getAll();
      expect(logs).toEqual([]);
    });
  });

  describe('getByDevice', () => {
    it('should return logs for a given device ID', async () => {
      jest.spyOn(AuditLog, 'find').mockReturnValue(mockQuery(mockLogs));

      const logs = await AuditService.getByDevice('dev1');
      expect(logs).toHaveLength(1);
      expect(logs[0]!.deviceId).toBe('dev1');
    });

    it('should throw NotFoundError when deviceId is empty', async () => {
      await expect(AuditService.getByDevice('')).rejects.toThrow(NotFoundError);
    });

    it('should return empty array when no logs for device', async () => {
      jest.spyOn(AuditLog, 'find').mockReturnValue(mockQuery([]));

      const logs = await AuditService.getByDevice('unknown-device');
      expect(logs).toEqual([]);
    });
  });
});
