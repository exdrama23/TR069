import { TR181_PATHS } from "../types/wifi.types";
import type { WifiRadioSettings, WifiAccessPointSettings } from "../types/wifi.types";

export interface ParameterValue {
    name: string;
    value: unknown;
}

export interface BuildParamsInput {
    radioSettings?: WifiRadioSettings;
    accessPointSettings?: WifiAccessPointSettings;
    isTr181?: boolean; // quando undefined, assume TR-181 (service path); worker passa true/false após detectar device
}

/**
 * Constrói lista de parâmetros para GenieACS NBI.
 * Puro, sem I/O — testável isoladamente.
 */
export function buildWifiParameters(input: BuildParamsInput): ParameterValue[] {
    const { radioSettings, accessPointSettings, isTr181 = true } = input;
    const parameters: ParameterValue[] = [];

    if (isTr181) {
        if (radioSettings) {
            const idx = radioSettings.radioIndex;
            parameters.push({
                name: TR181_PATHS.RADIO_ENABLE(idx),
                value: radioSettings.enable,
            });
            parameters.push({
                name: TR181_PATHS.RADIO_AUTO_CHANNEL(idx),
                value: radioSettings.autoChannel,
            });
            parameters.push({
                name: TR181_PATHS.RADIO_BANDWIDTH(idx),
                value: radioSettings.bandwidth,
            });
            parameters.push({
                name: TR181_PATHS.RADIO_TX_POWER(idx),
                value: Math.round(radioSettings.transmitPower),
            });
            if (!radioSettings.autoChannel && radioSettings.channel) {
                parameters.push({
                    name: TR181_PATHS.RADIO_CHANNEL(idx),
                    value: radioSettings.channel,
                });
            }
        }

        if (accessPointSettings) {
            const idx = accessPointSettings.apIndex;
            parameters.push({
                name: TR181_PATHS.SSID_NAME(idx),
                value: accessPointSettings.ssid,
            });
            parameters.push({
                name: TR181_PATHS.AP_SSID_ADV(idx),
                value: accessPointSettings.ssidAdvertisementEnabled,
            });
            parameters.push({
                name: TR181_PATHS.AP_SECURITY_MODE(idx),
                value: accessPointSettings.securityMode,
            });
            if (accessPointSettings.password) {
                parameters.push({
                    name: TR181_PATHS.AP_SECURITY_PASS(idx),
                    value: accessPointSettings.password,
                });
            }
            if (accessPointSettings.muMimoEnabled !== undefined) {
                parameters.push({
                    name: TR181_PATHS.AP_MU_MIMO(idx),
                    value: accessPointSettings.muMimoEnabled,
                });
            }
            if (accessPointSettings.apIsolationEnabled !== undefined) {
                parameters.push({
                    name: TR181_PATHS.AP_ISOLATION(idx),
                    value: accessPointSettings.apIsolationEnabled,
                });
            }
        }
    } else {
        const idx = radioSettings?.radioIndex || accessPointSettings?.apIndex;
        if (!idx) return parameters;
        const basePath = `InternetGatewayDevice.LANDevice.1.WLANConfiguration.${idx}`;

        if (radioSettings) {
            parameters.push({
                name: `${basePath}.Enable`,
                value: radioSettings.enable,
            });
            parameters.push({
                name: `${basePath}.AutoChannelEnable`,
                value: radioSettings.autoChannel,
            });
            if (!radioSettings.autoChannel && radioSettings.channel) {
                parameters.push({
                    name: `${basePath}.Channel`,
                    value: radioSettings.channel,
                });
            }
        }

        if (accessPointSettings) {
            parameters.push({
                name: `${basePath}.SSID`,
                value: accessPointSettings.ssid,
            });
            parameters.push({
                name: `${basePath}.SSIDAdvertisementEnabled`,
                value: accessPointSettings.ssidAdvertisementEnabled,
            });
            if (accessPointSettings.password) {
                parameters.push({
                    name: `${basePath}.KeyPassphrase`,
                    value: accessPointSettings.password,
                });
            }
        }
    }

    return parameters;
}

/**
 * Detecta se device usa TR-181 a partir do payload cru do GenieACS.
 * Worker usa isso após fetchRawDevice.
 */
export function isTr181Device(device: Record<string, unknown>): boolean {
    const root = device.Device as Record<string, unknown> | undefined;
    return !!root?.WiFi;
}
