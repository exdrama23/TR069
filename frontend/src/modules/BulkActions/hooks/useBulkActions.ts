import { useState, useEffect } from 'react';
import api from '../../../services/api';
import { MessageType, MessageTemplate } from '../../../types/messageTemplates.types';
import { messageTemplateService } from '../../../services/messageTemplateService';

export function useBulkActions() {
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [actions, setActions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [actionName, setActionName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMessageType, setSelectedMessageType] = useState<MessageType>('Set');
  const [availableTemplates, setAvailableTemplates] = useState<MessageTemplate[]>(messageTemplateService.getTemplatesByType('Set'));
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('def-usp-set');
  const [payload, setPayload] = useState(availableTemplates[0]?.payload || '');

  const [startDate, setStartDate] = useState('27/04/2026 09:59');
  const [endDate, setEndDate] = useState('27/04/2026 10:59');
  const [isStartDatePickerOpen, setIsStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setIsEndDatePickerOpen] = useState(false);
  const [selectedDevices, setSelectedDevices] = useState<number[]>([]);

  const fetchActions = async () => {
    try {
      setIsLoading(true);
      const { data } = await api.get('/bulk-actions');
      setActions(data);
    } catch (error) {
      console.error('Erro ao buscar ações em massa:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActions();
  }, []);

  const handleMessageTypeChange = (type: MessageType) => {
    setSelectedMessageType(type);
    const templates = messageTemplateService.getTemplatesByType(type);
    setAvailableTemplates(templates);
    if (templates.length > 0) {
      setSelectedTemplateId(templates[0].id);
      setPayload(templates[0].payload);
    }
  };

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const template = availableTemplates.find(t => t.id === id);
    if (template) setPayload(template.payload);
  };

  const toggleDevice = (id: number) => {
    setSelectedDevices(prev => prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]);
  };

  const handleFinalize = async () => {
    try {
      const newActionData = {
        name: actionName,
        description: description,
        type: selectedMessageType,
        devicesCount: selectedDevices.length,
        start: startDate,
        end: endDate,
        payload: payload,
        deviceIds: selectedDevices
      };
      
      await api.post('/bulk-actions', newActionData);
      await fetchActions();
      
      setIsCreating(false);
      setShowConfirmModal(false);
      setCurrentStep(0);
      setActionName('');
      setDescription('');
      setSelectedDevices([]);
    } catch (error) {
      console.error('Erro ao salvar ação em massa:', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/bulk-actions/${id}`);
      await fetchActions();
    } catch (error) {
      console.error('Erro ao excluir ação em massa:', error);
    }
  };

  return {
    state: {
      isCreating, setIsCreating,
      currentStep, setCurrentStep,
      actions, setActions,
      isLoading,
      showConfirmModal, setShowConfirmModal,
      actionName, setActionName,
      description, setDescription,
      selectedMessageType, setSelectedMessageType,
      availableTemplates, setAvailableTemplates,
      selectedTemplateId, setSelectedTemplateId,
      payload, setPayload,
      startDate, setStartDate,
      endDate, setEndDate,
      isStartDatePickerOpen, setIsStartDatePickerOpen,
      isEndDatePickerOpen, setIsEndDatePickerOpen,
      selectedDevices, setSelectedDevices,
    },
    handlers: {
      handleMessageTypeChange,
      handleTemplateChange,
      toggleDevice,
      handleFinalize,
      handleDelete,
      fetchActions
    }
  };
}
