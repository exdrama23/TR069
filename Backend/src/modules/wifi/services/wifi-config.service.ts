/**
 * WifiConfigService
 *
 * Service de regras de negócio Wi-Fi — extraído de wifi.service.ts (Fase 2 decomposição).
 * Contém TODA validação, construção TR-181 e mapeamento TR-181/TR-098.
 * Transporte HTTP isolado em WifiGenieAdapter.
 */

import { injectable, inject } from 'tsyringe';
import logger from '../../../core/logger/logger';
import {
  WifiRadioSettings,
  WifiAccessPointSettings,
  WifiTaskResponse,
  RadioBand,
} from '../types/wifi.types';
import { TR181_PATHS } from '../types/wifi.types';
import { WifiRadioSettingsSchema, WifiAccessPointSettingsSchema, WifiPasswordChangeSchema } from '../types/wifi.schemas';
import { WifiGenieAdapter } from '../adapters/wifi-genie.adapter';
import { WifiStrategyFactory } from '../strategies/wifi-strategy.factory';
import { buildWifiParameters, isTr181Device } from '../builders/wifi-parameter.builder';

@injectable()
export class WifiConfigService {
  constructor(
    @inject(WifiGenieAdapter) private adapter: WifiGenieAdapter,
    @inject(WifiStrategyFactory) private readonly strategyFactory: WifiStrategyFactory,
  ) {}

  /**
   * Configura rádio Wi-Fi (2.4GHz ou 5GHz)
   *
   * Estratégia:
   * 1. Validar entrada com Zod
   * 2. Construir lista de parâmetros TR-181
   * 3. Enviar tudo de uma vez para GenieACS NBI via adapter
   * 4. Gerenciar retry automático via BullMQ (camada superior)
   */
  async configureRadio(settings: WifiRadioSettings): Promise<WifiTaskResponse> {
    try {
      // 1. Validar
      await WifiRadioSettingsSchema.parseAsync(settings).catch((err) => {
        throw new Error(`Validation Error: ${err.message}`);
      });

      // 2. Construir parâmetros TR-181 via Builder compartilhado (Fase 2.1)
      const device = await this.adapter.fetchRawDevice(settings.deviceId);
      const isTr181 = isTr181Device(device);
      const parameters = buildWifiParameters({ radioSettings: settings, isTr181 });

      logger.info(
        { deviceId: settings.deviceId, band: settings.band, paramCount: parameters.length },
        'Applying Wi-Fi Radio configuration',
      );

      // 3. Enviar para GenieACS NBI em uma única transação via adapter
      const taskResponse = await this.adapter.setParameters(settings.deviceId, parameters);

      // 4. Registrar sucesso
      const appliedChanges = parameters.map((p) => p.name);

      logger.info(
        { deviceId: settings.deviceId, band: settings.band, taskId: taskResponse._id },
        'Wi-Fi Radio configuration task created',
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
        'Wi-Fi Radio configuration failed',
      );

      throw new Error(
        `Failed to configure Wi-Fi radio: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Configura SSID e Segurança (Access Point)
   */
  async configureAccessPoint(settings: WifiAccessPointSettings): Promise<WifiTaskResponse> {
    try {
      // 1. Validar
      await WifiAccessPointSettingsSchema.parseAsync(settings).catch((err) => {
        throw new Error(`Validation Error: ${err.message}`);
      });

      // 2. Construir parâmetros via Builder compartilhado (Fase 2.1)
      const device = await this.adapter.fetchRawDevice(settings.deviceId);
      const isTr181 = isTr181Device(device);
      const parameters = buildWifiParameters({ accessPointSettings: settings, isTr181 });

      logger.info(
        { deviceId: settings.deviceId, ssid: settings.ssid, paramCount: parameters.length },
        'Applying Access Point configuration',
      );

      // 3. Executar via adapter
      const taskResponse = await this.adapter.setParameters(settings.deviceId, parameters);

      const appliedChanges = parameters.map((p) => p.name);

      logger.info(
        { deviceId: settings.deviceId, ssid: settings.ssid, taskId: taskResponse._id },
        'Access Point configuration task created',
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
        'Access Point configuration failed',
      );

      throw new Error(
        `Failed to configure Access Point: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
    newPassword: string,
  ): Promise<WifiTaskResponse> {
    try {
      // 1. Validar
      await WifiPasswordChangeSchema.parseAsync({
        deviceId,
        apIndex,
        newPassword,
      });

      // 2. Executar apenas a alteração de senha via adapter
      const device = await this.adapter.fetchRawDevice(deviceId);
      const isTr181 = isTr181Device(device);
      const parameters = buildWifiParameters({ 
        accessPointSettings: { deviceId, apIndex, password: newPassword, ssid: 't', ssidAdvertisementEnabled: true, securityMode: 'WPA2-Personal' }, 
        isTr181 
      }).filter(p => p.name.includes('KeyPassphrase') || p.name.includes('Security'));

      logger.info({ deviceId, apIndex }, 'Changing Wi-Fi password');

      const taskResponse = await this.adapter.setParameters(deviceId, parameters);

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
      throw new Error(
        `Failed to change password: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Obtém configurações atuais de Wi-Fi do GenieACS
   * Suporta TR-181 (moderno) e TR-098 (legacy/InternetGatewayDevice)
   * Busca dados crus via adapter.fetchRawDevice e faz mapeamento TR-181 → result[band]
   */
  /**
   * Obtém configurações atuais de Wi-Fi do GenieACS.
   * Fase 5 — Delegado ao Strategy Pattern (Tr181Strategy/Tr098Strategy).
   * Antes: 80 linhas de if/else TR-181/TR-098 inline.
   * Agora: detecta modelo → parseDevice() → resultado normalizado.
   */
  async getWifiSettings(deviceId: string): Promise<Record<string, any>> {
    try {
      const device = await this.adapter.fetchRawDevice(deviceId);
      const strategy = this.strategyFactory.detect(device);
      return strategy.parseDevice(device);
    } catch (error) {
      logger.error({ error, deviceId }, 'Failed to get Wi-Fi settings');
      throw error;
    }
  }

  /**
   * Obtém status de uma task (útil para polling do frontend)
   * Delega fetch ao adapter e deriva radioIndex/banda localmente
   */
  async getTaskStatus(deviceId: string, taskId: string): Promise<WifiTaskResponse | null> {
    try {
      const task = await this.adapter.fetchTask(deviceId, taskId);

      const radioIndex = this.extractRadioIndexFromTask(task as any);
      const band = this.inferBandFromRadioIndex(radioIndex);

      const taskResponse: WifiTaskResponse = {
        taskId: (task as any)._id,
        deviceId,
        status:
          (task as any).status === 'completed'
            ? 'completed'
            : ((task as any).status === 'fault' ? 'failed' : 'inProgress') as WifiTaskResponse['status'],
        timestamp: new Date((task as any).timestamp),
        radioIndex,
        band,
        appliedChanges: [],
      };

      if ((task as any).error) {
        taskResponse.errorMessage = (task as any).error;
      }

      return taskResponse;
    } catch (error) {
      logger.error({ error, deviceId, taskId }, 'Failed to get task status');
      return null;
    }
  }

  /**
   * Extrai o radioIndex dos parâmetros da task
   * Percorre os parameterValues buscando paths como Device.WiFi.Radio.{i}.*
   */
  private extractRadioIndexFromTask(task: {
    parameterValues?: [string, unknown, string][];
    result?: Record<string, unknown>;
  }): string {
    const parameterPaths: string[] = task.parameterValues?.map((p) => p[0] as string) ?? [];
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
}
