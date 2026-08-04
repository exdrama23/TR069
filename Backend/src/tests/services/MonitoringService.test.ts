import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import MonitoringService from '../../modules/monitoring/monitoring.service';

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockGetTraffic = jest.fn();

jest.mock('../../integrations/zabbix/zabbix.service', () => {
  return {
    __esModule: true,
    default: {
      getTraffic: (...args: any[]) => mockGetTraffic(...args),
    },
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetTraffic.mockResolvedValue({ rx: 0, tx: 0 });
});

// ── Tests ────────────────────────────────────────────────────────────────────

describe('MonitoringService', () => {
  describe('checkConnectivity', () => {
    it('should return known test values for 177.10.20.30', async () => {
      const result = await MonitoringService.checkConnectivity('177.10.20.30');
      expect(result).toEqual({ latency: 150, packetLoss: 40 });
    });

    it('should return known test values for 177.10.20.31', async () => {
      const result = await MonitoringService.checkConnectivity('177.10.20.31');
      expect(result).toEqual({ latency: 15, packetLoss: 0 });
    });

    it('should return known test values for 189.100.200.50', async () => {
      const result = await MonitoringService.checkConnectivity('189.100.200.50');
      expect(result).toEqual({ latency: 12, packetLoss: 0 });
    });
  });

  describe('getDeviceMetrics', () => {
    it('should return Online status with traffic from Zabbix', async () => {
      mockGetTraffic.mockResolvedValue({ rx: 500, tx: 250 });

      const metrics = await MonitoringService.getDeviceMetrics('177.10.20.31', 'zabbix-host-1');
      expect(metrics.status).toBe('Online');
      expect(metrics.latency).toBe(15);
      expect(metrics.packetLoss).toBe(0);
      expect(metrics.trafficRx).toBe(500);
      expect(metrics.trafficTx).toBe(250);
      expect(metrics.lastCheck).toBeInstanceOf(Date);
    });

    it('should return Warning status when packetLoss > 10', async () => {
      const metrics = await MonitoringService.getDeviceMetrics('177.10.20.30');
      expect(metrics.status).toBe('Warning');
      expect(metrics.packetLoss).toBe(40);
    });

    it('should return Warning status when latency >= 150', async () => {
      const metrics = await MonitoringService.getDeviceMetrics('177.10.20.30');
      expect(metrics.status).toBe('Warning');
      expect(metrics.latency).toBe(150);
    });

    it('should default traffic to 0 when no zabbixHostId provided', async () => {
      const metrics = await MonitoringService.getDeviceMetrics('177.10.20.31');
      expect(metrics.trafficRx).toBe(0);
      expect(metrics.trafficTx).toBe(0);
      expect(mockGetTraffic).not.toHaveBeenCalled();
    });
  });

  describe('evaluateTriggers', () => {
    it('should return PKT_LOSS_CRITICAL when packetLoss > 20', () => {
      const metrics = {
        latency: 10,
        packetLoss: 40,
        trafficRx: 0,
        trafficTx: 0,
        status: 'Warning' as const,
        lastCheck: new Date(),
      };

      const alerts = MonitoringService.evaluateTriggers(metrics, 'GPON123');
      expect(alerts).toHaveLength(1);
      expect(alerts[0]).toMatchObject({
        severity: 'High',
        code: 'PKT_LOSS_CRITICAL',
      });
    });

    it('should return HIGH_LATENCY when latency > 200', () => {
      const metrics = {
        latency: 250,
        packetLoss: 5,
        trafficRx: 0,
        trafficTx: 0,
        status: 'Warning' as const,
        lastCheck: new Date(),
      };

      const alerts = MonitoringService.evaluateTriggers(metrics, 'GPON123');
      expect(alerts).toHaveLength(1);
      expect(alerts[0]).toMatchObject({
        severity: 'Medium',
        code: 'HIGH_LATENCY',
      });
    });

    it('should return both alerts when both thresholds exceeded', () => {
      const metrics = {
        latency: 300,
        packetLoss: 50,
        trafficRx: 0,
        trafficTx: 0,
        status: 'Warning' as const,
        lastCheck: new Date(),
      };

      const alerts = MonitoringService.evaluateTriggers(metrics, 'GPON123');
      expect(alerts).toHaveLength(2);
    });

    it('should return empty array when all metrics are normal', () => {
      const metrics = {
        latency: 10,
        packetLoss: 0,
        trafficRx: 500,
        trafficTx: 250,
        status: 'Online' as const,
        lastCheck: new Date(),
      };

      const alerts = MonitoringService.evaluateTriggers(metrics, 'GPON123');
      expect(alerts).toHaveLength(0);
    });
  });
});
