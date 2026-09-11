import { useState, useMemo, useEffect } from 'react';
import api from '../../../shared/services';
import { ViewState, AutomationTemplate } from '../types';
import { MessageType, TemplateLanguage } from '../../message-template/types';

export function useAutomations() {
  const [currentView, setCurrentView] = useState<ViewState>('list');
  const [templates, setTemplates] = useState<AutomationTemplate[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [name, setName] = useState('');
  const [type, setType] = useState<MessageType>('Set');
  const [payload, setPayload] = useState('');
  const [language, setLanguage] = useState<TemplateLanguage>('json');
  const [originalData, setOriginalData] = useState<Partial<AutomationTemplate> | null>(null);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);

  const fetchTemplates = async () => {
    try {
      const response = await api.get('/message-templates');
      setTemplates(response.data);
    } catch (error) {
      console.error('Erro ao buscar templates:', error);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const isChanged = useMemo(() => {
    if (!originalData && (currentView === 'new' || currentView === 'edit-preset')) return name !== '' || payload !== '';
    if (!originalData) return false;
    return name !== originalData.name || type !== originalData.type || payload !== originalData.payload || language !== originalData.language;
  }, [name, type, payload, language, originalData, currentView]);

  const handleSave = async () => {
    if (!name || !payload || !isChanged) return;
    try {
      const isUSP = ['Set', 'Delete', 'Add', 'Operate', 'Get', 'Get Supported DM', 'Get Instances'].includes(type);
      const templateData = {
        name,
        type,
        protocol: isUSP ? 'USP' : 'CWMP',
        payload,
        isDefault: false,
        language
      };
      
      if (editingTemplateId) {
        await api.put(`/message-templates/${editingTemplateId}`, templateData);
      } else {
        await api.post('/message-templates', templateData);
      }
      
      await fetchTemplates();
      setCurrentView('list');
      resetForm();
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const handleDelete = async () => {
    if (!templateToDelete) return;
    try {
      await api.delete(`/message-templates/${templateToDelete}`);
      await fetchTemplates();
      setShowDeleteModal(false);
      setTemplateToDelete(null);
    } catch (error) {
      console.error('Erro ao excluir:', error);
    }
  };

  const resetForm = () => {
    setName('');
    setType('Set');
    setPayload('');
    setLanguage('json');
    setEditingTemplateId(null);
    setOriginalData(null);
  };

  return {
    state: {
      currentView, setCurrentView,
      templates, setTemplates,
      searchTerm, setSearchTerm,
      name, setName,
      type, setType,
      payload, setPayload,
      language, setLanguage,
      isChanged,
      showDeleteModal, setShowDeleteModal,
      templateToDelete, setTemplateToDelete,
      editingTemplateId, setEditingTemplateId,
      originalData, setOriginalData
    },
    handlers: {
      fetchTemplates,
      handleSave,
      handleDelete,
      resetForm
    }
  };
}

