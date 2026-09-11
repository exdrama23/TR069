/**
 * WifiStrategy — Strategy Pattern para TR-181 / TR-098 (Fase 5 P2)
 *
 * Isola branches if(isTr181) espalhados em builder/service/worker.
 * OCP: adicionar TR-369 / WiFi6 exige apenas nova classe Strategy,
 * sem tocar wifi-config.service, builder ou worker.
 *
 * Puro, sem I/O — todas as estratégias são @injectable() para DI via tsyringe.
 */
import 'reflect-metadata';
import { injectable } from 'tsyringe';
import { TR181_PATHS, RadioBand } from '../types/wifi.types';
import type { WifiRadioSettings, WifiAccessPointSettings } from '../types/wifi.types';

export interface ParameterValue {
  name: string;
  value: unknown;
}

export interface WifiStrategy {
  readonly modelName: 'TR-181' | 'TR-098';

  /**
   * Constrói parâmetros de Rádio a partir de WifiRadioSettings.
   * Caminho TR-181 usa TR181_PATHS; TR-098 usa InternetGatewayDevice.*
   */
  buildRadioParameters(settings: WifiRadioSettings): ParameterValue[];

  /**
   * Constrói parâmetros de Access Point / SSID a partir de WifiAccessPointSettings.
   */
  buildAccessPointParameters(settings: WifiAccessPointSettings): ParameterValue[];

  /**
   * Converte payload cru do GenieACS (chaves planas Device.*) para
   * Record<band, {radioSettings, accessPointSettings}>.
   */
  parseDevice(device: Record<string, any>): Record<string, any>;
}

// ---------------------------------------------------------------------------
// Helpers compartilhados (puros, sem this)
// ---------------------------------------------------------------------------

function getFlat(device: Record<string, any>, basePath: string): Record<string, any> | null {
  const keys = Object.keys(device).filter((k) => k.startsWith(basePath));
  if (keys.length === 0) return null;
  const obj: Record<string, any> = {};
  for (const k of keys) {
    const sub = k.slice(basePath.length + 1);
    obj[sub] = device[k];
  }
  return obj;
}

function mapTR098Security(beaconType: string, _encryption: string): string {
  if (beaconType === 'Basic' || !beaconType) return 'None';
  if (beaconType.includes('WPA2')) return 'WPA2-Personal';
  if (beaconType.includes('11i')) return 'WPA2/WPA3-Personal';
  return 'WPA2-Personal';
}

// ---------------------------------------------------------------------------
// TR-181 Strategy (Device.WiFi.*)
// ---------------------------------------------------------------------------

@injectable()
export class Tr181Strategy implements WifiStrategy {
  readonly modelName = 'TR-181' as const;

  buildRadioParameters(settings: WifiRadioSettings): ParameterValue[] {
    const idx = settings.radioIndex;
    const parameters: ParameterValue[] = [];
    parameters.push({ name: TR181_PATHS.RADIO_ENABLE(idx), value: settings.enable });
    parameters.push({ name: TR181_PATHS.RADIO_AUTO_CHANNEL(idx), value: settings.autoChannel });
    parameters.push({ name: TR181_PATHS.RADIO_BANDWIDTH(idx), value: settings.bandwidth });
    parameters.push({ name: TR181_PATHS.RADIO_TX_POWER(idx), value: Math.round(settings.transmitPower) });
    if (!settings.autoChannel && settings.channel) {
      parameters.push({ name: TR181_PATHS.RADIO_CHANNEL(idx), value: settings.channel });
    }
    return parameters;
  }

  buildAccessPointParameters(settings: WifiAccessPointSettings): ParameterValue[] {
    const idx = settings.apIndex;
    const parameters: ParameterValue[] = [];
    parameters.push({ name: TR181_PATHS.SSID_NAME(idx), value: settings.ssid });
    parameters.push({
      name: TR181_PATHS.AP_SSID_ADV(idx),
      value: settings.ssidAdvertisementEnabled,
    });
    parameters.push({ name: TR181_PATHS.AP_SECURITY_MODE(idx), value: settings.securityMode });
    if (settings.password) {
      parameters.push({ name: TR181_PATHS.AP_SECURITY_PASS(idx), value: settings.password });
    }
    if (settings.muMimoEnabled !== undefined) {
      parameters.push({ name: TR181_PATHS.AP_MU_MIMO(idx), value: settings.muMimoEnabled });
    }
    if (settings.apIsolationEnabled !== undefined) {
      parameters.push({ name: TR181_PATHS.AP_ISOLATION(idx), value: settings.apIsolationEnabled });
    }
    return parameters;
  }

  /**
   * Parse TR-181 com fallback TR-098.
   * Reaproveita lógica de wifi-config.service.ts:getWifiSettings (linhas 283-350)
   * com getFlat, TR-181 bands e fallback TR-098.
   */
  parseDevice(device: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};

