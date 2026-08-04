import { createCredentialSchema, updateCredentialSchema, credentialTypeSchema } from '../modules/credential/dto/credential.schema';
import { createFileSchema, fileTypeSchema } from '../modules/file/dto/file.schema';
import { createUserSchema, updateUserSchema } from '../modules/user/dto/user.schema';
import { createTemplateSchema, updateTemplateSchema, applyTemplateSchema } from '../modules/template/dto/template.schema';
import { createBulkActionSchema } from '../modules/bulk-action/dto/bulk-action.schema';
import { messageTemplateSchema, updateMessageTemplateSchema } from '../modules/message-template/dto/message-template.schema';
import { createProfileSchema } from '../modules/profile/dto/profile.schema';
import { createDefinitionSchema, updateDefinitionSchema, createInstanceSchema, validateScriptSchema, languageSchema } from '../modules/service/dto/service.schema';
import { createSettingsSchema, updateSettingsSchema } from '../modules/settings/dto/settings.schema';
import { presetSchema } from '../modules/provisioning/dto/provisioning.schema';
import { ixcWebhookSchema } from '../modules/webhook/dto/webhook.schema';
import { rebootCpeSchema, syncCpeSchema, getConnectedDevicesSchema, getPortsSchema, getHealthSchema, getLogsSchema } from '../modules/cpe/dto/cpe.schema';

