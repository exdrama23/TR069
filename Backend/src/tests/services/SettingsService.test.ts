import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { SettingsService } from '../../modules/settings/settings.service';
import Settings from '../../modules/settings/settings.model';
import AuditLog from '../../modules/audit/audit.model';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  return {
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
  } as never;
}

const mockSettings = {
  _id: '507f191e810c19729de860ea',
  systemName: 'My ISP',
  timezone: 'America/Sao_Paulo',
  monitoringInterval: 300,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('SettingsService', () => {
  describe('get', () => {
    it('should return existing settings', async () => {
      jest.spyOn(Settings, 'findOne').mockReturnValue(mockQuery(mockSettings));
      const settings = await SettingsService.get();
      expect(settings.systemName).toBe('My ISP');
    });

    it('should create and return default settings when none exist', async () => {
      jest.spyOn(Settings, 'findOne').mockReturnValue(mockQuery(null));
      jest.spyOn(Settings, 'create').mockResolvedValue({ _id: 'new', systemName: '' } as never);

      const settings = await SettingsService.get();
      expect(Settings.create).toHaveBeenCalledWith({});
      expect(settings).toBeDefined();
    });
  });

  describe('update', () => {
    it('should update existing settings and audit log', async () => {
      jest.spyOn(Settings, 'findOne').mockReturnValue(mockQuery(mockSettings));
      jest.spyOn(Settings, 'findOneAndUpdate').mockReturnValue(mockQuery({ ...mockSettings, systemName: 'Updated ISP' }));

      const settings = await SettingsService.update({ systemName: 'Updated ISP' } as never, 'admin');
      expect(settings.systemName).toBe('Updated ISP');
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Update System Settings' }),
      );
    });

    it('should create settings if none exist and then update', async () => {
      jest.spyOn(Settings, 'findOne').mockReturnValueOnce(mockQuery(null));
      jest.spyOn(Settings, 'create').mockResolvedValue(mockSettings as never);
      jest.spyOn(Settings, 'findOneAndUpdate').mockReturnValue(mockQuery(mockSettings));

      const settings = await SettingsService.update({ systemName: 'New ISP' } as never, 'admin');
      expect(settings).toBeDefined();
      expect(Settings.create).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete settings and audit log', async () => {
      jest.spyOn(Settings, 'findOneAndDelete').mockReturnValue(mockQuery(mockSettings));

      await SettingsService.remove('admin');

      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Delete System Settings' }),
      );
    });
  });
});
