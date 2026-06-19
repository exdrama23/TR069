import { Request, Response } from 'express';
import { z } from 'zod';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import AuditLog from '../../shared/models/AuditLog';
import { qs } from '../../core/utils/query';

export class RpcService {
  static readonly VALID_WRITE_PREFIXES = [
    'Device.WiFi.',
    'InternetGatewayDevice.LANDevice.1.WLANConfiguration.',
    'Device.IP.Diagnostics.',
    'InternetGatewayDevice.IPPingDiagnostics.',
    'InternetGatewayDevice.TraceRouteDiagnostics.',
    'Device.Ethernet.',
    'InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.',
    'Device.Hosts.',
    'InternetGatewayDevice.LANDevice.1.Hosts.',
  ];

  static readonly BLOCKED_PREFIXES = [
    'Device.DeviceInfo.',
    'InternetGatewayDevice.DeviceInfo.',
    'Device.ManagementServer.',
    'InternetGatewayDevice.ManagementServer.',
    'Device.X_',
    'InternetGatewayDevice.X_',
    'Device.Users.',
    'InternetGatewayDevice.UserInterface.',
    'Device.Services.VoiceService.',
    'InternetGatewayDevice.Services.VoiceService.',
  ];

  static readonly ALLOWED_RPCS = [
    'setParameterValues',
    'getParameterValues',
    'refreshObject',
    'reboot',
    'addObject',
    'deleteObject',
    'download',
    'upload',
  ];

  static async execute(req: Request, res: Response) {
    const newFormatSchema = z.object({
      deviceId: z.string().min(1),
      rpc: z.string().min(1),
      params: z.any().optional(),
    });

    const oldFormatSchema = z.object({
      deviceId: z.string().min(1),
      parameter: z.string().min(1),
      value: z.any().optional(),
    });

    const newParsed = newFormatSchema.safeParse(req.body);
    const oldParsed = oldFormatSchema.safeParse(req.body);

    const userEmail = (req as any).user?.email || 'unknown';

    if (newParsed.success && newParsed.data.rpc) {
      return RpcService.handleNewRpcFormat(req, res, newParsed.data, userEmail);
    }

    if (oldParsed.success) {
      return RpcService.handleLegacySetParameter(req, res, oldParsed.data, userEmail);
    }

    return res.status(400).json({
      error: 'Formato inválido. Use { deviceId, rpc, params? } ou { deviceId, parameter, value? }',
      details: { newFormat: newParsed.error?.issues, oldFormat: oldParsed.error?.issues }
    });
  }

