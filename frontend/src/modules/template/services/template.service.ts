import { api } from '../../../shared';
import type { ICpeTemplate } from '../types';

const templateService = {
  list: () =>
    api.get<ICpeTemplate[]>('/templates'),

  create: (data: Omit<ICpeTemplate, '_id' | 'createdAt' | 'updatedAt'>) =>
    api.post<ICpeTemplate>('/templates', data),

  update: (id: string, data: Partial<ICpeTemplate>) =>
    api.put<ICpeTemplate>(`/templates/${id}`, data),

  delete: (id: string) =>
    api.delete(`/templates/${id}`),

  apply: (templateId: string, deviceIds: string[], variables: Record<string, string>) =>
    api.post('/templates/apply', { templateId, deviceIds, variables }),
};

export default templateService;
