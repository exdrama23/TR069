/**
 * WifiStrategyFactory — Factory + Detector para WifiStrategy (Fase 5 P2)
 *
 * Centraliza detecção TR-181 vs TR-098 (antes duplicada em service/worker).
 * Uso:
 *   const strategy = factory.detect(rawDevice);
 *   const params = [...strategy.buildRadioParameters(radio), ...strategy.buildAccessPointParameters(ap)];
 *
 * Extensível: adicionar TR-369 exige apenas registrar novo provider e
 * estender detect()/getStrategy() sem tocar consumidores.
 */
import 'reflect-metadata';
import { injectable, inject } from 'tsyringe';
import { Tr181Strategy, Tr098Strategy, WifiStrategy } from './wifi.strategy';

@injectable()
export class WifiStrategyFactory {
  constructor(
    @inject(Tr181Strategy) private readonly tr181: Tr181Strategy,
    @inject(Tr098Strategy) private readonly tr098: Tr098Strategy,
  ) {}

  /**
   * Detecta modelo a partir do payload cru do GenieACS.
   * Regra idêntica ao helper isTr181Device do worker:
   *  Device.WiFi presente  → TR-181
   *  caso contrário       → TR-098
   * Também verifica chave plana "Device.WiFi.Radio.1.Enable" para
   * cobrir dispositivos com projection flat.
   */
  detect(device: Record<string, any>): WifiStrategy {
    return this.isTr181Device(device) ? this.tr181 : this.tr098;
  }

  /**
   * Retorna estratégia explícita por nome de modelo.
   */
  getStrategy(modelName: 'TR-181' | 'TR-098'): WifiStrategy {
    if (modelName === 'TR-181') return this.tr181;
    if (modelName === 'TR-098') return this.tr098;
    throw new Error(`Unsupported WiFi model: ${modelName as string}`);
  }

  /**
   * Helper público — também exportado como função standalone abaixo.
   */
  isTr181Device(device: Record<string, any>): boolean {
    if (!device || typeof device !== 'object') return false;
    const anyDevice = device as Record<string, unknown>;
    if ((anyDevice.Device as Record<string, unknown> | undefined)?.WiFi) return true;
    if (anyDevice['Device.WiFi.Radio.1.Enable'] !== undefined) return true;
    // fallback: qualquer chave Device.WiFi.* indica TR-181
    return Object.keys(anyDevice).some((k) => k.startsWith('Device.WiFi.'));
  }
}

/**
 * Helper standalone (puro, sem DI) para uso em contexts sem container,
 * ex.: worker standalone ou testes unitários.
 * Mantém compatibilidade com builder isTr181Device.
 */
export function isTr181Device(device: Record<string, unknown>): boolean {
  if (!device || typeof device !== 'object') return false;
  const anyDevice = device as Record<string, unknown>;
  if ((anyDevice.Device as Record<string, unknown> | undefined)?.WiFi) return true;
  if (anyDevice['Device.WiFi.Radio.1.Enable'] !== undefined) return true;
  return Object.keys(anyDevice).some((k) => k.startsWith('Device.WiFi.'));
}