  static async getWritableParameters(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });

    const devices = await GenieAcsService.getDevices({ _id: id });
    if (!devices || devices.length === 0) {
      return res.status(404).json({ error: 'Device not found' });
    }
    const device = devices[0];
    const isTr181 = !!device['Device'];

    const commonPaths = [
      { path: 'Device.WiFi.SSID.1.SSID', type: 'string', description: 'SSID da rede 2.4GHz' },
      { path: 'Device.WiFi.SSID.2.SSID', type: 'string', description: 'SSID da rede 5GHz' },
      { path: 'Device.WiFi.AccessPoint.1.Security.KeyPassphrase', type: 'string', description: 'Senha Wi-Fi 2.4GHz' },
      { path: 'Device.WiFi.AccessPoint.2.Security.KeyPassphrase', type: 'string', description: 'Senha Wi-Fi 5GHz' },
      { path: 'Device.WiFi.AccessPoint.1.SSIDAdvertisementEnabled', type: 'boolean', description: 'Ocultar SSID 2.4GHz (Modo invisível)' },
      { path: 'Device.WiFi.AccessPoint.2.SSIDAdvertisementEnabled', type: 'boolean', description: 'Ocultar SSID 5GHz (Modo invisível)' },
      { path: 'Device.WiFi.Radio.1.Channel', type: 'unsignedInt', description: 'Canal fixo 2.4GHz (desative AutoChannelEnable primeiro)' },
      { path: 'Device.WiFi.Radio.2.Channel', type: 'unsignedInt', description: 'Canal fixo 5GHz (desative AutoChannelEnable primeiro)' },
    ];

    const legacyPaths = [
      { path: 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.SSID', type: 'string', description: 'SSID 2.4GHz' },
      { path: 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.SSID', type: 'string', description: 'SSID 5GHz' },
      { path: 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.KeyPassphrase', type: 'string', description: 'Senha 2.4GHz' },
      { path: 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.KeyPassphrase', type: 'string', description: 'Senha 5GHz' },
      { path: 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable', type: 'boolean', description: 'Ligar/Desligar Wi-Fi 2.4GHz' },
      { path: 'InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Enable', type: 'boolean', description: 'Ligar/Desligar Wi-Fi 5GHz' },
    ];

    res.json({
      deviceId: id,
      serialNumber: device.DeviceID?.SerialNumber || 'N/A',
      dataModel: isTr181 ? 'TR-181' : 'TR-098',
      parameters: isTr181 ? commonPaths : legacyPaths,
      supportedRpcs: [
        { rpc: 'setParameterValues', params: { parameter: 'string', value: 'any' }, description: 'Alterar um parâmetro do dispositivo' },
        { rpc: 'getParameterValues', params: { parameters: 'string[]' }, description: 'Ler parâmetros do dispositivo' },
        { rpc: 'refreshObject', params: { objectName: 'string' }, description: 'Atualizar objeto específico' },
        { rpc: 'reboot', params: {}, description: 'Reiniciar o dispositivo' },
        { rpc: 'addObject', params: { objectName: 'string' }, description: 'Adicionar nova instância de objeto' },
        { rpc: 'deleteObject', params: { objectName: 'string' }, description: 'Remover instância de objeto' },
        { rpc: 'download', params: { url: 'string', fileType: 'string (opcional)' }, description: 'Download de firmware/config para CPE' },
        { rpc: 'upload', params: { fileType: 'string (opcional)', fileName: 'string (opcional)' }, description: 'Upload de config/log da CPE' },
      ],
      documentation: 'Formato novo: { deviceId, rpc, params? }. Formato legado: { deviceId, parameter, value? }'
    });
  }

  private static async handleLegacySetParameter(req: Request, res: Response, data: { deviceId: string; parameter: string; value?: any }, userEmail: string) {
    const { deviceId, parameter, value = '' } = data;

    const isBlocked = RpcService.BLOCKED_PREFIXES.some(p => parameter.startsWith(p));
    if (isBlocked) {
      return res.status(403).json({
        error: `Parâmetro bloqueado por segurança: ${parameter}. Não é permitido alterar parâmetros de gerenciamento, firmware, usuários ou específicos de fabricante.`
      });
    }

    const isAllowed = RpcService.VALID_WRITE_PREFIXES.some(p => parameter.startsWith(p));
    if (!isAllowed) {
      return res.status(403).json({
        error: `Parâmetro não permitido: ${parameter}. Use apenas parâmetros de Wi-Fi, rede, diagnóstico ou hosts.`
      });
    }

    try {
      const result = await GenieAcsService.setParameter(deviceId, parameter, String(value));
      await AuditLog.create({
        deviceId,
        serialNumber: 'Custom',
        action: 'Custom TR-069 Command',
        details: `setParameterValues: ${parameter} = ${value}`,
        user: userEmail,
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Comando TR-069 enviado', parameter, rpc: 'setParameterValues', status: result.status });
    } catch (error: any) {
      await AuditLog.create({
        deviceId,
        serialNumber: 'Custom',
        action: 'Custom TR-069 Command',
        details: `Falha setParameterValues: ${parameter} - ${error.message}`,
        user: userEmail,
        status: 'Falha',
        timestamp: new Date()
      });
      res.status(500).json({ error: 'Falha ao executar setParameterValues', details: error.message });
    }
  }

  private static async handleNewRpcFormat(req: Request, res: Response, data: { deviceId: string; rpc: string; params?: any }, userEmail: string) {
    const { deviceId, rpc, params } = data;

    if (!RpcService.ALLOWED_RPCS.includes(rpc)) {
      return res.status(400).json({
        error: `RPC não suportado: ${rpc}`,
        allowed: RpcService.ALLOWED_RPCS
      });
    }

    const rpcHandlers: Record<string, () => Promise<any>> = {
      reboot: async () => {
        return GenieAcsService.reboot(deviceId);
      },

      refreshObject: async () => {
        const objectName = params?.objectName || '';
        return GenieAcsService.refreshObject(deviceId, objectName);
      },

      setParameterValues: async () => {
        const parameter = params?.parameter || params?.parameterValues?.[0]?.[0];
        const value = params?.value ?? params?.parameterValues?.[0]?.[1];
        if (!parameter) throw new Error('Parâmetro "parameter" é obrigatório');

        const isBlocked = RpcService.BLOCKED_PREFIXES.some(p => parameter.startsWith(p));
        if (isBlocked) throw new Error(`Parâmetro bloqueado: ${parameter}`);

        const isAllowed = RpcService.VALID_WRITE_PREFIXES.some(p => parameter.startsWith(p));
        if (!isAllowed) throw new Error(`Parâmetro não permitido: ${parameter}`);

        return GenieAcsService.setParameter(deviceId, parameter, String(value));
      },

      getParameterValues: async () => {
        const parameters = params?.parameters || [];
        if (!Array.isArray(parameters) || parameters.length === 0) {
          throw new Error('"params.parameters" deve ser um array de paths');
        }
        return GenieAcsService.getParameterValuesRaw(deviceId, parameters);
      },

      addObject: async () => {
        const objectName = params?.objectName;
        if (!objectName) throw new Error('"params.objectName" é obrigatório');

        const isBlocked = RpcService.BLOCKED_PREFIXES.some(p => objectName.startsWith(p));
        if (isBlocked) throw new Error(`Caminho bloqueado: ${objectName}`);

        return GenieAcsService.addObject(deviceId, objectName);
      },

      deleteObject: async () => {
        const objectName = params?.objectName;
        if (!objectName) throw new Error('"params.objectName" é obrigatório');

        const isBlocked = RpcService.BLOCKED_PREFIXES.some(p => objectName.startsWith(p));
        if (isBlocked) throw new Error(`Caminho bloqueado: ${objectName}`);

        return GenieAcsService.deleteObject(deviceId, objectName);
      },

      download: async () => {
        const url = params?.url;
        const fileType = params?.fileType || '1 Firmware Upgrade Image';
        if (!url) throw new Error('"params.url" é obrigatório');

        const allowedFileTypes = [
          '1 Firmware Upgrade Image',
          '3 Vendor Configuration File',
          '9 Vendor Log File',
        ];
        if (!allowedFileTypes.includes(fileType)) {
          throw new Error(`fileType inválido: ${fileType}. Permitidos: ${allowedFileTypes.join(', ')}`);
        }

        return GenieAcsService.createTask(deviceId, { name: 'download', url, fileType });
      },

      upload: async () => {
        const fileType = params?.fileType || '1 Vendor Configuration File';
        const fileName = params?.fileName || `backup-${deviceId}-${Date.now()}.xml`;

        const allowedFileTypes = [
          '1 Vendor Configuration File',
          '9 Vendor Log File',
        ];
        if (!allowedFileTypes.includes(fileType)) {
          throw new Error(`fileType inválido: ${fileType}. Permitidos: ${allowedFileTypes.join(', ')}`);
        }

        return GenieAcsService.createTask(deviceId, { name: 'upload', fileType, file: fileName });
      },
    };

    const handler = rpcHandlers[rpc];
    if (!handler) {
      return res.status(400).json({ error: `RPC "${rpc}" não implementado` });
    }

    try {
      const result = await handler();
      const safeDetails = params ? JSON.stringify(params).replace(/(KeyPassphrase|password|senha|pass|secret)([^"]*)/gi, '$1:***') : '';
      await AuditLog.create({
        deviceId,
        serialNumber: 'Custom',
        action: `TR-069 RPC: ${rpc}`,
        details: `Executado ${rpc}${safeDetails ? ': ' + safeDetails : ''}`,
        user: userEmail,
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: `RPC ${rpc} executado`, rpc, result });
    } catch (error: any) {
      await AuditLog.create({
        deviceId,
        serialNumber: 'Custom',
        action: `TR-069 RPC: ${rpc}`,
        details: `Falha ${rpc}: ${error.message}`,
        user: userEmail,
        status: 'Falha',
        timestamp: new Date()
      });
      res.status(500).json({ error: `Falha ao executar ${rpc}`, details: error.message });
    }
  }
}
