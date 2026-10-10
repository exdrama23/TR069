/**
 * Wi-Fi Configuration Types (TR-181 Data Model)
 *
 * Mapeamento entre UI e parâmetros TR-069 para roteadores modernos
 * Suporta dual-band (2.4GHz e 5GHz) com foco em Wi-Fi 6 (802.11ax)
 */

export type RadioBand = "2.4GHz" | "5GHz";
export type SecurityMode = "None" | "WPA2-Personal" | "WPA2/WPA3-Personal";
export type Bandwidth = "20MHz" | "40MHz" | "80MHz" | "160MHz";

export interface WifiRadioSettings {
    deviceId: string;
    radioIndex: string; // Geralmente "1" para 2.4GHz, "2" para 5GHz
    band: RadioBand;
    enable: boolean;
    autoChannel: boolean;
    channel?: number; // Obrigatório se autoChannel = false
    bandwidth: Bandwidth;
    transmitPower: number; // 1-100 (porcentagem)
    standards?: string; // Ex: "b,g,n,ax" ou "a,n,ac,ax"
}

export interface WifiAccessPointSettings {
    deviceId: string;
    apIndex: string; // Geralmente "1" para 2.4GHz, "2" para 5GHz
    ssid: string;
    ssidAdvertisementEnabled: boolean;
    securityMode: SecurityMode;
    password?: string; // Obrigatório se securityMode !== 'None'
    muMimoEnabled?: boolean;
    apIsolationEnabled?: boolean;
}

export interface WifiConfigPayload {
    deviceId: string;
    radioSettings: WifiRadioSettings;
    accessPointSettings: WifiAccessPointSettings;
}

export interface WifiTaskResponse {
    taskId: string;
    deviceId: string;
    status: "pending" | "inProgress" | "completed" | "failed";
    timestamp: Date;
    radioIndex: string;
    band: RadioBand;
    appliedChanges: string[]; // Lista de parâmetros alterados
    errorMessage?: string;
}

/**
 * Validações por banda
 */
export const VALID_CHANNELS_2_4GHZ = Array.from({ length: 13 }, (_, i) => i + 1);
export const VALID_CHANNELS_5GHZ = [
    36,
    40,
    44,
    48, // UNII-1
    52,
    56,
    60,
    64, // UNII-2
    100,
    104,
    108,
    112,
    116,
    120,
    124,
    128,
    132,
    136,
    140,
    144, // UNII-2 Extended
    149,
    153,
    157,
    161,
    165,
    169,
    173,
    177, // UNII-3
    180,
    184,
    188,
    192,
    196,
    200,
    204,
    208,
    212,
    216, // UNII-4
];

/**
 * Mapeamento de índices do router para bandas
 * Varia por vendor, mas padrão comum é:
 * - Device.WiFi.Radio.1 = 2.4GHz
 * - Device.WiFi.Radio.2 = 5GHz
 */
export const RADIO_INDEX_MAP = {
    "2.4GHz": "1",
    "5GHz": "2",
} as const;

/**
 * TR-181 Parameter Paths
 */
export const TR181_PATHS = {
    RADIO_ENABLE: (index: string) => `Device.WiFi.Radio.${index}.Enable`,
    RADIO_AUTO_CHANNEL: (index: string) => `Device.WiFi.Radio.${index}.AutoChannelEnable`,
    RADIO_CHANNEL: (index: string) => `Device.WiFi.Radio.${index}.Channel`,
    RADIO_BANDWIDTH: (index: string) => `Device.WiFi.Radio.${index}.OperatingChannelBandwidth`,
    RADIO_TX_POWER: (index: string) => `Device.WiFi.Radio.${index}.TransmitPower`,
    RADIO_STANDARDS: (index: string) => `Device.WiFi.Radio.${index}.SupportedStandards`,

    SSID_NAME: (index: string) => `Device.WiFi.SSID.${index}.SSID`,

    AP_SSID_ADV: (index: string) => `Device.WiFi.AccessPoint.${index}.SSIDAdvertisementEnabled`,
    AP_SECURITY_MODE: (index: string) => `Device.WiFi.AccessPoint.${index}.Security.ModeEnabled`,
    AP_SECURITY_PASS: (index: string) => `Device.WiFi.AccessPoint.${index}.Security.KeyPassphrase`,
    AP_MU_MIMO: (index: string) => `Device.WiFi.AccessPoint.${index}.MUMIMOEnabled`,
    AP_ISOLATION: (index: string) => `Device.WiFi.AccessPoint.${index}.IsolationEnable`,
} as const;
