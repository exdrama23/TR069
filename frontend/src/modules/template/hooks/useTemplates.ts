import { useState, useCallback, useEffect } from 'react';
import templateService from '../services/template.service';
import type { ICpeTemplate } from '../types';

export function useTemplates() {
  const [templates, setTemplates] = useState<ICpeTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ICpeTemplate | null>(null);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const response = await templateService.list();
      setTemplates(response.data);
    } catch (error) {
      console.error('Erro ao buscar templates:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const createTemplate = useCallback(async (data: Omit<ICpeTemplate, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await templateService.create(data);
      await fetchTemplates();
      setShowCreateModal(false);
    } catch (error) {
      console.error('Erro ao criar template:', error);
      throw error;
    }
  }, [fetchTemplates]);

  const updateTemplate = useCallback(async (id: string, data: Partial<ICpeTemplate>) => {
    try {
      await templateService.update(id, data);
      await fetchTemplates();
      setShowCreateModal(false);
      setEditingTemplate(null);
    } catch (error) {
      console.error('Erro ao atualizar template:', error);
      throw error;
    }
  }, [fetchTemplates]);

  const deleteTemplate = useCallback(async (id: string) => {
    try {
      await templateService.delete(id);
      await fetchTemplates();
    } catch (error) {
      console.error('Erro ao excluir template:', error);
      throw error;
    }
  }, [fetchTemplates]);

  const applyTemplate = useCallback(async (templateId: string, deviceIds: string[], variables: Record<string, string>) => {
    try {
      await templateService.apply(templateId, deviceIds, variables);
      setShowApplyModal(false);
    } catch (error) {
      console.error('Erro ao aplicar template:', error);
      throw error;
    }
  }, []);

  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t.targetVendor && t.targetVendor.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return {
    templates: filteredTemplates,
    loading,
    searchTerm,
    setSearchTerm,
    showCreateModal,
    setShowCreateModal,
    showApplyModal,
    setShowApplyModal,
    editingTemplate,
    setEditingTemplate,
    fetchTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    applyTemplate,
  };
}
