export interface AuditLogItem {
  id?: string;
  _id?: string;
  timestamp: string;
  deviceId: string;
  serialNumber?: string;
  action: string;
  details?: string;
  user: string;
}
