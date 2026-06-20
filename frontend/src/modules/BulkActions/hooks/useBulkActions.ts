import { useState, useEffect } from 'react';
import api from '../../../services/api';
import { useToast } from '../../../hooks/useToast';
import { MessageType, MessageTemplate } from '../../../types/messageTemplates.types';
import { messageTemplateService } from '../../MessageTemplate/services/messageTemplateService';
import { ICpe } from '../../../types/cpe.types';

export function useBulkActions() {
  const { addToast } = useToast();

  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [actions, setActions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [actionName, setActionName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMessageType, setSelectedMessageType] = useState<MessageType>('Set');
  const [availableTemplates, setAvailableTemplates] = useState<MessageTemplate[]>(messageTemplateService.getTemplatesByType('Set'));
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('def-usp-set');
  const [payload, setPayload] = useState(availableTemplates[0]?.payload || '');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isStartDatePickerOpen, setIsStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setIsEndDatePickerOpen] = useState(false);
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);

  const [devices, setDevices] = useState<ICpe[]>([]);
  const [isLoadingDevices, setIsLoadingDevices] = useState(false);

  const [filterSerial, setFilterSerial] = useState('');
  const [filterApelido, setFilterApelido] = useState('');
  const [filterIp, setFilterIp] = useState('');
  const [filterPppoe, setFilterPppoe] = useState('');
  const [filterFabricante, setFilterFabricante] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const TODAY = new Date();
  const dd = String(TODAY.getDate()).padStart(2, '0');
  const mm = String(TODAY.getMonth() + 1).padStart(2, '0');
  const yyyy = TODAY.getFullYear();
  const hh = String(TODAY.getHours()).padStart(2, '0');
  const min = String(TODAY.getMinutes()).padStart(2, '0');

  const fetchActions = async () => {
    try {
      setIsLoading(true);
      const { data } = await api.get('/bulk-actions');
      setActions(data);
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Erro ao buscar ações em massa';
      addToast('error', 'Erro', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDevices = async () => {
    try {
      setIsLoadingDevices(true);
      const { data } = await api.get('/cpes');
      setDevices(data);
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Erro ao buscar dispositivos';
      addToast('error', 'Erro', msg);
    } finally {
      setIsLoadingDevices(false);
    }
  };

  useEffect(() => {
    fetchActions();
  }, []);

  useEffect(() => {
    if (isCreating) {
      fetchDevices();
    }
  }, [isCreating]);

  const handleMessageTypeChange = (type: MessageType) => {
    setSelectedMessageType(type);
    const templates = messageTemplateService.getTemplatesByType(type);
    setAvailableTemplates(templates);
    if (templates.length > 0) {
      setSelectedTemplateId(templates[0].id);
      setPayload(templates[0].payload);
    } else {
      setSelectedTemplateId('');
      setPayload('');
    }
  };

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const template = availableTemplates.find(t => t.id === id);
    if (template) setPayload(template.payload);
  };

  const toggleDevice = (id: string) => {
    setSelectedDevices(prev => prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]);
  };

  const toggleAllDevices = () => {
    if (selectedDevices.length === filteredDevices.length) {
      setSelectedDevices([]);
    } else {
      setSelectedDevices(filteredDevices.map(d => d.id));
    }
  };

  const clearFilters = () => {
    setFilterSerial('');
    setFilterApelido('');
    setFilterIp('');
    setFilterPppoe('');
    setFilterFabricante('');
    setFilterStatus('');
  };

  const filteredDevices = devices.filter(d => {
    if (filterSerial && !d.serialNumber.toLowerCase().includes(filterSerial.toLowerCase())) return false;
    if (filterApelido && !d.modelName.toLowerCase().includes(filterApelido.toLowerCase())) return false;
    if (filterIp && !(d.ipAddress || '').toLowerCase().includes(filterIp.toLowerCase())) return false;
    if (filterPppoe && !(d.pppoeUser || '').toLowerCase().includes(filterPppoe.toLowerCase())) return false;
    if (filterFabricante && d.modelName !== filterFabricante) return false;
    if (filterStatus && d.status !== filterStatus) return false;
    return true;
  });

  const fabricanteOptions = [...new Set(devices.map(d => d.modelName))];

  const handleFinalize = async () => {
    try {
      setIsSubmitting(true);
      const newActionData = {
        name: actionName,
        description: description,
        type: selectedMessageType,
        devicesCount: selectedDevices.length,
        start: startDate || `${dd}/${mm}/${yyyy} ${hh}:${min}`,
        end: endDate || `${dd}/${mm}/${yyyy} ${hh}:${min}`,
        payload: payload,
        deviceIds: selectedDevices
      };

      await api.post('/bulk-actions', newActionData);
      await fetchActions();

      addToast('success', 'Sucesso', `Ação em massa "${actionName}" criada com sucesso.`);

      setIsCreating(false);
      setShowConfirmModal(false);
      setCurrentStep(0);
      setActionName('');
      setDescription('');
      setSelectedDevices([]);
      setStartDate('');
      setEndDate('');
      setFilterSerial('');
      setFilterApelido('');
      setFilterIp('');
      setFilterPppoe('');
      setFilterFabricante('');
      setFilterStatus('');
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Erro ao salvar ação em massa';
      addToast('error', 'Erro', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/bulk-actions/${id}`);
      await fetchActions();
      addToast('success', 'Sucesso', 'Ação em massa excluída.');
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Erro ao excluir ação em massa';
      addToast('error', 'Erro', msg);
    }
  };

  return {
    state: {
      isCreating, setIsCreating,
      currentStep, setCurrentStep,
      actions, setActions,
      isLoading, isSubmitting,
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
      devices, isLoadingDevices,
      filterSerial, setFilterSerial,
      filterApelido, setFilterApelido,
      filterIp, setFilterIp,
      filterPppoe, setFilterPppoe,
      filterFabricante, setFilterFabricante,
      filterStatus, setFilterStatus,
      filteredDevices,
      fabricanteOptions,
      TODAY,
    },
    handlers: {
      handleMessageTypeChange,
      handleTemplateChange,
      toggleDevice,
      toggleAllDevices,
      clearFilters,
      handleFinalize,
      handleDelete,
      fetchActions
    }
  };
}