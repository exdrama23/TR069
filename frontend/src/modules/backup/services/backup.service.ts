import { api } from '../../../shared';
import type { ICpeBackup } from '../types';

const backupService = {
  listByDevice: (deviceId: string) =>
    api.get<ICpeBackup[]>(`/backups/device/${deviceId}`),

  request: (deviceId: string) =>
    api.post<ICpeBackup>('/backups/request', { deviceId }),

  massBackup: (deviceIds: string[]) =>
    api.post<ICpeBackup[]>('/backups/mass-backup', { deviceIds }),

  getDownloadUrl: (id: string) =>
    api.get<{ url: string }>(`/backups/download-url/${id}`),

  restore: (id: string) =>
    api.post(`/backups/restore/${id}`),
};

export default backupService;
