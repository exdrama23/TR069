import { useState, useEffect } from 'react';
import api from '../../../shared/services';
import { AuditLogItem } from '../types';

export function useAudit() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const response = await api.get<AuditLogItem[] | { items?: AuditLogItem[] }>('/audit');
      const items = Array.isArray(response.data) ? response.data : response.data.items || [];
      // Normaliza para garantir que exista `id` (usa `_id` quando presente)
      const normalized = items.map((item, idx) => ({
        ...item,
        id: item.id ?? (item as AuditLogItem & { _id?: string })._id ?? `audit-${idx}`
      }));
      setLogs(normalized as AuditLogItem[]);
    } catch (error) {
      console.error('Erro ao buscar logs:', error);
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.deviceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.serialNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.details || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return {
    state: {
      logs, setLogs,
      searchTerm, setSearchTerm,
      isLoading, setIsLoading,
      selectedLog, setSelectedLog,
      filteredLogs
    },
    handlers: {
      fetchLogs
    }
  };
}

