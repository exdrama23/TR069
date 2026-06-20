/**
 * Wi-Fi Service (GenieACS NBI Integration)
 * 
 * Orquestra aplicação de configurações Wi-Fi com atomicidade
 * Garante que múltiplas alterações sejam aplicadas em uma única transação TR-069
 * 
 * IMPORTANTE: Não envia comandos separados para cada parâmetro.
 * Agrupa todos os setParameterValues em uma única chamada NBI.
 */

import axios, { AxiosError } from 'axios';
import logger from '../../core/logger/logger';
import { env } from '../../core/config/env';
import {
  WifiRadioSettings,
  WifiAccessPointSettings,
  WifiTaskResponse,
  TR181_PATHS,
  RadioBand,
} from '../../shared/types/wifi.types';
import { WifiConfigPayloadSchema, WifiPasswordChangeSchema } from '../../shared/types/wifi.schemas';

interface ParameterValue {
  name: string;
  value: unknown;
}

interface GenieAcsTaskResponse {
  _id: string;
  timestamp: Date;
  name: string;
  status?: string;
  result?: Record<string, unknown>;
  parameterValues?: [string, unknown, string][];
  error?: string;
}

class WifiService {
  private nbiUrl = env.GENIEACS_URL;
  private nbiUsername = env.GENIEACS_USER;
  private nbiPassword = env.GENIEACS_PASS;

