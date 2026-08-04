/**
 * Wi-Fi Service (Frontend)
 * 
 * Serviço para buscar e atualizar configurações de Wi-Fi.
 * Em ambiente de teste/desenvolvimento, retorna dados mockados.
 */

import { api } from '../../../shared';

export interface WifiBandData {
  radioSettings: {
    enable: boolean;
    autoChannel: boolean;
    channel?: number;
    bandwidth: string;
    transmitPower: number;
  };
  accessPointSettings: {
    ssid: string;
    ssidAdvertisementEnabled: boolean;
    securityMode: string;
    password?: string;
    muMimoEnabled?: boolean;
    apIsolationEnabled?: boolean;
  };
}

// Dados mockados para desenvolvimento/testes
const MOCK_WIFI_DATA: Record<string, { band_2_4ghz: WifiBandData; band_5ghz: WifiBandData }> = {
  'device-001': {
    band_2_4ghz: {
      radioSettings: {
        enable: true,
        autoChannel: false,
        channel: 6,
        bandwidth: '20MHz',
        transmitPower: 100,
      },
      accessPointSettings: {
        ssid: 'CASA_100_2G',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2-Personal',
        password: '********',
        muMimoEnabled: false,
        apIsolationEnabled: false,
      },
    },
    band_5ghz: {
      radioSettings: {
        enable: true,
        autoChannel: false,
        channel: 36,
        bandwidth: '80MHz',
        transmitPower: 100,
      },
      accessPointSettings: {
        ssid: 'CASA_100_5G',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2/WPA3-Personal',
        password: '********',
        muMimoEnabled: true,
        apIsolationEnabled: false,
      },
    },
  },
  'device-002': {
    band_2_4ghz: {
      radioSettings: {
        enable: true,
        autoChannel: true,
        channel: 11,
        bandwidth: '20MHz',
        transmitPower: 100,
      },
      accessPointSettings: {
        ssid: 'WIFI_MARIA',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2-Personal',
        password: '********',
        muMimoEnabled: false,
        apIsolationEnabled: false,
      },
    },
    band_5ghz: {
      radioSettings: {
        enable: true,
        autoChannel: true,
        channel: 44,
        bandwidth: '80MHz',
        transmitPower: 100,
      },
      accessPointSettings: {
        ssid: 'WIFI_MARIA_5G',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2/WPA3-Personal',
        password: '********',
        muMimoEnabled: true,
        apIsolationEnabled: false,
      },
    },
  },
  'device-003': {
    band_2_4ghz: {
      radioSettings: {
        enable: true,
        autoChannel: false,
        channel: 1,
        bandwidth: '20MHz',
        transmitPower: 100,
      },
      accessPointSettings: {
        ssid: 'TPLINK_TESTE',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2-Personal',
        password: '********',
        muMimoEnabled: false,
        apIsolationEnabled: false,
      },
    },
    band_5ghz: {
      radioSettings: {
        enable: true,
        autoChannel: false,
        channel: 149,
        bandwidth: '80MHz',
        transmitPower: 100,
      },
      accessPointSettings: {
        ssid: 'TPLINK_TESTE_5G',
        ssidAdvertisementEnabled: true,
        securityMode: 'WPA2/WPA3-Personal',
        password: '********',
        muMimoEnabled: true,
        apIsolationEnabled: false,
      },
    },
  },
};

/**
 * Verifica se está em ambiente de desenvolvimento/teste
 */
const isDevelopment = () => {
  return import.meta.env.MODE === 'development' || 
         import.meta.env.VITE_ENV === 'development' ||
         !import.meta.env.VITE_API_URL?.startsWith('http');
};

/**
 * Busca dados de Wi-Fi de um dispositivo
 */
const getWifiData = async (deviceId: string): Promise<Record<string, WifiBandData>> => {
  try {
    // Em desenvolvimento, retorna dados mockados
    if (isDevelopment() && MOCK_WIFI_DATA[deviceId]) {
      return {
        '2.4GHz': MOCK_WIFI_DATA[deviceId].band_2_4ghz,
        '5GHz': MOCK_WIFI_DATA[deviceId].band_5ghz,
      };
    }

    // Em produção, faz requisição ao backend
    const response = await api.get(`/cpes/${deviceId}/wifi`);
    return response.data;
  } catch (error: unknown) {
    console.error('Failed to fetch Wi-Fi data:', error);
    
    // Fallback para dados mockados em caso de erro
    if (MOCK_WIFI_DATA[deviceId]) {
      console.warn('Using mock data for device:', deviceId);
      return {
        '2.4GHz': MOCK_WIFI_DATA[deviceId].band_2_4ghz,
        '5GHz': MOCK_WIFI_DATA[deviceId].band_5ghz,
      };
    }

    return {};
  }
};

export const wifiService = {
  getWifiSettings: getWifiData,
  getWifiData,

  updateWifiSettings: async (deviceId: string, band: string, settings: WifiBandData) => {
    if (isDevelopment()) {
      console.log(`[MOCK] updateWifiSettings for ${deviceId}/${band}:`, settings);
      await new Promise(r => setTimeout(r, 500));
      return {
        jobId: `mock-job-${Date.now()}`,
        status: 'accepted',
        message: `(Mock) ${band} configuration enqueued`,
      };
    }
    const response = await api.post(`/cpes/${deviceId}/wifi/${band}`, settings);
    return response.data;
  },

  getJobStatus: async (deviceId: string, jobId: string) => {
    if (isDevelopment() && jobId.startsWith('mock-job-')) {
      await new Promise(r => setTimeout(r, 300));
      return {
        status: 'completed',
        result: { message: '(Mock) Wi-Fi reconfigured successfully' },
        error: null,
      };
    }
    const response = await api.get(`/cpes/${deviceId}/wifi/job/${jobId}`);
    return response.data;
  }
};

