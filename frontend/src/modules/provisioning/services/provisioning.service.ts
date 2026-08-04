import { api } from '../../../shared';
import type { IProvisioningPreset } from '../types';

const provisioningService = {
  list: () =>
    api.get<IProvisioningPreset[]>('/automations'),

  create: (data: Omit<IProvisioningPreset, '_id' | 'createdAt' | 'updatedAt'>) =>
    api.post<IProvisioningPreset>('/automations', data),

  toggle: (id: string) =>
    api.patch<IProvisioningPreset>(`/automations/${id}/toggle`),

  delete: (id: string) =>
    api.delete(`/automations/${id}`),
};

export default provisioningService;
