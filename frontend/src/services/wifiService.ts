/**
 * Wi-Fi Service (Frontend)
 * 
 * Serviço para buscar e atualizar configurações de Wi-Fi.
 * Em ambiente de teste/desenvolvimento, retorna dados mockados.
 */

import api from './api';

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

interface DeviceWifiData {
  band_2_4ghz: WifiBandData;
  band_5ghz: WifiBandData;
}

// Dados mockados para desenvolvimento/testes
const MOCK_WIFI_DATA: Record<string, DeviceWifiData> = {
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
        password: '••••••••',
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
        password: '••••••••',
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
        password: '••••••••',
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
        password: '••••••••',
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
        password: '••••••••',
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
        password: '••••••••',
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
  return process.env.NODE_ENV === 'development' || 
         import.meta.env.VITE_ENV === 'development' ||
         !import.meta.env.VITE_API_URL?.startsWith('http');
};

/**
 * Busca dados de Wi-Fi de um dispositivo
 */
const getWifiData = async (deviceId: string): Promise<any> => {
  try {
    // Em desenvolvimento, retorna dados mockados
    if (isDevelopment() && MOCK_WIFI_DATA[deviceId]) {
      return {
        '2.4GHz': MOCK_WIFI_DATA[deviceId].band_2_4ghz,
        '5GHz': MOCK_WIFI_DATA[deviceId].band_5ghz,
      };
    }

    // Em produção, faz requisição ao backend
    const response = await api.get(`/devices/${deviceId}/wifi`);
    return response.data;
  } catch (error: any) {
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

/**
 * Aplica configuração de rádio (2.4GHz ou 5GHz)
 */
const configureRadio = async (
  deviceId: string,
  band: '2.4GHz' | '5GHz',
  radioSettings: any
) => {
  try {
    // Em desenvolvimento, simula envio
    if (isDevelopment()) {
      console.log(`[MOCK] Applying radio config for ${band}:`, radioSettings);
      return {
        taskId: `mock-task-${Date.now()}`,
        status: 'pending',
        message: `(Mock) ${band} configuration enqueued`,
      };
    }

    const response = await api.post(`/devices/${deviceId}/wifi/radio`, {
      radioSettings: {
        radioIndex: band === '2.4GHz' ? '1' : '2',
        band,
        ...radioSettings,
      },
    });

    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.error || 'Failed to configure radio');
  }
};

/**
 * Aplica configuração de Access Point (SSID + Segurança)
 */
const configureAccessPoint = async (
  deviceId: string,
  band: '2.4GHz' | '5GHz',
  accessPointSettings: any
) => {
  try {
    // Em desenvolvimento, simula envio
    if (isDevelopment()) {
      console.log(`[MOCK] Applying AP config for ${band}:`, accessPointSettings);
      return {
        taskId: `mock-task-${Date.now()}`,
        status: 'pending',
        message: `(Mock) Access Point configuration enqueued`,
      };
    }

    const response = await api.post(`/devices/${deviceId}/wifi/ap`, {
      accessPointSettings: {
        apIndex: band === '2.4GHz' ? '1' : '2',
        ...accessPointSettings,
      },
    });

    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.error || 'Failed to configure access point');
  }
};

/**
 * Muda a senha de Wi-Fi
 */
const changePassword = async (
  deviceId: string,
  band: '2.4GHz' | '5GHz',
  newPassword: string
) => {
  try {
    // Em desenvolvimento, simula envio
    if (isDevelopment()) {
      console.log(`[MOCK] Changing password for ${band}`);
      return {
        taskId: `mock-task-${Date.now()}`,
        status: 'pending',
        message: '(Mock) Password change enqueued',
      };
    }

    const response = await api.post(`/devices/${deviceId}/wifi/password`, {
      apIndex: band === '2.4GHz' ? '1' : '2',
      newPassword,
    });

    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.error || 'Failed to change password');
  }
};

/**
 * Verifica o status de uma tarefa de Wi-Fi
 */
const getTaskStatus = async (deviceId: string, taskId: string) => {
  try {
    // Em desenvolvimento, retorna sucesso imediatamente
    if (isDevelopment()) {
      console.log(`[MOCK] Task status for ${taskId}`);
      return {
        taskId,
        status: 'completed',
        errorMessage: null,
      };
    }

    const response = await api.get(`/devices/${deviceId}/wifi/task/${taskId}`);
    return response.data;
  } catch (error: any) {
    console.error('Failed to get task status:', error);
    return null;
  }
};

export const wifiService = {
  getWifiSettings: getWifiData,
  getWifiData,
  configureRadio,
  configureAccessPoint,
  changePassword,
  getTaskStatus,
  
  // Métodos legados para compatibilidade
  updateWifiSettings: async (deviceId: string, band: string, settings: any) => {
    const response = await api.post(`/devices/${deviceId}/wifi/${band}`, settings);
    return response.data;
  },

  getJobStatus: async (deviceId: string, jobId: string) => {
    const response = await api.get(`/devices/${deviceId}/wifi/job/${jobId}`);
    return response.data;
  }
};
