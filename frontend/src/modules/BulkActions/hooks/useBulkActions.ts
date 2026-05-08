import { useState } from 'react';
import { messageTemplateService } from '../../../services/messageTemplateService';
import { MessageType, MessageTemplate } from '../../../types/messageTemplates.types';

export function useBulkActions() {
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [actions, setActions] = useState<any[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [actionName, setActionName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMessageType, setSelectedMessageType] = useState<MessageType>('Set');
  const [availableTemplates, setAvailableTemplates] = useState<MessageTemplate[]>(messageTemplateService.getTemplatesByType('Set'));
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('def-usp-set');
  const [payload, setPayload] = useState(availableTemplates[0]?.payload || '');

  const [startDate, setStartDate] = useState('27/04/2026 09:59');
  const [endDate, setEndDate] = useState('27/04/2026 10:59');
  const [selectedDevices, setSelectedDevices] = useState<number[]>([]);

  const [isStartDatePickerOpen, setIsStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setIsEndDatePickerOpen] = useState(false);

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

  const handleFinalize = () => {
    const newAction = {
      id: Date.now(),
      name: actionName,
      description: description,
      type: selectedMessageType,
      devicesCount: selectedDevices.length,
      start: startDate,
      end: endDate,
      status: 'Programado',
      payload: payload
    };
    setActions([newAction, ...actions]);
    setIsCreating(false);
    setShowConfirmModal(false);
    setCurrentStep(0);
    setActionName('');
    setDescription('');
    setSelectedDevices([]);
  };

  return {
    state: {
      isCreating, setIsCreating,
      currentStep, setCurrentStep,
      actions, setActions,
      showConfirmModal, setShowConfirmModal,
      actionName, setActionName,
      description, setDescription,
      selectedMessageType, setSelectedMessageType,
      availableTemplates, setAvailableTemplates,
      selectedTemplateId, setSelectedTemplateId,
      payload, setPayload,
      startDate, setStartDate,
      endDate, setEndDate,
      selectedDevices, setSelectedDevices,
      isStartDatePickerOpen, setIsStartDatePickerOpen,
      isEndDatePickerOpen, setIsEndDatePickerOpen
    },
    handlers: {
      handleMessageTypeChange,
      handleTemplateChange,
      toggleDevice,
      handleFinalize
    }
  };
}
