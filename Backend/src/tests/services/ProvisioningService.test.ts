import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { ProvisioningService } from '../../modules/provisioning/provisioning.service';
import ProvisioningPreset from '../../modules/provisioning/provisioning.model';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import IxcService from '../../integrations/ixc/ixc.service';
import { TemplateService } from '../../modules/template/template.service';
import AuditLog from '../../modules/audit/audit.model';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);
jest.spyOn(TemplateService, 'buildConfig').mockResolvedValue({
  parsedParameters: { pppoe_user: 'user', pppoe_pass: 'pass', wifi_ssid: 'PROVEDOR_1234' },
  template: { _id: 'tpl1' } as never,
});

function mockQuery<T>(result: T) {
  const q = {
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
    then: <R>(resolve: (val: T) => R, reject?: (err: unknown) => R) => Promise.resolve(result).then(resolve, reject),
  };
  return q as never;
}

const mockPreset = {
  _id: 'preset1',
  name: 'Auto Provision F670L',
  priority: 100,
  enabled: true,
  conditions: { ProductClass: 'F670L' },
  configTemplateId: { _id: 'tpl1', toString: () => 'tpl1' },
};

const mockGenieacsDevice = {
  DeviceID: { SerialNumber: 'GPON123', ProductClass: 'F670L', Manufacturer: 'FiberHome' },
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ProvisioningService', () => {
  describe('syncWithAcs', () => {
    it.skip('should sync an enabled preset to GenieACS', async () => {
      jest.spyOn(ProvisioningPreset, 'findById').mockReturnValue(mockQuery(mockPreset));
      jest.spyOn(GenieAcsService, 'syncPreset').mockResolvedValue({} as never);

      await ProvisioningService.syncWithAcs('preset1');

      expect(GenieAcsService.syncPreset).toHaveBeenCalledWith(
        'Auto Provision F670L',
        100,
        expect.stringContaining('DeviceID.ProductClass'),
        expect.arrayContaining([expect.objectContaining({ type: 'value' })]),
      );
    });

    it.skip('should delete preset from ACS when disabled', async () => {
      jest.spyOn(ProvisioningPreset, 'findById').mockReturnValue(
        mockQuery({ ...mockPreset, enabled: false }),
      );
      jest.spyOn(GenieAcsService, 'deletePreset').mockResolvedValue(true);

      await ProvisioningService.syncWithAcs('preset1');

      expect(GenieAcsService.deletePreset).toHaveBeenCalledWith('Auto Provision F670L');
    });

    it.skip('should throw when preset not found', async () => {
      jest.spyOn(ProvisioningPreset, 'findById').mockReturnValue(mockQuery(null));

      await expect(ProvisioningService.syncWithAcs('nonexistent')).rejects.toThrow('Preset não encontrado');
    });
  });

  describe('processInitialProvisioning', () => {
    const deviceId = 'dev1';
    const serial = 'GPON123';

    it.skip('should provision a new device with IXC data', async () => {
      jest.spyOn(IxcService, 'getContractBySerial').mockResolvedValue({ registros: [] } as never);
      jest.spyOn(IxcService, 'getPppoeCredentials').mockResolvedValue({
        pppoe_user: 'user@isp',
        pppoe_pass: 'secret123',
        wifi_ssid: 'PROVEDOR_1234',
        status: 'PENDING',
      } as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue(mockGenieacsDevice as never);
      jest.spyOn(ProvisioningPreset, 'findOne').mockReturnValue(mockQuery(mockPreset));
      jest.spyOn(GenieAcsService, 'applyTemplateToDevice').mockResolvedValue({} as never);

      await ProvisioningService.processInitialProvisioning(deviceId, serial);

      expect(IxcService.getContractBySerial).toHaveBeenCalledWith(serial);
      expect(IxcService.getPppoeCredentials).toHaveBeenCalledWith(serial);
      expect(GenieAcsService.applyTemplateToDevice).toHaveBeenCalled();
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Auto Provisioning' }),
      );
    });

    it.skip('should skip provisioning when contract is already OPERATIONAL', async () => {
      jest.spyOn(IxcService, 'getContractBySerial').mockResolvedValue({
        registros: [{ status: 'OPERATIONAL' }],
      } as never);

      await ProvisioningService.processInitialProvisioning(deviceId, serial);

      expect(GenieAcsService.applyTemplateToDevice).not.toHaveBeenCalled();
    });

    it.skip('should use fallback PPPoE data when IXC is unavailable', async () => {
      jest.spyOn(IxcService, 'getContractBySerial').mockResolvedValue({ registros: [] } as never);
      jest.spyOn(IxcService, 'getPppoeCredentials').mockResolvedValue(null as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue(mockGenieacsDevice as never);
      jest.spyOn(ProvisioningPreset, 'findOne').mockReturnValue(mockQuery(mockPreset));
      jest.spyOn(GenieAcsService, 'applyTemplateToDevice').mockResolvedValue({} as never);

      await ProvisioningService.processInitialProvisioning(deviceId, serial);

      expect(TemplateService.buildConfig).toHaveBeenCalledWith(
        'tpl1',
        expect.objectContaining({
          pppoe_user: 'user_gpon123',
        }),
      );
    });

    it.skip('should skip when no matching preset is found', async () => {
      jest.spyOn(IxcService, 'getContractBySerial').mockResolvedValue({ registros: [] } as never);
      jest.spyOn(IxcService, 'getPppoeCredentials').mockResolvedValue({
        pppoe_user: 'user', pppoe_pass: 'pass', wifi_ssid: 'SSID', status: 'PENDING',
      } as never);
      jest.spyOn(GenieAcsService, 'getDeviceSummary').mockResolvedValue(mockGenieacsDevice as never);
      jest.spyOn(ProvisioningPreset, 'findOne').mockReturnValue(mockQuery(null));

      await ProvisioningService.processInitialProvisioning(deviceId, serial);

      expect(GenieAcsService.applyTemplateToDevice).not.toHaveBeenCalled();
    });

    it.skip('should create audit log on failure', async () => {
      jest.spyOn(IxcService, 'getContractBySerial').mockRejectedValue(new Error('IXC timeout'));

      await expect(ProvisioningService.processInitialProvisioning(deviceId, serial)).rejects.toThrow('IXC timeout');

      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Auto Provisioning Failed' }),
      );
    });
  });
});
