/**
 * Wi-Fi Service — Fachada Fina (Fase 2)
 *
 * Mantém API legada (wifiService.configureRadio, etc.) para não quebrar
 * wifi.routes.ts e testes, mas delega para services coesos:
 *  - WifiConfigService  → regra de negócio (validação, TR-181, mapeamento)
 *  - WifiGenieAdapter   → transporte GenieACS NBI (axios)
 *
 * Fluxo: Controller → WifiService (fachada) → WifiConfigService → WifiGenieAdapter → GenieACS
 * Service NUNCA recebe Controller. Adapter NUNCA contém regra de negócio.
 */

import 'reflect-metadata';
import { container } from '../../core/di/container';
import { WifiConfigService } from './services/wifi-config.service';
import type { WifiRadioSettings, WifiAccessPointSettings, WifiTaskResponse } from './types/wifi.types';

class WifiService {
  private get configService(): WifiConfigService {
    return container.resolve(WifiConfigService);
  }

  async configureRadio(settings: WifiRadioSettings): Promise<WifiTaskResponse> {
    return this.configService.configureRadio(settings);
  }

  async configureAccessPoint(settings: WifiAccessPointSettings): Promise<WifiTaskResponse> {
    return this.configService.configureAccessPoint(settings);
  }

  async changePassword(deviceId: string, apIndex: string, newPassword: string): Promise<WifiTaskResponse> {
    return this.configService.changePassword(deviceId, apIndex, newPassword);
  }

  async getWifiSettings(deviceId: string): Promise<Record<string, any>> {
    return this.configService.getWifiSettings(deviceId);
  }

  async getTaskStatus(deviceId: string, taskId: string): Promise<WifiTaskResponse | null> {
    return this.configService.getTaskStatus(deviceId, taskId);
  }
}

export const wifiService = new WifiService();
export { WifiService };
export default wifiService;
