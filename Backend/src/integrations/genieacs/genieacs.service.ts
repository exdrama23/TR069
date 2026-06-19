import axios from 'axios';
import { env } from '../../core/config/env';
import logger from '../../core/logger/logger';
import Cpe from '../../shared/models/Cpe';

const axiosConfig: any = {
  baseURL: env.GENIEACS_URL,
  timeout: 30000,
};

if (env.GENIEACS_USER) {
  axiosConfig.auth = {
    username: env.GENIEACS_USER,
    password: env.GENIEACS_PASS || '',
  };
}

const nbi = axios.create(axiosConfig);

class GenieAcsService {
  static async createTask(deviceId: string, task: any, connectionRequest = true) {
    const url = `/devices/${deviceId}/tasks${connectionRequest ? '?connection_request' : ''}`;
    try {
      const response = await nbi.post(url, task);
      return { status: 'success', detail: connectionRequest ? 'Imediato' : 'Agendado', data: response.data };
    } catch {
      if (connectionRequest) {
        // Fallback para sem connection_request se falhar
        const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, task);
        return { status: 'queued', detail: 'Agendado (Fallback)', data: fallbackResponse.data };
      }
      throw error;
    }
  }

  static async getDeviceSummary(deviceId: string) {
    const devices = await this.getDevices({ _id: deviceId });
    return devices[0] || null;
  }

  static async getDevices(query: any = {}) {
    try {
      const response = await nbi.get('/devices', { params: { query: JSON.stringify(query) } });
      return response.data;
    } catch {
      logger.error({ error, query }, 'GenieACS Error [getDevices]');
      throw error;
    }
  }

  static async reboot(deviceId: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'reboot'
      });
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, { name: 'reboot' });
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId }, 'GenieACS Error [reboot]');
        throw queueError;
      }
    }
  }

  static async setParameter(deviceId: string, parameter: string, value: any) {
    const type = typeof value === 'boolean' ? 'xsd:boolean' : (typeof value === 'number' ? 'xsd:unsignedInt' : 'xsd:string');
    const payload = {
      name: 'setParameterValues',
      parameterValues: [[parameter, value, type]]
    };
    
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId, parameter }, 'GenieACS Error [setParameter]');
        throw queueError;
      }
    }
  }

  static async setMultipleParameters(deviceId: string, parameterValues: ([string, any] | [string, any, string])[]) {
    const formattedParams = parameterValues.map((p) => {
      if (p.length === 3) return p;
      const [path, value] = p;
      const type = typeof value === 'boolean' ? 'xsd:boolean' : (typeof value === 'number' ? 'xsd:unsignedInt' : 'xsd:string');
      return [path, value, type];
    });

    const payload = {
      name: 'setParameterValues',
      parameterValues: formattedParams
    };
    
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId, parameterValues }, 'GenieACS Error [setMultipleParameters]');
        throw queueError;
      }
    }
  }

  static async refreshObject(deviceId: string, objectPath: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'refreshObject',
        objectName: objectPath
      });
      return response.data;
    } catch {
      const response = await nbi.post(`/devices/${deviceId}/tasks`, {
        name: 'refreshObject',
        objectName: objectPath
      });
      return response.data;
    }
  }

  static async getConnectedDevices(deviceId: string) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: [
            'InternetGatewayDevice.LANDevice.1.Hosts.Host.*',
            'Device.Hosts.Host.*',
            'InternetGatewayDevice.LANDevice.1.WLANConfiguration.*.AssociatedDevice.*',
            'Device.WiFi.AccessPoint.*.AssociatedDevice.*'
          ].join(',')
        }
      });
      return response.data[0] || null;
    } catch {
      logger.error({ error, deviceId }, 'GenieACS Error [getConnectedDevices]');
      throw error;
    }
  }

  static async getDevicePorts(deviceId: string) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: [
            'InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.*',
            'Device.Ethernet.Interface.*',
            'InternetGatewayDevice.WANDevice.1.WANEthernetInterfaceConfig.*',
            'Device.Ethernet.Link.*'
          ].join(',')
        }
      });
      return response.data[0] || null;
    } catch {
      logger.error({ error, deviceId }, 'GenieACS Error [getDevicePorts]');
      throw error;
    }
  }

  static async addObject(deviceId: string, objectName: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'addObject',
        objectName
      });
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, {
        name: 'addObject',
        objectName
      });
      return { status: 'queued', detail: 'Agendado (Fallback)', data: fallbackResponse.data };
    }
  }

  static async deleteObject(deviceId: string, objectName: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'deleteObject',
        objectName
      });
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, {
        name: 'deleteObject',
        objectName
      });
      return { status: 'queued', detail: 'Agendado (Fallback)', data: fallbackResponse.data };
    }
  }

  static async factoryReset(deviceId: string) {
    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, {
        name: 'factoryReset'
      });
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      const fallbackResponse = await nbi.post(`/devices/${deviceId}/tasks`, {
        name: 'factoryReset'
      });
      return { status: 'queued', detail: 'Agendado (Fila)', data: fallbackResponse.data };
    }
  }

  static async getParameterValuesRaw(deviceId: string, parameters: string[]) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: parameters.join(',')
        }
      });
      return response.data[0] || null;
    } catch {
      logger.error({ error, deviceId, parameters }, 'GenieACS Error [getParameterValuesRaw]');
      throw error;
    }
  }

  static async getDeviceLogs(deviceId: string) {
    try {
      // Busca faults e sessions do dispositivo
      const response = await nbi.get(`/faults`, {
        params: {
          query: JSON.stringify({ device: deviceId })
        }
      });
      return response.data.map((f: any) => ({
        level: f.code ? 'ERROR' : 'INFO',
        message: f.message || `Event: ${f.event}`,
        timestamp: f.timestamp || new Date().toISOString()
      }));
    } catch {
      logger.error({ error, deviceId }, 'GenieACS Error [getDeviceLogs]');
      return [];
    }
  }

  static async getDiagnosticResults(deviceId: string, projection: string[]) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: projection.join(',')
        }
      });
      return response.data[0] || null;
    } catch {
      logger.error({ error, deviceId, projection }, 'GenieACS Error [getDiagnosticResults]');
      throw error;
    }
  }

  private static resolveNestedPath(obj: any, pathStr: string): any {
    const parts = pathStr.split('.');
    let current = obj;
    for (const part of parts) {
      if (current == null || typeof current !== 'object') return undefined;
      if (!(part in current)) return undefined;
      current = current[part];
    }
    return current;
  }

  static async getParameterValues(deviceId: string, parameters: string[]) {
    try {
      const response = await nbi.get('/devices', {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: parameters.join(',')
        }
      });
      const device = response.data[0];
      if (!device) return null;
      const result: Record<string, any> = {};
      for (const param of parameters) {
        const resolved = this.resolveNestedPath(device, param);
        result[param] = resolved?._value ?? resolved ?? null;
      }
      return result;
    } catch {
      logger.error({ error, deviceId, parameters }, 'GenieACS Error [getParameterValues]');
      throw error;
    }
  }

  static async upgradeFirmware(deviceId: string, fileUrl: string, fileSize: number, fileName: string) {
    const payload = {
      name: 'download',
      fileType: '1 Firmware Upgrade Image',
      url: fileUrl,
      fileSize,
      fileName,
    };

    logger.info({ deviceId, fileName, fileSize }, 'Firmware upgrade task created');

    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', detail: 'Imediato', data: response.data };
    } catch {
      try {
        const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
        return { status: 'queued', detail: 'Agendado (Fila)', data: response.data };
      } catch (queueError) {
        logger.error({ queueError, deviceId, fileName }, 'GenieACS Error [upgradeFirmware]');
        throw queueError;
      }
    }
  }

  static async applyTemplateToDevice(deviceId: string, parsedParameters: Record<string, string | number | boolean>) {
    const params: [string, any][] = Object.entries(parsedParameters);

    logger.info({ deviceId, paramCount: params.length }, 'Applying template parameters to device');

    return this.setMultipleParameters(deviceId, params);
  }

  static async downloadFile(fileName: string): Promise<Buffer> {
    try {
      const response = await nbi.get(`/fs/${fileName}`, { responseType: 'arraybuffer' });
      return Buffer.from(response.data);
    } catch {
      logger.error({ fileName }, 'GenieACS Error [downloadFile]');
      throw error;
    }
  }

  /**
   * Dispara o UPLOAD da configuração atual da CPE para o ACS
   * CWMP Standard: FileType "1 Vendor Configuration File" para UPLOAD
   */
  static async requestBackup(deviceId: string, fileName: string) {
    const payload = {
      name: 'upload',
      fileType: '1 Vendor Configuration File',
      file: fileName
    };

    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', data: response.data };
    } catch {
      const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
      return { status: 'queued', data: response.data };
    }
  }

  /**
   * Faz o DOWNLOAD (Restore) de um arquivo de configuração para a CPE
   * CWMP Standard: FileType "3 Vendor Configuration File" para DOWNLOAD
   */
  static async restoreBackup(deviceId: string, fileUrl: string, fileName: string) {
    const payload = {
      name: 'download',
      file: fileName,
      fileType: '3 Vendor Configuration File',
      url: fileUrl
    };

    try {
      const response = await nbi.post(`/devices/${deviceId}/tasks?connection_request`, payload);
      return { status: 'success', data: response.data };
    } catch {
      const response = await nbi.post(`/devices/${deviceId}/tasks`, payload);
      return { status: 'queued', data: response.data };
    }
  }

  /**
   * Remove ficheiro do File Server nativo do GenieACS para poupar espaço
   */
  static async deleteFileFromACS(fileName: string) {
    try {
      await nbi.delete(`/fs/${fileName}`);
      return true;
    } catch {
      logger.error({ fileName }, 'Erro ao deletar ficheiro do GenieACS FS');
      return false;
    }
  }

  /**
   * Sincroniza um Preset com o GenieACS nativo
   */
  static async syncPreset(name: string, weight: number, precondition: string, configurations: any[]) {
    const payload = {
      _id: name,
      weight: weight,
      precondition: precondition,
      configurations: configurations
    };

    try {
      // Put no GenieACS é usado para criar ou atualizar presets
      const response = await nbi.put(`/presets/${encodeURIComponent(name)}`, payload);
      return response.data;
    } catch {
      logger.error({ error, name }, 'GenieACS Error [syncPreset]');
      throw error;
    }
  }

  /**
   * Remove um Preset do GenieACS
   */
  static async deletePreset(name: string) {
    try {
      await nbi.delete(`/presets/${encodeURIComponent(name)}`);
      return true;
    } catch {
      logger.error({ error, name }, 'GenieACS Error [deletePreset]');
      throw error;
    }
  }

  static async deleteDevice(deviceId: string) {
    try {
      await nbi.delete(`/devices/${deviceId}`);
      return true;
    } catch {
      logger.error({ error, deviceId }, 'GenieACS Error [deleteDevice]');
      throw error;
    }
  }

  static async registerDevice(data: { serialNumber: string; modelName: string; ipAddress?: string; pppoeUser?: string }) {
    try {
      // 1. Salvar em MongoDB
      const doc = {
        serialNumber: data.serialNumber,
        modelName: data.modelName,
        ipAddress: data.ipAddress,
        pppoeUser: data.pppoeUser,
        status: 'Pending',
      };
      const cpeRecord = await Cpe.create(doc as any);

      logger.info({ serialNumber: data.serialNumber, id: cpeRecord._id }, 'CPE criado em MongoDB');

      // 2. Tentar registrar no GenieACS (opcional, esperado falhar)
      try {
        const response = await nbi.post('/devices', {
          _id: data.serialNumber,
          ...data
        });
        
        // Se tiver sucesso, atualizar
        cpeRecord.genieAcsId = response.data?._id;
        cpeRecord.status = 'Online';
        await cpeRecord.save();

        logger.info({ serialNumber: data.serialNumber }, 'CPE registrado no GenieACS');
      } catch (acsError: any) {
        logger.warn({ error: acsError.message, serialNumber: data.serialNumber }, 'GenieACS registro falhou (esperado), CPE mantém status Pending');
        // Dispositivo criado no MongoDB com status 'Pending' até conectar no GenieACS
      }

      // Retornar como objeto plano
      const result = {
        _id: cpeRecord._id?.toString(),
        serialNumber: cpeRecord.serialNumber,
        modelName: cpeRecord.modelName,
        ipAddress: cpeRecord.ipAddress,
        pppoeUser: cpeRecord.pppoeUser,
        status: cpeRecord.status,
        genieAcsId: cpeRecord.genieAcsId || null,
        createdAt: cpeRecord.createdAt,
        updatedAt: cpeRecord.updatedAt
      };

      return result;
    } catch {
      logger.error({ error, data }, 'GenieACS Error [registerDevice]');
      throw error;
    }
  }

  private static readonly OPTICAL_PATHS = [
    'Device.X_ZTE-COM_PON.Power',
    'Device.X_HW_COM_PON.Power',
    'Device.X_FiberHome_PON.Power',
    'Device.X_ASB_COM_PON.Power',
    'Device.Optical.SignalLevel',
    'Device.PON.Interface.1.Stats.OpticalSignalLevel',
    'InternetGatewayDevice.X_ZTE-COM_PON.Power',
    'InternetGatewayDevice.X_HW_COM_PON.Power',
  ];

  static async getOpticalSignal(deviceId: string): Promise<number | null> {
    try {
      const device = await this.getDeviceSummary(deviceId);
      if (!device) return null;

      for (const path of this.OPTICAL_PATHS) {
        const resolved = this.resolveNestedPath(device, path);
        const value = resolved?._value ?? resolved;
        if (value != null && !isNaN(Number(value))) {
          return Number(value);
        }
      }

      return null;
    } catch {
      logger.error({ error, deviceId }, 'GenieACS Error [getOpticalSignal]');
      return null;
    }
  }
}

export default GenieAcsService;
