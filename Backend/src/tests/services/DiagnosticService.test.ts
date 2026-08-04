import { jest } from '@jest/globals';
import { Request, Response } from 'express';
import { DiagnosticService } from '../../modules/cpe/diagnostic.service';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import AuditLog from '../../modules/audit/audit.model';

function mockRequest(overrides?: Partial<Request>): Request {
  return { params: {}, query: {}, body: {}, ...overrides } as Request;
}

function mockResponse(): Response {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('DiagnosticService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(AuditLog, 'create').mockResolvedValue({} as any);
  });

  describe('runPing', () => {
    it('starts ping diagnostic on TR-098 device', async () => {
      const mockDevice = {
        _id: 'id-123',
        'DeviceID.SerialNumber': { _value: 'GPON123' },
        InternetGatewayDevice: {
          IPPingDiagnostics: { DiagnosticsState: { _value: 'None' } },
        },
      };
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);
      jest.spyOn(GenieAcsService, 'setMultipleParameters').mockResolvedValue({ status: 'success', detail: 'Imediato', data: {} });

      const req = mockRequest({ params: { id: 'id-123' }, body: { host: '8.8.8.8' } });
      const res = mockResponse();

      await DiagnosticService.runPing(req, res);

      expect(GenieAcsService.setMultipleParameters).toHaveBeenCalledWith(
        'id-123',
        expect.arrayContaining([
          expect.arrayContaining(['InternetGatewayDevice.IPPingDiagnostics.Host', '8.8.8.8']),
        ])
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ state: 'Requested' })
      );
    });

    it('starts ping diagnostic on TR-181 device', async () => {
      const mockDevice = {
        _id: 'id-456',
        'DeviceID.SerialNumber': { _value: 'TR181SN' },
        Device: {
          IP: {
            Diagnostics: {
              IPPing: { DiagnosticsState: { _value: 'None' } },
            },
          },
        },
      };
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);
      jest.spyOn(GenieAcsService, 'setMultipleParameters').mockResolvedValue({ status: 'success', detail: 'Imediato', data: {} });

      const req = mockRequest({ params: { id: 'id-456' }, body: { host: 'google.com', count: 5 } });
      const res = mockResponse();

      await DiagnosticService.runPing(req, res);

      expect(GenieAcsService.setMultipleParameters).toHaveBeenCalledWith(
        'id-456',
        expect.arrayContaining([
          expect.arrayContaining(['Device.IP.Diagnostics.IPPing.Host', 'google.com']),
        ])
      );
    });

    it('returns 409 if ping already running', async () => {
      const mockDevice = {
        _id: 'id-123',
        InternetGatewayDevice: {
          IPPingDiagnostics: { DiagnosticsState: { _value: 'Running' } },
        },
      };
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);

      const req = mockRequest({ params: { id: 'id-123' }, body: { host: '8.8.8.8' } });
      const res = mockResponse();

      await DiagnosticService.runPing(req, res);

      expect(res.status).toHaveBeenCalledWith(409);
    });
  });

  describe('runTraceroute', () => {
    it('starts traceroute on TR-098 device', async () => {
      const mockDevice = {
        _id: 'id-123',
        InternetGatewayDevice: {
          TraceRouteDiagnostics: { DiagnosticsState: { _value: 'None' } },
        },
      };
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);
      jest.spyOn(GenieAcsService, 'setMultipleParameters').mockResolvedValue({ status: 'success', detail: 'Imediato', data: {} });

      const req = mockRequest({ params: { id: 'id-123' }, body: { host: '8.8.8.8' } });
      const res = mockResponse();

      await DiagnosticService.runTraceroute(req, res);

      expect(GenieAcsService.setMultipleParameters).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ state: 'Requested' })
      );
    });
  });

  describe('getResults', () => {
    it('returns ping diagnostic results', async () => {
      const mockDevice = {
        _id: 'id-123',
        InternetGatewayDevice: {
          IPPingDiagnostics: { DiagnosticsState: { _value: 'Complete' } },
        },
      };
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([mockDevice]);
      jest.spyOn(GenieAcsService, 'getDiagnosticResults').mockResolvedValue({
        InternetGatewayDevice: {
          IPPingDiagnostics: {
            DiagnosticsState: { _value: 'Complete' },
            SuccessCount: { _value: 4 },
          },
        },
      });

      const req = mockRequest({ params: { id: 'id-123', type: 'ping' } });
      const res = mockResponse();

      await DiagnosticService.getResults(req, res);

      expect(res.json).toHaveBeenCalled();
    });

    it('returns 400 for invalid type', async () => {
      const req = mockRequest({ params: { id: 'id-123', type: 'invalid' } });
      const res = mockResponse();

      await DiagnosticService.getResults(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });
  });
});
