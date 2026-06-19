import { loginSchema } from '../shared/schemas/controllers/auth.schema';
import {
  getCpesSchema,
  getCpeParamsSchema,
  customRpcSchema,
  scheduleTaskSchema,
  createCpeSchema,
  pingDiagnosticSchema,
  tracerouteDiagnosticSchema,
  getDiagnosticParamsSchema,
} from '../shared/schemas/controllers/cpe.schema';
import {
  requestBackupSchema,
  massBackupSchema,
  restoreBackupParamsSchema,
  getDownloadUrlParamsSchema,
  listBackupsParamsSchema,
} from '../shared/schemas/controllers/backup.schema';
import {
  firmwareUploadSchema,
  bulkFirmwareUpdateSchema,
} from '../shared/schemas/controllers/firmware.schema';
import { cpeModelSchema } from '../shared/schemas/models/cpe.schema';
import { auditLogModelSchema } from '../shared/schemas/models/auditLog.schema';
import { paginationSchema } from '../shared/schemas/shared/pagination.schema';
import { deviceId } from '../shared/schemas/shared/deviceId.schema';
import { tr069Path } from '../shared/schemas/shared/tr069.schema';

describe('Auth Schemas', () => {
  describe('loginSchema', () => {
    it('accepts valid email and password', () => {
      const result = loginSchema.safeParse({ email: 'user@example.com', password: 'secret123' });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const result = loginSchema.safeParse({ email: 'not-an-email', password: 'secret123' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result as any).error.issues[0].path).toContain('email');
      }
    });

    it('rejects empty password', () => {
      const result = loginSchema.safeParse({ email: 'user@example.com', password: '' });
      expect(result.success).toBe(false);
    });

    it('rejects missing fields', () => {
      const result = loginSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});

describe('CPE Schemas', () => {
  describe('getCpesSchema', () => {
    it('applies defaults for page and limit', () => {
      const result = getCpesSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
        expect(result.data.order).toBe('desc');
      }
    });

    it('accepts optional filters', () => {
      const result = getCpesSchema.safeParse({
        productClass: 'F670L',
        status: 'Online',
        search: 'GPON',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid status', () => {
      const result = getCpesSchema.safeParse({ status: 'Invalid' });
      expect(result.success).toBe(false);
    });
  });

  describe('getCpeParamsSchema', () => {
    it('accepts valid 24-char hex id', () => {
      const result = getCpeParamsSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });

    it('rejects short id', () => {
      const result = getCpeParamsSchema.safeParse({ id: 'abc' });
      expect(result.success).toBe(false);
    });
  });

  describe('createCpeSchema', () => {
    it('accepts valid device data', () => {
      const result = createCpeSchema.safeParse({
        serialNumber: 'GPON123',
        modelName: 'F670L',
        ipAddress: '192.168.1.1',
      });
      expect(result.success).toBe(true);
    });

    it('rejects missing serialNumber', () => {
      const result = createCpeSchema.safeParse({ modelName: 'F670L' });
      expect(result.success).toBe(false);
    });

    it('accepts minimal data', () => {
      const result = createCpeSchema.safeParse({ serialNumber: 'GPON123', modelName: 'F670L' });
      expect(result.success).toBe(true);
    });
  });

  describe('pingDiagnosticSchema', () => {
    it('applies defaults', () => {
      const result = pingDiagnosticSchema.safeParse({
        id: '507f191e810c19729de860ea',
        host: '8.8.8.8',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.count).toBe(4);
        expect(result.data.timeout).toBe(1000);
      }
    });

    it('rejects count > 10', () => {
      const result = pingDiagnosticSchema.safeParse({
        id: '507f191e810c19729de860ea',
        host: '8.8.8.8',
        count: 20,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('tracerouteDiagnosticSchema', () => {
    it('accepts valid data', () => {
      const result = tracerouteDiagnosticSchema.safeParse({
        id: '507f191e810c19729de860ea',
        host: '8.8.8.8',
        maxHops: 15,
      });
      expect(result.success).toBe(true);
    });

    it('rejects maxHops > 64', () => {
      const result = tracerouteDiagnosticSchema.safeParse({
        id: '507f191e810c19729de860ea',
        host: '8.8.8.8',
        maxHops: 100,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('getDiagnosticParamsSchema', () => {
    it('accepts ping type', () => {
      const result = getDiagnosticParamsSchema.safeParse({
        id: '507f191e810c19729de860ea',
        type: 'ping',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid type', () => {
      const result = getDiagnosticParamsSchema.safeParse({
        id: '507f191e810c19729de860ea',
        type: 'invalid',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('customRpcSchema', () => {
    it('accepts valid RPC', () => {
      const result = customRpcSchema.safeParse({
        deviceId: '507f191e810c19729de860ea',
        parameter: 'Device.WiFi.SSID.1.SSID',
        value: 'MyNetwork',
      });
      expect(result.success).toBe(true);
    });

    it('rejects parameter without Device. prefix', () => {
      const result = customRpcSchema.safeParse({
        deviceId: '507f191e810c19729de860ea',
        parameter: 'Wrong.Path',
        value: 'test',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('scheduleTaskSchema', () => {
    it('accepts valid schedule', () => {
      const result = scheduleTaskSchema.safeParse({
        deviceId: 'dev-1',
        action: 'reboot',
        time: '2026-06-18T10:00:00.000Z',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid action', () => {
      const result = scheduleTaskSchema.safeParse({
        deviceId: 'dev-1',
        action: 'invalid',
        time: '2026-06-18T10:00:00.000Z',
      });
      expect(result.success).toBe(false);
    });

    it('rejects non-ISO datetime', () => {
      const result = scheduleTaskSchema.safeParse({
        deviceId: 'dev-1',
        action: 'reboot',
        time: 'not-a-date',
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('Backup Schemas', () => {
  it('requestBackupSchema accepts valid data', () => {
    const result = requestBackupSchema.safeParse({ deviceId: 'dev-1' });
    expect(result.success).toBe(true);
  });

  it('massBackupSchema accepts deviceIds array', () => {
    const result = massBackupSchema.safeParse({ deviceIds: ['dev-1', 'dev-2'] });
    expect(result.success).toBe(true);
  });

  it('massBackupSchema rejects empty array', () => {
    const result = massBackupSchema.safeParse({ deviceIds: [] });
    expect(result.success).toBe(false);
  });

  it('restoreBackupParamsSchema accepts id', () => {
    const result = restoreBackupParamsSchema.safeParse({ id: 'some-id' });
    expect(result.success).toBe(true);
  });

  it('getDownloadUrlParamsSchema accepts id', () => {
    const result = getDownloadUrlParamsSchema.safeParse({ id: 'some-id' });
    expect(result.success).toBe(true);
  });

  it('listBackupsParamsSchema accepts deviceId', () => {
    const result = listBackupsParamsSchema.safeParse({ deviceId: 'dev-1' });
    expect(result.success).toBe(true);
  });
});

describe('Firmware Schemas', () => {
  describe('firmwareUploadSchema', () => {
    it('accepts valid firmware data', () => {
      const result = firmwareUploadSchema.safeParse({
        vendor: 'FiberHome',
        productClass: 'F670L',
        hardwareVersion: 'V1.0',
        softwareVersion: 'V3.2.1',
        md5Checksum: 'd41d8cd98f00b204e9800998ecf8427e',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid md5 length', () => {
      const result = firmwareUploadSchema.safeParse({
        vendor: 'FiberHome',
        productClass: 'F670L',
        hardwareVersion: 'V1.0',
        softwareVersion: 'V3.2.1',
        md5Checksum: 'short',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('bulkFirmwareUpdateSchema', () => {
    it('accepts valid bulk update', () => {
      const result = bulkFirmwareUpdateSchema.safeParse({
        firmwareId: 'fw-1',
        deviceIds: ['dev-1', 'dev-2'],
      });
      expect(result.success).toBe(true);
    });

    it('rejects empty deviceIds', () => {
      const result = bulkFirmwareUpdateSchema.safeParse({
        firmwareId: 'fw-1',
        deviceIds: [],
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('Model Schemas', () => {
  describe('cpeModelSchema', () => {
    it('accepts a valid CPE model', () => {
      const result = cpeModelSchema.safeParse({
        _id: '507f191e810c19729de860ea',
        serialNumber: 'GPON12345678',
        modelName: 'F670L',
        status: 'Online',
      });
      expect(result.success).toBe(true);
    });

    it('rejects missing required fields', () => {
      const result = cpeModelSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('auditLogModelSchema', () => {
    it('accepts valid audit log', () => {
      const result = auditLogModelSchema.safeParse({
        _id: '507f191e810c19729de860ec',
        action: 'Reboot Device',
        user: 'admin',
        timestamp: '2026-06-17T10:00:00.000Z',
      });
      expect(result.success).toBe(true);
    });
  });
});

describe('Shared Schemas', () => {
  describe('paginationSchema', () => {
    it('applies defaults for page and limit', () => {
      const result = paginationSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
      }
    });

    it('rejects limit > 100', () => {
      const result = paginationSchema.safeParse({ limit: 200 });
      expect(result.success).toBe(false);
    });

    it('coerces string numbers', () => {
      const result = paginationSchema.safeParse({ page: '2', limit: '10' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.limit).toBe(10);
      }
    });
  });

  describe('deviceId', () => {
    it('accepts 24-char hex string', () => {
      const result = deviceId.safeParse('507f191e810c19729de860ea');
      expect(result.success).toBe(true);
    });

    it('rejects string with wrong length', () => {
      const result = deviceId.safeParse('abc123');
      expect(result.success).toBe(false);
    });
  });

  describe('tr069Path', () => {
    it('accepts Device.WiFi path', () => {
      const result = tr069Path.safeParse('Device.WiFi.SSID.1.SSID');
      expect(result.success).toBe(true);
    });

    it('accepts InternetGatewayDevice path', () => {
      const result = tr069Path.safeParse('InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID');
      expect(result.success).toBe(true);
    });

    it('rejects invalid path prefix', () => {
      const result = tr069Path.safeParse('Services.VoiceService.1');
      expect(result.success).toBe(false);
    });
  });
});
