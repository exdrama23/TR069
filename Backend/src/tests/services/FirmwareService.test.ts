import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { FirmwareService } from '../../modules/firmware/firmware.service';
import Firmware from '../../modules/firmware/firmware.model';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import AuditLog from '../../modules/audit/audit.model';
import { NotFoundError, ValidationError } from '../../core/utils/errorClasses';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  const q = {
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
    then: <R>(resolve: (val: T) => R, reject?: (err: unknown) => R) => Promise.resolve(result).then(resolve, reject),
  };
  return q as never;
}

const mockFirmware = {
  _id: '507f191e810c19729de860ea',
  vendor: 'FiberHome',
  productClass: 'F670L',
  hardwareVersion: 'V1.0',
  softwareVersion: 'V3.2.1',
  md5Checksum: 'abc123',
  fileUrl: '/uploads/firmware/test.bin',
  fileName: 'test.bin',
  fileSize: 1024,
  uploadedBy: 'admin',
  save: jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('FirmwareService', () => {
  describe('registerFirmware', () => {
    it('should create and return a new firmware record', async () => {
      jest.spyOn(Firmware.prototype, 'save').mockResolvedValue(mockFirmware as never);
      const firmware = await FirmwareService.registerFirmware(mockFirmware as never);

      expect(firmware).toMatchObject({ vendor: 'FiberHome', softwareVersion: 'V3.2.1' });
    });
  });

  describe('getFirmwareById', () => {
    it('should return firmware when found', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(mockFirmware as never);

      const firmware = await FirmwareService.getFirmwareById('507f191e810c19729de860ea');
      expect(firmware.softwareVersion).toBe('V3.2.1');
    });

    it('should throw NotFoundError when not found', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(null);

      await expect(FirmwareService.getFirmwareById('507f191e810c19729de860ef')).rejects.toThrow(NotFoundError);
    });
  });

  describe('list', () => {
    it('should return all firmware sorted by creation date', async () => {
      jest.spyOn(Firmware, 'find').mockReturnValue(mockQuery([mockFirmware]));

      const list = await FirmwareService.list();
      expect(list).toHaveLength(1);
      expect(list[0]!.vendor).toBe('FiberHome');
    });

    it('should return empty array when no firmware exists', async () => {
      jest.spyOn(Firmware, 'find').mockReturnValue(mockQuery([]));

      const list = await FirmwareService.list();
      expect(list).toEqual([]);
    });
  });

  describe('uploadMetadata', () => {
    it('should create firmware and audit log', async () => {
      const file = { path: '/uploads/test.bin', filename: 'test.bin', size: 2048 } as Express.Multer.File;
      jest.spyOn(Firmware, 'create').mockResolvedValue(mockFirmware as never);

      const firmware = await FirmwareService.uploadMetadata(
        'FiberHome', 'F670L', 'V1.0', 'V3.2.1', 'abc123', file, 'admin',
      );

      expect(firmware).toBeDefined();
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Firmware Uploaded' }),
      );
    });
  });

  describe('validateUpgrade', () => {
    const deviceId = '507f191e810c19729de860eb';
    const firmwareId = '507f191e810c19729de860ea';

    it('should pass when vendor and product match', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(mockFirmware as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue({
        DeviceID: { Manufacturer: 'FiberHome', ProductClass: 'F670L' },
      } as never);

      const result = await FirmwareService.validateUpgrade(deviceId, firmwareId);
      expect(result.device).toBeDefined();
      expect(result.firmware).toBeDefined();
    });

    it('should throw NotFoundError when firmware not found', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(null);

      await expect(FirmwareService.validateUpgrade(deviceId, firmwareId)).rejects.toThrow(NotFoundError);
    });

    it('should throw NotFoundError when device not found in ACS', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(mockFirmware as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue(null);

      await expect(FirmwareService.validateUpgrade(deviceId, firmwareId)).rejects.toThrow(NotFoundError);
    });

    it('should throw ValidationError on vendor mismatch', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(mockFirmware as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue({
        DeviceID: { Manufacturer: 'Huawei', ProductClass: 'F670L' },
      } as never);

      await expect(FirmwareService.validateUpgrade(deviceId, firmwareId)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError on product class mismatch', async () => {
      jest.spyOn(Firmware, 'findById').mockResolvedValue(mockFirmware as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue({
        DeviceID: { Manufacturer: 'FiberHome', ProductClass: 'HG8245' },
      } as never);

      await expect(FirmwareService.validateUpgrade(deviceId, firmwareId)).rejects.toThrow(ValidationError);
    });
  });
});
