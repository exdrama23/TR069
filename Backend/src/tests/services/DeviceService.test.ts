import { jest } from '@jest/globals';
import { Request, Response } from 'express';
import { DeviceService } from '../../modules/cpe/cpe.service';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import MonitoringService from '../../modules/monitoring/monitoring.service';
import Cpe from '../../shared/models/Cpe';
import AuditLog from '../../shared/models/AuditLog';
import { metricsPool as pool } from '../../core/config/pg';

function mockRequest(overrides?: Partial<Request>): Request {
  return { params: {}, query: {}, body: {}, ...overrides } as Request;
}

function mockResponse(): Response {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('DeviceService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([]);
    jest.spyOn(GenieAcsService, 'getOpticalSignal').mockResolvedValue(null);
    jest.spyOn(MonitoringService, 'getDeviceMetrics').mockResolvedValue({
      latency: 15, packetLoss: 0, trafficRx: 0, trafficTx: 0,
      status: 'Online', lastCheck: new Date(),
    });
    jest.spyOn(pool, 'query' as any).mockResolvedValue({ rows: [{ rx_signal_dbm: 0, cpu_usage_pct: 0, mem_usage_pct: 0 }] } as any);
    jest.spyOn(AuditLog, 'create').mockResolvedValue({} as any);
  });

  describe('getById', () => {
    it('returns 400 if id is missing', async () => {
      const req = mockRequest({ params: {} });
      const res = mockResponse();

      await DeviceService.getById(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: 'Device ID is required' });
    });

    it('returns 404 if device not found', async () => {
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([]);
      const req = mockRequest({ params: { id: '507f191e810c19729de860ea' } });
      const res = mockResponse();

      await DeviceService.getById(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ error: 'Device not found' });
    });

    it('returns device data with metrics', async () => {
      const mockDevice = {
        _id: '507f191e810c19729de860ea',
        DeviceID: { SerialNumber: 'GPON123', ProductClass: 'F670L' },
        'InternetGatewayDevice.DeviceInfo.SoftwareVersion': { _value: 'V3.2.1' },
        'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 86400 },
        'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.30' },
        'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.Username': { _value: 'user@pppoe' },
        'InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.MACAddress': { _value: 'AA:BB:CC:DD:EE:FF' },
        'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID': { _value: 'WiFi-2G' },
        'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel': { _value: 6 },
        'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable': { _value: true },
        'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID': { _value: 'WiFi-5G' },
        'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel': { _value: 36 },
        'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable': { _value: true },
        lastInform: '2026-06-17T10:00:00.000Z',
      };

      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);
      jest.spyOn(MonitoringService, 'getDeviceMetrics').mockResolvedValue({
        latency: 15, packetLoss: 0, trafficRx: 1000, trafficTx: 500,
        status: 'Online', lastCheck: new Date(),
      });

      const req = mockRequest({ params: { id: '507f191e810c19729de860ea' } });
      const res = mockResponse();

      await DeviceService.getById(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '507f191e810c19729de860ea',
          serialNumber: 'GPON123',
          modelName: 'F670L',
          status: 'Online',
          latency: 15,
        })
      );
    });
  });

  describe('getHealth', () => {
    it('returns health data for a device', async () => {
      const mockDevice = {
        _id: 'id-1',
        DeviceID: { SerialNumber: 'GPON123' },
        'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress': { _value: '177.10.20.30' },
        'InternetGatewayDevice.DeviceInfo.UpTime': { _value: 86400 },
        lastInform: '2026-06-17T10:00:00.000Z',
      };
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);

      const req = mockRequest({ params: { id: 'id-1' } });
      const res = mockResponse();

      await DeviceService.getHealth(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'Online', uptime: 86400, latency: 15 })
      );
    });
  });

  describe('create', () => {
    it('returns 400 if serialNumber missing', async () => {
      const req = mockRequest({ body: { modelName: 'F670L' } });
      const res = mockResponse();

      await DeviceService.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: 'serialNumber e modelName são obrigatórios' });
    });
  });

  describe('list', () => {
    it('returns combined pending and GenieACS devices', async () => {
      jest.spyOn(Cpe, 'find').mockResolvedValue([]);
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([]);

      const req = mockRequest({ query: {} });
      const res = mockResponse();

      await DeviceService.list(req, res);

      expect(res.json).toHaveBeenCalledWith([]);
    });
  });
});
