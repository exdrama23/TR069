import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import type { ICpe } from '../types/cpe.types';

export function useCpeList() {
  return useQuery({
    queryKey: ['cpes'],
    queryFn: async () => {
      const response = await api.get<ICpe[]>('/cpes');
      return response.data;
    },
  });
}

export function useCpeDetail(id: string) {
  return useQuery({
    queryKey: ['cpe', id],
    queryFn: async () => {
      const response = await api.get<ICpe>(`/cpes/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}