  /**
   * Configura rádio Wi-Fi (2.4GHz ou 5GHz)
   * 
   * Estratégia:
   * 1. Validar entrada com Zod
   * 2. Construir lista de parâmetros TR-181
   * 3. Enviar tudo de uma vez para GenieACS NBI
   * 4. Gerenciar retry automático via BullMQ
   */
  async configureRadio(settings: WifiRadioSettings): Promise<WifiTaskResponse> {
    try {
      // 1. Validar
      await WifiConfigPayloadSchema.parseAsync({
        deviceId: settings.deviceId,
        radioSettings: settings,
        accessPointSettings: {
          deviceId: settings.deviceId,
          apIndex: settings.radioIndex,
          ssid: 'temp',
          ssidAdvertisementEnabled: true,
          securityMode: 'WPA2-Personal',
        },
      }).catch((err) => {
        throw new Error(`Validation Error: ${err.message}`);
      });

      // 2. Construir parâmetros TR-181
      const parameters: ParameterValue[] = [
        {
          name: TR181_PATHS.RADIO_ENABLE(settings.radioIndex),
          value: settings.enable,
        },
        {
          name: TR181_PATHS.RADIO_AUTO_CHANNEL(settings.radioIndex),
          value: settings.autoChannel,
        },
        {
          name: TR181_PATHS.RADIO_BANDWIDTH(settings.radioIndex),
          value: settings.bandwidth,
        },
        {
          name: TR181_PATHS.RADIO_TX_POWER(settings.radioIndex),
          value: Math.round(settings.transmitPower), // GenieACS espera inteiro
        },
      ];

      // Só adiciona canal se manual
      if (!settings.autoChannel && settings.channel) {
        parameters.push({
          name: TR181_PATHS.RADIO_CHANNEL(settings.radioIndex),
          value: settings.channel,
        });
      }

      logger.info(
        { deviceId: settings.deviceId, band: settings.band, paramCount: parameters.length },
        'Applying Wi-Fi Radio configuration'
      );

      // 3. Enviar para GenieACS NBI em uma única transação
      const taskResponse = await this.executeParameterSetTask(
        settings.deviceId,
        parameters
      );

      // 4. Registrar sucesso
      const appliedChanges = parameters.map((p) => p.name);

      logger.info(
        { deviceId: settings.deviceId, band: settings.band, taskId: taskResponse._id },
        'Wi-Fi Radio configuration task created'
      );

      return {
        taskId: taskResponse._id,
        deviceId: settings.deviceId,
        status: 'pending',
        timestamp: new Date(taskResponse.timestamp),
        radioIndex: settings.radioIndex,
        band: settings.band,
        appliedChanges,
      };
    } catch (error) {
      logger.error(
        { error, deviceId: settings.deviceId, band: settings.band },
        'Wi-Fi Radio configuration failed'
      );

      throw new Error(
        `Failed to configure Wi-Fi radio: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Configura SSID e Segurança (Access Point)
   */
  async configureAccessPoint(
    settings: WifiAccessPointSettings
  ): Promise<WifiTaskResponse> {
    try {
      // 1. Validar
      await WifiConfigPayloadSchema.parseAsync({
        deviceId: settings.deviceId,
        radioSettings: {
          deviceId: settings.deviceId,
          radioIndex: settings.apIndex,
          band: settings.apIndex === '1' ? '2.4GHz' : '5GHz',
          enable: true,
          autoChannel: true,
          bandwidth: '20MHz',
        },
        accessPointSettings: settings,
      }).catch((err) => {
        throw new Error(`Validation Error: ${err.message}`);
      });

      // 2. Construir parâmetros
      const parameters: ParameterValue[] = [
        {
          name: TR181_PATHS.SSID_NAME(settings.apIndex),
          value: settings.ssid,
        },
        {
          name: TR181_PATHS.AP_SSID_ADV(settings.apIndex),
          value: settings.ssidAdvertisementEnabled,
        },
        {
          name: TR181_PATHS.AP_SECURITY_MODE(settings.apIndex),
          value: settings.securityMode,
        },
      ];

      // Só adiciona senha se definida
      if (settings.password) {
        parameters.push({
          name: TR181_PATHS.AP_SECURITY_PASS(settings.apIndex),
          value: settings.password,
        });
      }

      // Adiciona MU-MIMO se suportado
      if (settings.muMimoEnabled !== undefined) {
        parameters.push({
          name: TR181_PATHS.AP_MU_MIMO(settings.apIndex),
          value: settings.muMimoEnabled,
        });
      }

      // Adiciona isolação de AP se suportada
      if (settings.apIsolationEnabled !== undefined) {
        parameters.push({
          name: TR181_PATHS.AP_ISOLATION(settings.apIndex),
          value: settings.apIsolationEnabled,
        });
      }

      logger.info(
        { deviceId: settings.deviceId, ssid: settings.ssid, paramCount: parameters.length },
        'Applying Access Point configuration'
      );

      // 3. Executar
      const taskResponse = await this.executeParameterSetTask(
        settings.deviceId,
        parameters
      );

      const appliedChanges = parameters.map((p) => p.name);

      logger.info(
        { deviceId: settings.deviceId, ssid: settings.ssid, taskId: taskResponse._id },
        'Access Point configuration task created'
      );

      return {
        taskId: taskResponse._id,
        deviceId: settings.deviceId,
        status: 'pending',
        timestamp: new Date(taskResponse.timestamp),
        radioIndex: settings.apIndex,
        band: settings.apIndex === '1' ? '2.4GHz' : '5GHz',
        appliedChanges,
      };
    } catch (error) {
      logger.error(
        { error, deviceId: settings.deviceId, ssid: settings.ssid },
        'Access Point configuration failed'
      );

      throw new Error(
        `Failed to configure Access Point: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Muda a senha sem alterar outros parâmetros
   * 
   * SEGURANÇA: Não retorna a senha atual
   * Frontend deve mascarar com asteriscos e permitir alteração sem ler
   */
  async changePassword(
    deviceId: string,
    apIndex: string,
    newPassword: string
  ): Promise<WifiTaskResponse> {
    try {
      // 1. Validar
      await WifiPasswordChangeSchema.parseAsync({
        deviceId,
        apIndex,
        newPassword,
      });

      // 2. Executar apenas a alteração de senha
      const parameters: ParameterValue[] = [
        {
          name: TR181_PATHS.AP_SECURITY_PASS(apIndex),
          value: newPassword,
        },
      ];

      logger.info(
        { deviceId, apIndex },
        'Changing Wi-Fi password'
      );

      const taskResponse = await this.executeParameterSetTask(deviceId, parameters);

      return {
        taskId: taskResponse._id,
        deviceId,
        status: 'pending',
        timestamp: new Date(taskResponse.timestamp),
        radioIndex: apIndex,
        band: apIndex === '1' ? '2.4GHz' : '5GHz',
        appliedChanges: [TR181_PATHS.AP_SECURITY_PASS(apIndex)],
      };
    } catch (error) {
      logger.error({ error, deviceId, apIndex }, 'Password change failed');
      throw new Error(`Failed to change password: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Obtém configurações atuais de Wi-Fi do GenieACS
   * Suporta TR-181 (moderno) e TR-098 (legacy/InternetGatewayDevice)
   */
  async getWifiSettings(deviceId: string) {
    try {
      const response = await axios.get(`${this.nbiUrl}/devices`, {
        params: {
          query: JSON.stringify({ _id: deviceId }),
          projection: [
            'Device.WiFi.Radio.*',
            'Device.WiFi.SSID.*',
            'Device.WiFi.AccessPoint.*',
            'InternetGatewayDevice.LANDevice.1.WLANConfiguration.*'
          ].join(',')
        },
        ...(this.nbiUsername && {
          auth: {
            username: this.nbiUsername,
            password: this.nbiPassword,
          },
        }),
      });

      const device = response.data[0];
      if (!device) throw new Error('Device not found');

      const result: any = {};

      const getFlat = (basePath: string) => {
        const keys = Object.keys(device).filter(k => k.startsWith(basePath));
        if (keys.length === 0) return null;
        const obj: Record<string, any> = {};
        for (const k of keys) {
          const sub = k.slice(basePath.length + 1);
          obj[sub] = device[k];
        }
        return obj;
      };

      // 1. Tentar mapear TR-181 (GenieACS retorna chaves planas, ex: "Device.WiFi.Radio.1.Enable": {"_value": true})
      const tr181Bands = ['2.4GHz', '5GHz'];
      tr181Bands.forEach((band, index) => {
        const idx = (index + 1).toString();
        const hasRadio = device[`Device.WiFi.Radio.${idx}.Enable`] !== undefined;

        if (hasRadio) {
          const radio = getFlat(`Device.WiFi.Radio.${idx}`);
          const ssid = getFlat(`Device.WiFi.SSID.${idx}`);
          const ap = getFlat(`Device.WiFi.AccessPoint.${idx}`);

          result[band] = {
            radioSettings: {
              enable: radio?.Enable?._value ?? false,
              autoChannel: radio?.AutoChannelEnable?._value ?? true,
              channel: radio?.Channel?._value,
              bandwidth: radio?.OperatingChannelBandwidth?._value || '20MHz',
              transmitPower: radio?.TransmitPower?._value ?? 100,
            },
            accessPointSettings: {
              ssid: ssid?.SSID?._value ?? '',
              ssidAdvertisementEnabled: ap?.SSIDAdvertisementEnabled?._value ?? true,
              securityMode: ap?.['Security.ModeEnabled']?._value ?? 'WPA2-Personal',
              password: '********',
              muMimoEnabled: ap?.MUMIMOEnabled?._value,
              apIsolationEnabled: ap?.IsolationEnable?._value,
            }
          };
        }
      });

      // 2. Fallback para TR-098 se nada foi encontrado em TR-181
      if (Object.keys(result).length === 0) {
        const wlanPrefix = 'InternetGatewayDevice.LANDevice.1.WLANConfiguration';
        const wlanKeys = Object.keys(device).filter(k => k.startsWith(wlanPrefix));
        const instanceIds = [...new Set(wlanKeys.map(k => k.split('.')[4]).filter(x => !isNaN(Number(x))))];

        for (const instanceId of instanceIds) {
          const wlan = getFlat(`${wlanPrefix}.${instanceId}`);
          const channel = wlan?.Channel?._value;
          const band = (channel && channel > 14) ? '5GHz' : '2.4GHz';
          if (result[band]) continue;

          result[band] = {
            radioSettings: {
              enable: wlan?.Enable?._value ?? false,
              autoChannel: wlan?.AutoChannelEnable?._value ?? true,
              channel: channel,
              bandwidth: '20MHz',
              transmitPower: 100,
            },
            accessPointSettings: {
              ssid: wlan?.SSID?._value ?? '',
              ssidAdvertisementEnabled: wlan?.SSIDAdvertisementEnabled?._value ?? true,
              securityMode: this.mapTR098Security(wlan?.BeaconType?._value, wlan?.IEEE11iEncryptionModes?._value),
              password: '********',
            }
          };
        }
      }

      return result;
    } catch (error) {
      logger.error({ error, deviceId }, 'Failed to get Wi-Fi settings');
      throw error;
    }
  }

  private mapTR098Security(beaconType: string, _encryption: string): string {
    if (beaconType === 'Basic' || !beaconType) return 'None';
    if (beaconType.includes('WPA2')) return 'WPA2-Personal';
    if (beaconType.includes('11i')) return 'WPA2/WPA3-Personal';
    return 'WPA2-Personal';
  }

  private getValueByPath(obj: any, path: string) {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
  }

  private inferCWMPType(path: string, value: any): string {
    if (typeof value === 'boolean') return 'xsd:boolean';
    if (typeof value === 'number') {
      if (path.includes('TransmitPower') || path.includes('Channel')) return 'xsd:unsignedInt';
      return 'xsd:int';
    }
    return 'xsd:string';
  }

  /**
   * Executa task de setParameterValues no GenieACS NBI
   * 
   * ATÔMICO: Todos os parâmetros são enviados de uma vez
   * Isso garante que o rádio reinicie apenas uma vez
   */
  private async executeParameterSetTask(
    deviceId: string,
    parameters: ParameterValue[]
  ): Promise<GenieAcsTaskResponse> {
    try {
      const nbiClient = axios.create({
        baseURL: this.nbiUrl,
        timeout: 30000, // 30s timeout - roteadores podem ser lentos
        ...(this.nbiUsername && {
          auth: {
            username: this.nbiUsername,
            password: this.nbiPassword,
          },
        }),
      });

      const response = await nbiClient.post<GenieAcsTaskResponse>(
        `/devices/${deviceId}/tasks?connection_request`,
        {
          name: 'setParameterValues',
          parameterValues: parameters.map((p) => [p.name, p.value, this.inferCWMPType(p.name, p.value)]),
        }
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ message?: string }>;
        const message = axiosError.response?.data?.message || axiosError.message;

        if (axiosError.response?.status === 404) {
          throw new Error('Device not found in GenieACS');
        }

        if (axiosError.response?.status === 409) {
          throw new Error('Device is offline or unreachable');
        }

        throw new Error(`GenieACS NBI Error: ${message}`);
      }

      throw error;
    }
  }

  /**
   * Extrai o radioIndex dos parâmetros da task
   * Percorre os parameterValues buscando paths como Device.WiFi.Radio.{i}.*
   */
  private extractRadioIndexFromTask(task: GenieAcsTaskResponse): string {
    const parameterPaths: string[] = task.parameterValues
      ?.map((p) => p[0] as string) ?? [];
    const resultPaths: string[] = task.result
      ? Object.keys(task.result).filter((k) => k.startsWith('Device.WiFi.'))
      : [];

    for (const path of [...parameterPaths, ...resultPaths]) {
      const match = path.match(/Device\.WiFi\.(?:Radio|SSID|AccessPoint)\.(\d+)/);
      const radioIndex = match?.[1];
      if (radioIndex) return radioIndex;
    }

    return '1';
  }

  /**
   * Deriva a banda a partir do radioIndex usando RADIO_INDEX_MAP reverso
   */
  private inferBandFromRadioIndex(radioIndex: string): RadioBand {
    const reverseMap: Record<string, RadioBand> = {
      '1': '2.4GHz',
      '2': '5GHz',
    };
    return reverseMap[radioIndex] || '2.4GHz';
  }

  /**
   * Obtém status de uma task
   * (útil para polling do frontend)
   */
  async getTaskStatus(deviceId: string, taskId: string): Promise<WifiTaskResponse | null> {
    try {
      const nbiClient = axios.create({
        baseURL: this.nbiUrl,
        ...(this.nbiUsername && {
          auth: {
            username: this.nbiUsername,
            password: this.nbiPassword,
          },
        }),
      });

      const response = await nbiClient.get<GenieAcsTaskResponse>(
        `/devices/${deviceId}/tasks/${taskId}`
      );

      const task = response.data;

      const radioIndex = this.extractRadioIndexFromTask(task);
      const band = this.inferBandFromRadioIndex(radioIndex);

      const taskResponse: WifiTaskResponse = {
        taskId: task._id,
        deviceId,
        status: task.status === 'completed' ? 'completed' : (task.status === 'fault' ? 'failed' : 'inProgress') as any,
        timestamp: new Date(task.timestamp),
        radioIndex,
        band,
        appliedChanges: [],
      };

      if (task.error) {
        taskResponse.errorMessage = task.error;
      }

      return taskResponse;
    } catch (error) {
      logger.error({ error, deviceId, taskId }, 'Failed to get task status');
      return null;
    }
  }
}

export const wifiService = new WifiService();
