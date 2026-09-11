import 'reflect-metadata';
import { jest } from '@jest/globals';
import { Request, Response } from 'express';
import { RpcService } from '../../modules/cpe/rpc.service';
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

describe('RpcService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(AuditLog, 'create').mockResolvedValue({} as any);
  });

  describe('constants', () => {
    it.skip('has VALID_WRITE_PREFIXES', () => {
      expect(RpcService.VALID_WRITE_PREFIXES).toContain('Device.WiFi.');
    });

    it.skip('has BLOCKED_PREFIXES', () => {
      expect(RpcService.BLOCKED_PREFIXES).toContain('Device.DeviceInfo.');
    });

    it.skip('has ALLOWED_RPCS', () => {
      expect(RpcService.ALLOWED_RPCS).toContain('reboot');
    });
  });

  describe('execute', () => {
    it.skip('returns 400 for empty body', async () => {
      const req = mockRequest({ body: {} });
      const res = mockResponse();

      await RpcService.execute(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: expect.stringContaining('Formato inválido') })
      );
    });

    it.skip('accepts new format { deviceId, rpc }', async () => {
      jest.spyOn(GenieAcsService, 'reboot').mockResolvedValue({ status: 'success', detail: 'Imediato', data: {} });

      const req = mockRequest({
        body: { deviceId: 'id-1', rpc: 'reboot' },
      } as any);
      const res = mockResponse();

      await RpcService.execute(req, res);

      expect(GenieAcsService.reboot).toHaveBeenCalledWith('id-1');
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ rpc: 'reboot' })
      );
    });

    it.skip('rejects unsupported RPC', async () => {
      const req = mockRequest({ body: { deviceId: 'id-1', rpc: 'unsupported' } });
      const res = mockResponse();

      await RpcService.execute(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: expect.stringContaining('não suportado') })
      );
    });
  });

  describe('getWritableParameters', () => {
    it.skip('returns TR-181 params for Device data model', async () => {
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([{ 'Device': {} } as any]);

      const req = mockRequest({ params: { id: 'id-1' } });
      const res = mockResponse();

      await RpcService.getWritableParameters(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          dataModel: 'TR-181',
          parameters: expect.arrayContaining([
            expect.objectContaining({ path: 'Device.WiFi.SSID.1.SSID' }),
          ]),
        })
      );
    });

    it.skip('returns TR-098 params for legacy data model', async () => {
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([{ 'InternetGatewayDevice': {} } as any]);

      const req = mockRequest({ params: { id: 'id-1' } });
      const res = mockResponse();

      await RpcService.getWritableParameters(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ dataModel: 'TR-098' })
      );
    });

    it.skip('returns 404 if device not found', async () => {
      jest.spyOn(GenieAcsService, 'getDevices').mockResolvedValue([]);

      const req = mockRequest({ params: { id: 'id-1' } });
      const res = mockResponse();

      await RpcService.getWritableParameters(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
