import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { FileService } from '../../modules/file/file.service';
import FileMetadata from '../../modules/file/file.model';
import AuditLog from '../../modules/audit/audit.model';

jest.spyOn(AuditLog, 'create').mockResolvedValue({} as any);

function mockQuery(result: any) {
  return {
    exec: jest.fn<() => Promise<any>>().mockResolvedValue(result),
  } as any;
}

const mockFile = {
  _id: '507f191e810c19729de860ea',
  name: 'config-backup.cfg',
  type: 'CONFIG',
  path: '/uploads/config-backup.cfg',
  size: 2048,
  uploadedBy: 'admin',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('FileService', () => {
  describe('list', () => {
    it('should return all file metadata', async () => {
      jest.spyOn(FileMetadata, 'find').mockReturnValue(mockQuery([mockFile]));
      const files = await FileService.list();
      expect(files).toHaveLength(1);
      expect(files[0]!.name).toBe('config-backup.cfg');
    });
  });

  describe('create', () => {
    it('should create file metadata and audit log', async () => {
      jest.spyOn(FileMetadata, 'create').mockResolvedValue(mockFile as any);

      const file = await FileService.create(
        { name: 'config-backup.cfg', type: 'CONFIG', path: '/uploads/config-backup.cfg', size: 2048 } as any,
        'admin',
      );

      expect(file.name).toBe('config-backup.cfg');
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Upload File Metadata' }),
      );
    });
  });

  describe('delete', () => {
    it('should delete file metadata by id', async () => {
      jest.spyOn(FileMetadata, 'findByIdAndDelete').mockReturnValue(mockQuery(mockFile));
      await expect(FileService.delete('507f191e810c19729de860ea')).resolves.toBeUndefined();
    });
  });
});
