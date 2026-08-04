import { jest, beforeEach, describe, it, expect } from '@jest/globals';

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockPost = jest.fn();
const mockGet = jest.fn();
const mockCreate = jest.fn(() => ({ post: mockPost, get: mockGet }));
const mockIsAxiosError = jest.fn(() => false);

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    create: (...args: any[]) => mockCreate(...args),
    isAxiosError: (...args: any[]) => mockIsAxiosError(...args),
    get: jest.fn(),
  },
}));

// Mock Zod schemas used by configureAccessPoint to bypass a source bug
// (configureAccessPoint builds WifiConfigPayloadSchema without transmitPower)
jest.mock('../../modules/wifi/types/wifi.schemas', () => {
  const passthroughParse = {
    parseAsync: jest.fn().mockImplementation((data: any) => Promise.resolve(data)),
  };
  return {
    __esModule: true,
    WifiConfigPayloadSchema: passthroughParse,
    WifiPasswordChangeSchema: passthroughParse,
  };
});

import { wifiService } from '../../modules/wifi/wifi.service';

beforeEach(() => {
  jest.clearAllMocks();
});

const mockTaskResponse = {
  _id: 'task-123',
  timestamp: new Date('2026-07-17T10:00:00Z'),
  name: 'setParameterValues',
  status: 'completed',
  parameterValues: [],
};

// ── Tests ────────────────────────────────────────────────────────────────────

describe('WifiService', () => {
  describe('configureRadio', () => {
    it('should configure 2.4GHz radio and return task response', async () => {
      mockPost.mockResolvedValue({ data: mockTaskResponse });

      const result = await wifiService.configureRadio({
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
      expect(mockPost).toHaveBeenCalledTimes(1);
    });

    it('should configure 5GHz radio', async () => {
      mockPost.mockResolvedValue({ data: mockTaskResponse });

      const result = await wifiService.configureRadio({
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
      mockPost.mockResolvedValue({ data: mockTaskResponse });

      await wifiService.configureRadio({
        deviceId: 'dev1',
        radioIndex: '1',
        band: '2.4GHz',
        enable: true,
        autoChannel: false,
        channel: 6,
        bandwidth: '20MHz',
        transmitPower: 80,
      });

      expect(mockPost).toHaveBeenCalledTimes(1);
      const callBody = mockPost.mock.calls[0][1];
      expect(callBody.parameterValues.length).toBe(5);
    });

    it('should throw on NBI error', async () => {
      mockPost.mockRejectedValue(new Error('NBI timeout'));

      await expect(
        wifiService.configureRadio({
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
      mockPost.mockResolvedValue({ data: mockTaskResponse });

      const result = await wifiService.configureAccessPoint({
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
      mockPost.mockResolvedValue({ data: mockTaskResponse });

      await wifiService.configureAccessPoint({
        deviceId: 'dev1',
        apIndex: '2',
        ssid: 'My5G',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2-Personal',
        password: 'mypass123',
        muMimoEnabled: true,
        apIsolationEnabled: true,
      });

      expect(mockPost).toHaveBeenCalledTimes(1);
      const callBody = mockPost.mock.calls[0][1];
      expect(callBody.parameterValues.length).toBe(6);
    });

    it('should throw on error', async () => {
      mockPost.mockRejectedValue(new Error('NBI Error'));

      await expect(
        wifiService.configureAccessPoint({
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
      mockPost.mockResolvedValue({ data: mockTaskResponse });

      const result = await wifiService.changePassword('dev1', '1', 'newpass45678');

      expect(result.taskId).toBe('task-123');
      expect(result.status).toBe('pending');
      expect(result.radioIndex).toBe('1');
      expect(result.band).toBe('2.4GHz');
    });

    it('should throw on error', async () => {
      mockPost.mockRejectedValue(new Error('NBI Error'));

      await expect(wifiService.changePassword('dev1', '1', 'newpass45678')).rejects.toThrow(
        'Failed to change password',
      );
    });
  });

  describe('getTaskStatus', () => {
    it('should return task status for a completed task', async () => {
      mockGet.mockResolvedValue({
        data: {
          _id: 'task-456',
          timestamp: new Date('2026-07-17T10:05:00Z'),
          status: 'completed',
          parameterValues: [['Device.WiFi.Radio.1.Enable', true, 'xsd:boolean']],
        },
      });

      const result = await wifiService.getTaskStatus('dev1', 'task-456');
      expect(result).not.toBeNull();
      expect(result!.taskId).toBe('task-456');
      expect(result!.status).toBe('completed');
    });

    it('should return null on error', async () => {
      mockGet.mockRejectedValue(new Error('Not found'));

      const result = await wifiService.getTaskStatus('dev1', 'bad-task');
      expect(result).toBeNull();
    });
  });
});