describe('Additional CPE Schemas', () => {
  describe('rebootCpeSchema', () => {
    it('accepts valid device id', () => {
      const result = rebootCpeSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
    it('rejects invalid id', () => {
      const result = rebootCpeSchema.safeParse({ id: 'invalid' });
      expect(result.success).toBe(false);
    });
  });

  describe('syncCpeSchema', () => {
    it('accepts valid device id', () => {
      const result = syncCpeSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
  });

  describe('getConnectedDevicesSchema', () => {
    it('accepts valid device id', () => {
      const result = getConnectedDevicesSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
  });

  describe('getPortsSchema', () => {
    it('accepts valid device id', () => {
      const result = getPortsSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
  });

  describe('getHealthSchema', () => {
    it('accepts valid device id', () => {
      const result = getHealthSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
  });

  describe('getLogsSchema', () => {
    it('accepts valid device id', () => {
      const result = getLogsSchema.safeParse({ id: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
  });
});

describe('Credential Schemas', () => {
  describe('credentialTypeSchema', () => {
    it('accepts valid types', () => {
      expect(credentialTypeSchema.safeParse('IXC').success).toBe(true);
      expect(credentialTypeSchema.safeParse('ZABBIX').success).toBe(true);
      expect(credentialTypeSchema.safeParse('GENIEACS').success).toBe(true);
      expect(credentialTypeSchema.safeParse('SNMP').success).toBe(true);
      expect(credentialTypeSchema.safeParse('OTHER').success).toBe(true);
    });
    it('rejects invalid type', () => {
      expect(credentialTypeSchema.safeParse('INVALID').success).toBe(false);
    });
  });

  describe('createCredentialSchema', () => {
    it('accepts minimal credential', () => {
      const result = createCredentialSchema.safeParse({ name: 'My API', type: 'IXC' });
      expect(result.success).toBe(true);
    });
    it('accepts full credential with url', () => {
      const result = createCredentialSchema.safeParse({ name: 'My API', type: 'IXC', url: 'https://api.example.com' });
      expect(result.success).toBe(true);
    });
    it('rejects empty name', () => {
      const result = createCredentialSchema.safeParse({ name: '', type: 'IXC' });
      expect(result.success).toBe(false);
    });
    it('rejects invalid url', () => {
      const result = createCredentialSchema.safeParse({ name: 'My API', type: 'IXC', url: 'not-a-url' });
      expect(result.success).toBe(false);
    });
  });

  describe('updateCredentialSchema', () => {
    it('accepts partial update', () => {
      const result = updateCredentialSchema.safeParse({ name: 'Updated Name' });
      expect(result.success).toBe(true);
    });
    it('accepts empty object', () => {
      const result = updateCredentialSchema.safeParse({});
      expect(result.success).toBe(true);
    });
  });
});

describe('File Schemas', () => {
  describe('fileTypeSchema', () => {
    it('accepts valid types', () => {
      expect(fileTypeSchema.safeParse('FIRMWARE').success).toBe(true);
      expect(fileTypeSchema.safeParse('CONFIG').success).toBe(true);
      expect(fileTypeSchema.safeParse('LOG').success).toBe(true);
      expect(fileTypeSchema.safeParse('OTHER').success).toBe(true);
    });
    it('rejects invalid type', () => {
      expect(fileTypeSchema.safeParse('INVALID').success).toBe(false);
    });
  });

  describe('createFileSchema', () => {
    it('accepts valid file data', () => {
      const result = createFileSchema.safeParse({ name: 'firmware.bin', type: 'FIRMWARE', size: 1024, url: 'http://storage/fw.bin' });
      expect(result.success).toBe(true);
    });
    it('rejects negative size', () => {
      const result = createFileSchema.safeParse({ name: 'firmware.bin', type: 'FIRMWARE', size: -1, url: 'http://storage/fw.bin' });
      expect(result.success).toBe(false);
    });
    it('rejects empty name', () => {
      const result = createFileSchema.safeParse({ name: '', type: 'FIRMWARE', size: 1024, url: 'http://storage/fw.bin' });
      expect(result.success).toBe(false);
    });
  });
});

describe('User Schemas', () => {
  describe('createUserSchema', () => {
    it('accepts valid user data', () => {
      const result = createUserSchema.safeParse({ name: 'Admin', email: 'admin@example.com', password: '123456', accessLevelId: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
    it('rejects invalid email', () => {
      const result = createUserSchema.safeParse({ name: 'Admin', email: 'invalid', password: '123456', accessLevelId: '507f191e810c19729de860ea' });
      expect(result.success).toBe(false);
    });
    it('rejects short password', () => {
      const result = createUserSchema.safeParse({ name: 'Admin', email: 'admin@example.com', password: '123', accessLevelId: '507f191e810c19729de860ea' });
      expect(result.success).toBe(false);
    });
    it('rejects invalid accessLevelId length', () => {
      const result = createUserSchema.safeParse({ name: 'Admin', email: 'admin@example.com', password: '123456', accessLevelId: 'short' });
      expect(result.success).toBe(false);
    });
  });

  describe('updateUserSchema', () => {
    it('accepts partial update', () => {
      const result = updateUserSchema.safeParse({ name: 'Updated' });
      expect(result.success).toBe(true);
    });
    it('rejects invalid email in update', () => {
      const result = updateUserSchema.safeParse({ email: 'invalid' });
      expect(result.success).toBe(false);
    });
  });
});

describe('Template Schemas', () => {
  describe('createTemplateSchema', () => {
    it('accepts valid template', () => {
      const result = createTemplateSchema.safeParse({ name: 'GPON Config', requiredVariables: ['vlan'], parameters: { 'Device.IP.1.IP': '192.168.1.1' } });
      expect(result.success).toBe(true);
    });
    it('rejects short name', () => {
      const result = createTemplateSchema.safeParse({ name: 'AB', requiredVariables: [] });
      expect(result.success).toBe(false);
    });
    it('rejects missing requiredVariables', () => {
      const result = createTemplateSchema.safeParse({ name: 'GPON Config' });
      expect(result.success).toBe(false);
    });
  });

  describe('applyTemplateSchema', () => {
    it('accepts valid application', () => {
      const result = applyTemplateSchema.safeParse({ templateId: '507f191e810c19729de860ea', deviceIds: ['dev-1'], variables: { vlan: '100' } });
      expect(result.success).toBe(true);
    });
    it('rejects empty deviceIds', () => {
      const result = applyTemplateSchema.safeParse({ templateId: '507f191e810c19729de860ea', deviceIds: [], variables: {} });
      expect(result.success).toBe(false);
    });
    it('rejects invalid templateId length', () => {
      const result = applyTemplateSchema.safeParse({ templateId: 'short', deviceIds: ['dev-1'], variables: {} });
      expect(result.success).toBe(false);
    });
  });

  describe('updateTemplateSchema', () => {
    it('accepts partial update', () => {
      const result = updateTemplateSchema.safeParse({ name: 'Updated Config' });
      expect(result.success).toBe(true);
    });
  });
});

describe('Bulk Action Schemas', () => {
  describe('createBulkActionSchema', () => {
    it('accepts valid bulk action', () => {
      const result = createBulkActionSchema.safeParse({ name: 'Update firmware', type: 'firmware', devicesCount: 10, start: '2026-07-01T00:00:00Z', end: '2026-07-02T00:00:00Z', payload: '{}' });
      expect(result.success).toBe(true);
    });
    it('applies defaults for deviceIds', () => {
      const result = createBulkActionSchema.safeParse({ name: 'Update', type: 'firmware', devicesCount: 0, start: '2026-07-01T00:00:00Z', end: '2026-07-02T00:00:00Z', payload: '{}' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.deviceIds).toEqual([]);
      }
    });
    it('rejects empty name', () => {
      const result = createBulkActionSchema.safeParse({ name: '', type: 'firmware', devicesCount: 1, start: '2026-07-01T00:00:00Z', end: '2026-07-02T00:00:00Z', payload: '{}' });
      expect(result.success).toBe(false);
    });
  });
});

describe('Message Template Schemas', () => {
  describe('messageTemplateSchema', () => {
    it('accepts valid template', () => {
      const result = messageTemplateSchema.safeParse({ name: 'PPPoE Config', type: 'SetParameterValues', protocol: 'CWMP', payload: 'set("Device.IP.1.IP", "10.0.0.1")' });
      expect(result.success).toBe(true);
    });
    it('rejects invalid protocol', () => {
      const result = messageTemplateSchema.safeParse({ name: 'Test', type: 'Set', protocol: 'INVALID', payload: '{}' });
      expect(result.success).toBe(false);
    });
    it('rejects empty payload', () => {
      const result = messageTemplateSchema.safeParse({ name: 'Test', type: 'Set', protocol: 'CWMP', payload: '' });
      expect(result.success).toBe(false);
    });
    it('accepts optional language', () => {
      const result = messageTemplateSchema.safeParse({ name: 'Test', type: 'Set', protocol: 'CWMP', payload: '{}', language: 'javascript' });
      expect(result.success).toBe(true);
    });
  });

  describe('updateMessageTemplateSchema', () => {
    it('accepts partial update', () => {
      const result = updateMessageTemplateSchema.safeParse({ name: 'Updated' });
      expect(result.success).toBe(true);
    });
  });
});

describe('Profile Schemas', () => {
  describe('createProfileSchema', () => {
    it('accepts valid profile', () => {
      const result = createProfileSchema.safeParse({ name: 'GPON Default' });
      expect(result.success).toBe(true);
    });
    it('accepts profile with parameters', () => {
      const result = createProfileSchema.safeParse({ name: 'GPON Default', parameters: [{ path: 'Device.WiFi.SSID.1.SSID', value: 'MyNetwork' }] });
      expect(result.success).toBe(true);
    });
    it('rejects empty name', () => {
      const result = createProfileSchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
    });
    it('rejects parameter without path', () => {
      const result = createProfileSchema.safeParse({ name: 'GPON', parameters: [{ value: 'test' }] });
      expect(result.success).toBe(false);
    });
  });
});

describe('Service Schemas', () => {
  describe('languageSchema', () => {
    it('accepts supported languages', () => {
      expect(languageSchema.safeParse('javascript').success).toBe(true);
      expect(languageSchema.safeParse('python').success).toBe(true);
      expect(languageSchema.safeParse('go').success).toBe(true);
    });
  });

  describe('createDefinitionSchema', () => {
    it('accepts valid definition', () => {
      const result = createDefinitionSchema.safeParse({ name: 'PPPoE Config' });
      expect(result.success).toBe(true);
    });
    it('rejects short name', () => {
      const result = createDefinitionSchema.safeParse({ name: 'A' });
      expect(result.success).toBe(false);
    });
    it('accepts with variables', () => {
      const result = createDefinitionSchema.safeParse({ name: 'PPPoE Config', variables: [{ key: 'vlan', label: 'VLAN ID', type: 'string', required: true }] });
      expect(result.success).toBe(true);
    });
    it('rejects invalid variable type', () => {
      const result = createDefinitionSchema.safeParse({ name: 'Test', variables: [{ key: 'vlan', type: 'invalid' }] });
      expect(result.success).toBe(false);
    });
  });

  describe('createInstanceSchema', () => {
    it('accepts valid instance', () => {
      const result = createInstanceSchema.safeParse({ definitionId: '507f191e810c19729de860ea', deviceId: 'dev-1' });
      expect(result.success).toBe(true);
    });
    it('rejects invalid definitionId', () => {
      const result = createInstanceSchema.safeParse({ definitionId: 'invalid', deviceId: 'dev-1' });
      expect(result.success).toBe(false);
    });
  });

  describe('validateScriptSchema', () => {
    it('accepts valid script', () => {
      const result = validateScriptSchema.safeParse({ script: 'set("Device.IP.1.IP", "10.0.0.1")', language: 'javascript' });
      expect(result.success).toBe(true);
    });
    it('rejects empty script', () => {
      const result = validateScriptSchema.safeParse({ script: '', language: 'javascript' });
      expect(result.success).toBe(false);
    });
  });
});

describe('Settings Schemas', () => {
  describe('createSettingsSchema', () => {
    it('accepts empty settings', () => {
      const result = createSettingsSchema.safeParse({});
      expect(result.success).toBe(true);
    });
    it('accepts full settings', () => {
      const result = createSettingsSchema.safeParse({ systemName: 'TR069 ACS', supportEmail: 'support@example.com', theme: 'dark', refreshInterval: 30 });
      expect(result.success).toBe(true);
    });
    it('rejects invalid email', () => {
      const result = createSettingsSchema.safeParse({ supportEmail: 'invalid' });
      expect(result.success).toBe(false);
    });
    it('rejects refreshInterval below 5', () => {
      const result = createSettingsSchema.safeParse({ refreshInterval: 1 });
      expect(result.success).toBe(false);
    });
    it('rejects invalid theme', () => {
      const result = createSettingsSchema.safeParse({ theme: 'blue' });
      expect(result.success).toBe(false);
    });
  });

  describe('updateSettingsSchema', () => {
    it('accepts partial update', () => {
      const result = updateSettingsSchema.safeParse({ systemName: 'Updated' });
      expect(result.success).toBe(true);
    });
  });
});

describe('Provisioning Schemas', () => {
  describe('presetSchema', () => {
    it('accepts valid preset', () => {
      const result = presetSchema.safeParse({ name: 'GPON Auto Config', conditions: { vendor: 'FiberHome' }, configTemplateId: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
    });
    it('rejects short name', () => {
      const result = presetSchema.safeParse({ name: 'AB', conditions: {}, configTemplateId: '507f191e810c19729de860ea' });
      expect(result.success).toBe(false);
    });
    it('rejects invalid configTemplateId', () => {
      const result = presetSchema.safeParse({ name: 'GPON Config', conditions: {}, configTemplateId: 'short' });
      expect(result.success).toBe(false);
    });
    it('applies defaults', () => {
      const result = presetSchema.safeParse({ name: 'GPON Config', conditions: {}, configTemplateId: '507f191e810c19729de860ea' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBe(0);
        expect(result.data.enabled).toBe(true);
      }
    });
  });
});

describe('Webhook Schemas', () => {
  describe('ixcWebhookSchema', () => {
    it('accepts valid webhook payload', () => {
      const result = ixcWebhookSchema.safeParse({ evento: 'contrato_alterado', tipo: 'alteracao', id_contrato: '123', serial: 'GPON12345' });
      expect(result.success).toBe(true);
    });
    it('accepts numeric id_contrato', () => {
      const result = ixcWebhookSchema.safeParse({ id_contrato: 123 });
      expect(result.success).toBe(true);
    });
    it('accepts empty payload (passthrough)', () => {
      const result = ixcWebhookSchema.safeParse({});
      expect(result.success).toBe(true);
    });
    it('allows unknown fields via passthrough', () => {
      const result = ixcWebhookSchema.safeParse({ evento: 'test', extraField: 'value' });
      expect(result.success).toBe(true);
    });
  });
});
