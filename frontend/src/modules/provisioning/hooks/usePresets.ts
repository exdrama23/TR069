import { useState, useCallback, useEffect } from 'react';
import provisioningService from '../services/provisioning.service';
import type { IProvisioningPreset } from '../types';

export function usePresets() {
  const [presets, setPresets] = useState<IProvisioningPreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPreset, setEditingPreset] = useState<IProvisioningPreset | null>(null);

  const fetchPresets = useCallback(async () => {
    setLoading(true);
    try {
      const response = await provisioningService.list();
      setPresets(response.data);
    } catch (error) {
      console.error('Erro ao buscar presets:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPresets();
  }, [fetchPresets]);

  const createPreset = useCallback(async (data: Omit<IProvisioningPreset, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await provisioningService.create(data);
      await fetchPresets();
      setShowCreateModal(false);
    } catch (error) {
      console.error('Erro ao criar preset:', error);
      throw error;
    }
  }, [fetchPresets]);

  const togglePreset = useCallback(async (id: string) => {
    try {
      await provisioningService.toggle(id);
      await fetchPresets();
    } catch (error) {
      console.error('Erro ao alternar preset:', error);
      throw error;
    }
  }, [fetchPresets]);

  const deletePreset = useCallback(async (id: string) => {
    try {
      await provisioningService.delete(id);
      await fetchPresets();
    } catch (error) {
      console.error('Erro ao excluir preset:', error);
      throw error;
    }
  }, [fetchPresets]);

  const filteredPresets = presets.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return {
    presets: filteredPresets,
    loading,
    searchTerm,
    setSearchTerm,
    showCreateModal,
    setShowCreateModal,
    editingPreset,
    setEditingPreset,
    fetchPresets,
    createPreset,
    togglePreset,
    deletePreset,
  };
}
