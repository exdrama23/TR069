import { useState, useCallback } from 'react';
import { useToast } from '../../../hooks/useToast';
import { api } from '../../../shared';

export function useCpeActions() {
  const { addToast } = useToast();
  const [isRebooting, setIsRebooting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isUpdatingWifi, setIsUpdatingWifi] = useState(false);

  const reboot = useCallback(async (id: string) => {
    setIsRebooting(true);
    try {
      const response = await api.post(`/cpes/${id}/reboot`);
      const { detail } = response.data;
      
      addToast('success', 'Reboot Enviado', `O comando foi aceito (${detail}).`);
      setIsRebooting(false);
      return true;
    } catch (error) {
      console.error('Erro no Reboot:', error);
      addToast('error', 'Falha no Reboot', `Ocorreu um erro ao enviar o reboot.`);
      setIsRebooting(false);
      return false;
    }
  }, [addToast]);

  const sync = useCallback(async (id: string) => {
    setIsSyncing(true);
    try {
      await api.post(`/cpes/${id}/sync`);
      addToast('success', 'Sincronização Iniciada', `Tarefa enviada para o equipamento.`);
      setIsSyncing(false);
      return true;
    } catch (error) {
      console.error('Erro na Sincronização:', error);
      addToast('error', 'Erro na Sincronização', `Falha ao sincronizar o dispositivo.`);
      setIsSyncing(false);
      return false;
    }
  }, [addToast]);

  const updateWifi = useCallback(async (id: string, radio: '2.4GHz' | '5GHz', ssid: string) => {
    setIsUpdatingWifi(true);
    try {
      const response = await api.post(`/cpes/${id}/wifi`, { radio, ssid });
      const { detail } = response.data;
      addToast('success', 'Wi-Fi Atualizado', `SSID alterado (${detail || 'Sucesso'}).`);
      setIsUpdatingWifi(false);
      return true;
    } catch (error) {
      console.error('Erro no Wi-Fi:', error);
      addToast('error', 'Erro no Wi-Fi', `Falha ao atualizar Wi-Fi.`);
      setIsUpdatingWifi(false);
      return false;
    }
  }, [addToast]);

  const updatePassword = useCallback(async (id: string, radio: '2.4GHz' | '5GHz', password: string) => {
    setIsUpdatingWifi(true);
    try {
      const response = await api.post(`/cpes/${id}/wifi/password`, { radio, password });
      const { detail } = response.data;
      addToast('success', 'Senha Atualizada', `Senha alterada (${detail || 'Sucesso'}).`);
      setIsUpdatingWifi(false);
      return true;
    } catch (error) {
      console.error('Erro na Senha:', error);
      addToast('error', 'Erro na Senha', `Falha ao atualizar senha.`);
      setIsUpdatingWifi(false);
      return false;
    }
  }, [addToast]);

  const updateChannel = useCallback(async (id: string, radio: '2.4GHz' | '5GHz', channel: string) => {
    setIsUpdatingWifi(true);
    try {
      const response = await api.post(`/cpes/${id}/wifi/channel`, { radio, channel });
      const { detail } = response.data;
      addToast('success', 'Canal Atualizado', `Canal alterado (${detail || 'Sucesso'}).`);
      setIsUpdatingWifi(false);
      return true;
    } catch (error) {
      console.error('Erro no Canal:', error);
      addToast('error', 'Erro no Canal', `Falha ao atualizar canal.`);
      setIsUpdatingWifi(false);
      return false;
    }
  }, [addToast]);

  return {
    reboot,
    sync,
    updateWifi,
    updatePassword,
    updateChannel,
    isRebooting,
    isSyncing,
    isUpdatingWifi
  };
}

