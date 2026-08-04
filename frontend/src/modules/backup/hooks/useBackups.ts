import { useState, useCallback } from 'react';
import backupService from '../services/backup.service';
import type { ICpeBackup } from '../types';

export function useBackups() {
  const [backups, setBackups] = useState<ICpeBackup[]>([]);
  const [loading, setLoading] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showMassModal, setShowMassModal] = useState(false);

  const fetchBackups = useCallback(async (id: string) => {
    if (!id) return;
    setLoading(true);
    try {
      const response = await backupService.listByDevice(id);
      setBackups(response.data);
    } catch (error) {
      console.error('Erro ao buscar backups:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const requestBackup = useCallback(async (targetDeviceId: string) => {
    try {
      await backupService.request(targetDeviceId);
      await fetchBackups(targetDeviceId);
      setShowRequestModal(false);
    } catch (error) {
      console.error('Erro ao solicitar backup:', error);
      throw error;
    }
  }, [fetchBackups]);

  const massBackup = useCallback(async (deviceIds: string[]) => {
    try {
      await backupService.massBackup(deviceIds);
      if (deviceId) await fetchBackups(deviceId);
      setShowMassModal(false);
    } catch (error) {
      console.error('Erro ao executar backup em massa:', error);
      throw error;
    }
  }, [deviceId, fetchBackups]);

  const downloadBackup = useCallback(async (id: string) => {
    try {
      const response = await backupService.getDownloadUrl(id);
      window.open(response.data.url, '_blank');
    } catch (error) {
      console.error('Erro ao obter URL de download:', error);
    }
  }, []);

  const restoreBackup = useCallback(async (id: string) => {
    try {
      await backupService.restore(id);
    } catch (error) {
      console.error('Erro ao restaurar backup:', error);
      throw error;
    }
  }, []);

  return {
    backups,
    loading,
    deviceId,
    setDeviceId,
    showRequestModal,
    setShowRequestModal,
    showMassModal,
    setShowMassModal,
    fetchBackups,
    requestBackup,
    massBackup,
    downloadBackup,
    restoreBackup,
  };
}
