import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { BackupService } from '../../modules/backup/backup.service';
import CpeBackup from '../../modules/backup/backup.model';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import AuditLog from '../../modules/audit/audit.model';
import { NotFoundError } from '../../core/utils/errorClasses';
import fs from 'fs/promises';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);
jest.spyOn(fs, 'mkdir').mockResolvedValue(undefined as never);
jest.spyOn(fs, 'writeFile').mockResolvedValue(undefined as never);

function mockQuery<T>(result: T) {
  const q = {
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
    then: <R>(resolve: (val: T) => R, reject?: (err: unknown) => R) => Promise.resolve(result).then(resolve, reject),
  };
  return q as never;
}

const mockBackup = {
  _id: '507f191e810c19729de860ea',
  deviceId: '507f191e810c19729de860eb',
  serialNumber: 'GPON123',
  fileName: 'BACKUP_GPON123_2026-06-30.cfg',
  fileUrl: 'PENDING_SYNC',
  triggerType: 'MANUAL',
  status: 'PENDING',
  requestedBy: 'admin',
  completedAt: null,
  fileSize: 0,
  save: jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
};

const mockCompletedBackup = {
  ...mockBackup,
  status: 'COMPLETED',
  fileUrl: '/storage/backups/BACKUP_GPON123_2026-06-30.cfg',
  fileSize: 4096,
  completedAt: new Date('2026-06-30T10:00:00Z'),
};

const mockGenieacsDevice = {
  DeviceID: { SerialNumber: 'GPON123', ProductClass: 'F670L', Manufacturer: 'FiberHome' },
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('BackupService', () => {
  describe('requestBackup', () => {
    it('should create a backup record and trigger ACS task', async () => {
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue(mockGenieacsDevice as never);
      jest.spyOn(GenieAcsService, 'requestBackup').mockResolvedValue({} as never);
      jest.spyOn(CpeBackup.prototype, 'save').mockResolvedValue(mockBackup as never);

      const backup = await BackupService.requestBackup('507f191e810c19729de860eb', 'admin', 'MANUAL');

      expect(backup.serialNumber).toBe('GPON123');
      expect(backup.triggerType).toBe('MANUAL');
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Backup Requested' }),
      );
    });

    it('should throw NotFoundError when device not found in ACS', async () => {
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue(null);

      await expect(BackupService.requestBackup('unknown-device', 'admin')).rejects.toThrow(NotFoundError);
    });
  });

  describe('syncFileToS3', () => {
    it('should download, save locally, update status, and clean up ACS', async () => {
      const backupDoc = {
        ...mockBackup,
        save: jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
      };
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(backupDoc));
      jest.spyOn(GenieAcsService, 'downloadFile').mockResolvedValue(Buffer.from('config data'));
      jest.spyOn(GenieAcsService, 'deleteFileFromACS').mockResolvedValue(true);

      await BackupService.syncFileToS3('507f191e810c19729de860ea');

      expect(backupDoc.status).toBe('COMPLETED');
      expect(backupDoc.fileSize).toBe(11);
      expect(fs.mkdir).toHaveBeenCalled();
      expect(fs.writeFile).toHaveBeenCalled();
      expect(GenieAcsService.deleteFileFromACS).toHaveBeenCalledWith(mockBackup.fileName);
    });

    it('should set status to FAILED on error', async () => {
      const backupDoc = {
        ...mockBackup,
        save: jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
      };
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(backupDoc));
      jest.spyOn(GenieAcsService, 'downloadFile').mockRejectedValue(new Error('Network error'));

      await BackupService.syncFileToS3('507f191e810c19729de860ea');

      expect(backupDoc.status).toBe('FAILED');
    });

    it('should silently return when backup not found', async () => {
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(null));

      await expect(BackupService.syncFileToS3('nonexistent-id')).resolves.toBeUndefined();
    });
  });

  describe('getSecureDownloadUrl', () => {
    it('should return file URL for completed backup', async () => {
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(mockCompletedBackup));

      const url = await BackupService.getSecureDownloadUrl('507f191e810c19729de860ea');
      expect(url).toBe(mockCompletedBackup.fileUrl);
    });

    it('should throw NotFoundError when backup not completed', async () => {
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(mockBackup));

      await expect(BackupService.getSecureDownloadUrl('507f191e810c19729de860ea')).rejects.toThrow(NotFoundError);
    });

    it('should throw NotFoundError when backup not found', async () => {
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(null));

      await expect(BackupService.getSecureDownloadUrl('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('restoreBackup', () => {
    it('should restore a completed backup', async () => {
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(mockCompletedBackup));
      jest.spyOn(GenieAcsService, 'restoreBackup').mockResolvedValue({} as never);

      const result = await BackupService.restoreBackup('507f191e810c19729de860ea', 'admin');

      expect(result).toBeDefined();
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Backup Restore Started' }),
      );
    });

    it('should throw NotFoundError when backup is not completed', async () => {
      jest.spyOn(CpeBackup, 'findById').mockReturnValue(mockQuery(mockBackup));

      await expect(BackupService.restoreBackup('507f191e810c19729de860ea', 'admin')).rejects.toThrow(NotFoundError);
    });
  });

  describe('listBackupsByDevice', () => {
    it('should return backups for a device sorted by date', async () => {
      jest.spyOn(CpeBackup, 'find').mockReturnValue(mockQuery([mockCompletedBackup]));

      const backups = await BackupService.listBackupsByDevice('507f191e810c19729de860eb');
      expect(backups).toHaveLength(1);
      expect(backups[0]!.deviceId).toBe('507f191e810c19729de860eb');
    });
  });
});
