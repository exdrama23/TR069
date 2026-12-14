import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { BulkActionService } from '../../modules/bulk-action/bulk-action.service';
import BulkAction from '../../modules/bulk-action/bulk-action.model';
import AuditLog from '../../modules/audit/audit.model';
import { ValidationError } from '../../core/utils/errorClasses';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  return {
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
  } as never;
}

const mockBulkAction = {
  _id: '507f191e810c19729de860ea',
  name: 'Firmware Upgrade',
  type: 'FIRMWARE_UPGRADE',
  status: 'Programado',
  devicesCount: 10,
  start: '2026-07-01T00:00:00Z',
  end: '2026-07-02T00:00:00Z',
  payload: '{"firmwareId": "abc"}',
  deviceIds: ['dev1', 'dev2'],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('BulkActionService', () => {
  describe('list', () => {
    it('should return all bulk actions', async () => {
      jest.spyOn(BulkAction, 'find').mockReturnValue(mockQuery([mockBulkAction]));
      const actions = await BulkActionService.list();
      expect(actions).toHaveLength(1);
      expect(actions[0]!.name).toBe('Firmware Upgrade');
    });
  });

  describe('create', () => {
    it('should create bulk action with audit log', async () => {
      jest.spyOn(BulkAction, 'create').mockResolvedValue(mockBulkAction as never);

      const action = await BulkActionService.create(
        { name: 'Firmware Upgrade', type: 'FIRMWARE_UPGRADE', devicesCount: 10 },
        'admin',
      );

      expect(action.name).toBe('Firmware Upgrade');
      expect(action.status).toBe('Programado');
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Create Bulk Action' }),
      );
    });

    it('should throw ValidationError when name is missing', async () => {
      await expect(
        BulkActionService.create({ name: '', type: 'FIRMWARE_UPGRADE' } as never, 'admin'),
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError when type is missing', async () => {
      await expect(
        BulkActionService.create({ name: 'Test', type: '' } as never, 'admin'),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('delete', () => {
    it('should delete bulk action by id', async () => {
      jest.spyOn(BulkAction, 'findByIdAndDelete').mockReturnValue(mockQuery(mockBulkAction));
      await expect(BulkActionService.delete('507f191e810c19729de860ea')).resolves.toBeUndefined();
    });
  });
});
