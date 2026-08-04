export interface ICpeBackup {
  _id: string;
  deviceId: string;
  serialNumber: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number;
  triggerType: 'MANUAL' | 'SCHEDULED';
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  requestedBy: string;
  createdAt: string;
  completedAt?: string;
}
