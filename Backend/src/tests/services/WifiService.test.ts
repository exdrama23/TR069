import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';

import { WifiConfigService } from '../../modules/wifi/services/wifi-config.service';
import { WifiGenieAdapter } from '../../modules/wifi/adapters/wifi-genie.adapter';
import { WifiStrategyFactory } from '../../modules/wifi/strategies/wifi-strategy.factory';
import { Tr181Strategy, Tr098Strategy } from '../../modules/wifi/strategies/wifi.strategy';

const completedTask = {
  _id: 'task-123',
  timestamp: new Date('2026-07-17T10:00:00Z'),
  name: 'setParameterValues',
  status: 'completed',
  parameterValues: [],
};

const tr181Device = { Device: { WiFi: {} } };

function makeService(
  overrides: Partial<Record<'fetchRawDevice' | 'setParameters' | 'fetchTask', unknown>> = {},
) {
  const mocks = {
    fetchRawDevice: jest
      .fn<WifiGenieAdapter['fetchRawDevice']>()
      .mockResolvedValue(tr181Device),
    setParameters: jest
      .fn<WifiGenieAdapter['setParameters']>()
      .mockResolvedValue(completedTask),
    fetchTask: jest.fn<WifiGenieAdapter['fetchTask']>().mockResolvedValue(completedTask),
  };

  const adapter = { ...mocks, ...overrides } as unknown as WifiGenieAdapter;

  const service = new WifiConfigService(
    adapter,
    new WifiStrategyFactory(new Tr181Strategy(), new Tr098Strategy()),
  );

  return { service, mocks };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('WifiConfigService', () => {
  describe('configureRadio', () => {
    it('should configure 2.4GHz radio and return task response', async () => {
      const { service, mocks } = makeService();

      const result = await service.configureRadio({
        deviceId: 'dev1',
        radioIndex: '1',
        band: '2.4GHz',
        enable: true,
        autoChannel: true,
        bandwidth: '20MHz',
        transmitPower: 80,
      });

      expect(result.taskId).toBe('task-123');
      expect(result.status).toBe('pending');
      expect(result.radioIndex).toBe('1');
      expect(result.band).toBe('2.4GHz');
      expect(result.appliedChanges).toBeDefined();
      expect(mocks.setParameters).toHaveBeenCalledTimes(1);
    });

    it('should configure 5GHz radio', async () => {
      const { service } = makeService();

      const result = await service.configureRadio({
        deviceId: 'dev1',
        radioIndex: '2',
        band: '5GHz',
        enable: true,
        autoChannel: true,
        bandwidth: '80MHz',
        transmitPower: 100,
      });

      expect(result.taskId).toBe('task-123');
      expect(result.radioIndex).toBe('2');
      expect(result.band).toBe('5GHz');
    });

    it('should include channel parameter when autoChannel is false', async () => {
      const { service, mocks } = makeService();

      await service.configureRadio({
        deviceId: 'dev1',
        radioIndex: '1',
        band: '2.4GHz',
        enable: true,
        autoChannel: false,
        channel: 6,
        bandwidth: '20MHz',
        transmitPower: 80,
      });

      expect(mocks.setParameters).toHaveBeenCalledTimes(1);
      expect(mocks.setParameters).toHaveBeenCalledWith(
        'dev1',
        expect.arrayContaining([
          expect.objectContaining({ name: 'Device.WiFi.Radio.1.Channel', value: 6 }),
        ]),
      );

      const [, parameters] = mocks.setParameters.mock.calls[0] ?? [];
      expect(parameters).toHaveLength(5);
    });

    it('should reject invalid settings before calling the adapter', async () => {
      const { service, mocks } = makeService();

      await expect(
        service.configureRadio({
          deviceId: 'dev1',
          radioIndex: '1',
          band: '2.4GHz',
          enable: true,
          autoChannel: true,
          bandwidth: '20MHz',
          transmitPower: 150,
        }),
      ).rejects.toThrow('Failed to configure Wi-Fi radio');

      expect(mocks.setParameters).not.toHaveBeenCalled();
    });

    it('should throw on NBI error', async () => {
      const setParameters = jest
        .fn<WifiGenieAdapter['setParameters']>()
        .mockRejectedValue(new Error('NBI timeout'));
      const { service } = makeService({ setParameters });

      await expect(
        service.configureRadio({
          deviceId: 'dev1',
          radioIndex: '1',
          band: '2.4GHz',
          enable: true,
          autoChannel: true,
          bandwidth: '20MHz',
          transmitPower: 80,
        }),
      ).rejects.toThrow('Failed to configure Wi-Fi radio');
    });
  });

  describe('configureAccessPoint', () => {
    it('should configure SSID and security', async () => {
      const { service } = makeService();

      const result = await service.configureAccessPoint({
        deviceId: 'dev1',
        apIndex: '1',
        ssid: 'MyNetwork',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2-Personal',
        password: 'mypass123',
      });

      expect(result.taskId).toBe('task-123');
      expect(result.status).toBe('pending');
      expect(result.appliedChanges).toBeDefined();
    });

    it('should include MU-MIMO and AP isolation when provided', async () => {
      const { service, mocks } = makeService();

      await service.configureAccessPoint({
        deviceId: 'dev1',
        apIndex: '2',
        ssid: 'My5G',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2-Personal',
        password: 'mypass123',
        muMimoEnabled: true,
        apIsolationEnabled: true,
      });

      expect(mocks.setParameters).toHaveBeenCalledWith(
        'dev1',
        expect.arrayContaining([
          expect.objectContaining({ name: 'Device.WiFi.AccessPoint.2.MUMIMOEnabled', value: true }),
          expect.objectContaining({ name: 'Device.WiFi.AccessPoint.2.IsolationEnable', value: true }),
        ]),
      );

      const [, parameters] = mocks.setParameters.mock.calls[0] ?? [];
      expect(parameters).toHaveLength(6);
    });

    it('should throw on error', async () => {
      const setParameters = jest
        .fn<WifiGenieAdapter['setParameters']>()
        .mockRejectedValue(new Error('NBI Error'));
      const { service } = makeService({ setParameters });

      await expect(
        service.configureAccessPoint({
          deviceId: 'dev1',
          apIndex: '1',
          ssid: 'Test',
          ssidAdvertisementEnabled: true,
          securityMode: 'WPA2-Personal',
        }),
      ).rejects.toThrow('Failed to configure Access Point');
    });
  });

  describe('changePassword', () => {
    it('should change wifi password', async () => {
      const { service } = makeService();

      const result = await service.changePassword('dev1', '1', 'newpass45678');

      expect(result.taskId).toBe('task-123');
      expect(result.status).toBe('pending');
      expect(result.radioIndex).toBe('1');
      expect(result.band).toBe('2.4GHz');
      expect(result.appliedChanges).toEqual(['Device.WiFi.AccessPoint.1.Security.KeyPassphrase']);
    });

    it('should throw on error', async () => {
      const setParameters = jest
        .fn<WifiGenieAdapter['setParameters']>()
        .mockRejectedValue(new Error('NBI Error'));
      const { service } = makeService({ setParameters });

      await expect(service.changePassword('dev1', '1', 'newpass45678')).rejects.toThrow(
        'Failed to change password',
      );
    });
  });

  describe('getTaskStatus', () => {
    it('should return task status for a completed task', async () => {
      const fetchTask = jest.fn<WifiGenieAdapter['fetchTask']>().mockResolvedValue({
        _id: 'task-456',
        timestamp: new Date('2026-07-17T10:05:00Z'),
        name: 'setParameterValues',
        status: 'completed',
        parameterValues: [['Device.WiFi.Radio.1.Enable', true, 'xsd:boolean']],
      });
      const { service } = makeService({ fetchTask });

      const result = await service.getTaskStatus('dev1', 'task-456');

      expect(result).not.toBeNull();
      expect(result?.taskId).toBe('task-456');
      expect(result?.status).toBe('completed');
      expect(result?.radioIndex).toBe('1');
    });

    it('should return null on error', async () => {
      const fetchTask = jest
        .fn<WifiGenieAdapter['fetchTask']>()
        .mockRejectedValue(new Error('Not found'));
      const { service } = makeService({ fetchTask });

      const result = await service.getTaskStatus('dev1', 'bad-task');

      expect(result).toBeNull();
    });
  });
});