    // 1. Tentar mapear TR-181
    const tr181Bands: RadioBand[] = ['2.4GHz', '5GHz'];
    tr181Bands.forEach((band, index) => {
      const idx = (index + 1).toString();
      const hasRadio = device[`Device.WiFi.Radio.${idx}.Enable`] !== undefined;

      if (hasRadio) {
        const radio = getFlat(device, `Device.WiFi.Radio.${idx}`);
        const ssid = getFlat(device, `Device.WiFi.SSID.${idx}`);
        const ap = getFlat(device, `Device.WiFi.AccessPoint.${idx}`);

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
          },
        };
      }
    });

    // 2. Fallback para TR-098 se nada foi encontrado em TR-181
    if (Object.keys(result).length === 0) {
      const wlanPrefix = 'InternetGatewayDevice.LANDevice.1.WLANConfiguration';
      const wlanKeys = Object.keys(device).filter((k) => k.startsWith(wlanPrefix));
      const instanceIds = [
        ...new Set(wlanKeys.map((k) => k.split('.')[4]).filter((x) => !isNaN(Number(x)))),
      ];

      for (const instanceId of instanceIds) {
        const wlan = getFlat(device, `${wlanPrefix}.${instanceId}`);
        if (!wlan) continue;
        const channel = wlan?.Channel?._value;
        const band: RadioBand = channel && channel > 14 ? '5GHz' : '2.4GHz';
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
            securityMode: mapTR098Security(
              wlan?.BeaconType?._value,
              wlan?.IEEE11iEncryptionModes?._value,
            ),
            password: '********',
          },
        };
      }
    }

    return result;
  }
}

// ---------------------------------------------------------------------------
// TR-098 Strategy (InternetGatewayDevice.LANDevice.1.WLANConfiguration.*)
// ---------------------------------------------------------------------------

@injectable()
export class Tr098Strategy implements WifiStrategy {
  readonly modelName = 'TR-098' as const;

  buildRadioParameters(settings: WifiRadioSettings): ParameterValue[] {
    const basePath = `InternetGatewayDevice.LANDevice.1.WLANConfiguration.${settings.radioIndex}`;
    const parameters: ParameterValue[] = [];
    parameters.push({ name: `${basePath}.Enable`, value: settings.enable });
    parameters.push({ name: `${basePath}.AutoChannelEnable`, value: settings.autoChannel });
    if (!settings.autoChannel && settings.channel) {
      parameters.push({ name: `${basePath}.Channel`, value: settings.channel });
    }
    return parameters;
  }

  buildAccessPointParameters(settings: WifiAccessPointSettings): ParameterValue[] {
    const basePath = `InternetGatewayDevice.LANDevice.1.WLANConfiguration.${settings.apIndex}`;
    const parameters: ParameterValue[] = [];
    parameters.push({ name: `${basePath}.SSID`, value: settings.ssid });
    parameters.push({
      name: `${basePath}.SSIDAdvertisementEnabled`,
      value: settings.ssidAdvertisementEnabled,
    });
    if (settings.password) {
      parameters.push({ name: `${basePath}.KeyPassphrase`, value: settings.password });
    }
    return parameters;
  }

  /**
   * Parse TR-098 com fallback TR-181 (vice versa do Tr181Strategy).
   * Mesma lógica de getFlat mas prioriza legacy; se vazio, tenta TR-181.
   */
  parseDevice(device: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};

    // 1. Tentar mapear TR-098 primeiro (prioridade legacy)
    const wlanPrefix = 'InternetGatewayDevice.LANDevice.1.WLANConfiguration';
    const wlanKeys = Object.keys(device).filter((k) => k.startsWith(wlanPrefix));
    const instanceIds = [
      ...new Set(wlanKeys.map((k) => k.split('.')[4]).filter((x) => !isNaN(Number(x)))),
    ];

    for (const instanceId of instanceIds) {
      const wlan = getFlat(device, `${wlanPrefix}.${instanceId}`);
      if (!wlan) continue;
      const channel = wlan?.Channel?._value;
      const band: RadioBand = channel && channel > 14 ? '5GHz' : '2.4GHz';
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
          securityMode: mapTR098Security(
            wlan?.BeaconType?._value,
            wlan?.IEEE11iEncryptionModes?._value,
          ),
          password: '********',
        },
      };
    }

    // 2. Fallback para TR-181 se nada foi encontrado em TR-098
    if (Object.keys(result).length === 0) {
      const tr181Bands: RadioBand[] = ['2.4GHz', '5GHz'];
      tr181Bands.forEach((band, index) => {
        const idx = (index + 1).toString();
        const hasRadio = device[`Device.WiFi.Radio.${idx}.Enable`] !== undefined;

        if (hasRadio) {
          const radio = getFlat(device, `Device.WiFi.Radio.${idx}`);
          const ssid = getFlat(device, `Device.WiFi.SSID.${idx}`);
          const ap = getFlat(device, `Device.WiFi.AccessPoint.${idx}`);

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
            },
          };
        }
      });
    }

    return result;
  }
}
