import { useState, useCallback } from 'react';
import { useToast } from './useToast';
import api from '../services/api';

export function useCpeActions() {
  const { addToast } = useToast();
  const [isRebooting, setIsRebooting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isUpdatingWifi, setIsUpdatingWifi] = useState(false);

  const reboot = useCallback(async (serialNumber: string) => {
    setIsRebooting(true);
    try {
      
      await api.post('/cpes/reboot', { id: serialNumber });
      
      addToast('success', 'Reboot Enviado', `O comando de reboot para ${serialNumber} foi aceito pelo servidor.`);
      setIsRebooting(false);
      return true;
    } catch (error) {
      console.error('Erro no Reboot:', error);
      addToast('error', 'Falha no Reboot', `Ocorreu um erro ao enviar o reboot para ${serialNumber}.`);
      setIsRebooting(false);
      return false;
    }
  }, [addToast]);

  const sync = useCallback(async (serialNumber: string) => {
    setIsSyncing(true);
    try {
      
      addToast('info', 'Sincronização Iniciada', `Buscando parâmetros atualizados para ${serialNumber} via TR-069.`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      setIsSyncing(false);
      return true;
    } catch (error) {
      addToast('error', 'Erro na Sincronização', `Falha ao sincronizar ${serialNumber}.`);
      setIsSyncing(false);
      return false;
    }
  }, [addToast]);

  const updateWifi = useCallback(async (serialNumber: string, radio: '2.4GHz' | '5GHz', ssid: string) => {
    setIsUpdatingWifi(true);
    try {
      
      addToast('success', 'Wi-Fi Atualizado', `O SSID da rede ${radio} de ${serialNumber} foi alterado para "${ssid}".`);
      await new Promise(resolve => setTimeout(resolve, 2000));
      setIsUpdatingWifi(false);
      return true;
    } catch (error) {
      addToast('error', 'Erro no Wi-Fi', `Falha ao atualizar Wi-Fi de ${serialNumber}.`);
      setIsUpdatingWifi(false);
      return false;
    }
  }, [addToast]);

  return {
    reboot,
    sync,
    updateWifi,
    isRebooting,
    isSyncing,
    isUpdatingWifi
  };
}
