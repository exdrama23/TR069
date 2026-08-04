export interface IWifiConfig {
  ssid: string;
  channel: number;
  clients: number;
  security?: string;
  enabled: boolean;
}

export interface ICpe {
  id: string;
  serialNumber: string;
  modelName: string;
  productClass: string;
  hardwareVersion: string;
  softwareVersion: string;
  status: 'Online' | 'Offline' | 'Warning';
  uptime: number; 
  lastInform: string;
  opticalSignal: number;
  ipAddress: string;
  pppoeUser: string;
  macAddress: string;
  cpuUsage: number; 
  memUsage: number; 
  latency: number;
  packetLoss: number;
  trafficRx: number;
  trafficTx: number;
  wifi24: IWifiConfig;
  wifi5: IWifiConfig;
}

export interface IAuditLog {
  id: string;
  cpeId: string;
  cpeSerialNumber: string;
  action: string;
  user: string;
  timestamp: string;
  status: 'Sucesso' | 'Falha';
  details: string;
}

export interface ISystemStats {
  online: number;
  offline: number;
  total: number;
  signalAlerts: number;
}
