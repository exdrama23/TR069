import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../../../shared';
import type { ICpeTemplate } from '../types';

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingTemplate: ICpeTemplate | null;
  onCreate: (data: Omit<ICpeTemplate, '_id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdate: (id: string, data: Partial<ICpeTemplate>) => Promise<void>;
}

export function CreateTemplateModal({
  isOpen, onClose, editingTemplate, onCreate, onUpdate,
}: CreateTemplateModalProps) {
  const [name, setName] = useState('');
  const [targetVendor, setTargetVendor] = useState('');
  const [targetModel, setTargetModel] = useState('');
  const [parametersText, setParametersText] = useState('{}');
  const [requiredVariablesText, setRequiredVariablesText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingTemplate) {
      setName(editingTemplate.name);
      setTargetVendor(editingTemplate.targetVendor || '');
      setTargetModel(editingTemplate.targetModel || '');
      setParametersText(JSON.stringify(editingTemplate.parameters, null, 2));
      setRequiredVariablesText(editingTemplate.requiredVariables.join(', '));
    } else {
      setName('');
      setTargetVendor('');
      setTargetModel('');
      setParametersText('{}');
      setRequiredVariablesText('');
    }
  }, [editingTemplate, isOpen]);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    let parameters: Record<string, unknown>;
    try {
      parameters = JSON.parse(parametersText);
    } catch {
      console.error('JSON de parâmetros inválido');
      return;
    }
    const requiredVariables = requiredVariablesText
      .split(',')
      .map(v => v.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const data = {
        name: name.trim(),
        targetVendor: targetVendor.trim() || undefined,
        targetModel: targetModel.trim() || undefined,
        parameters,
        requiredVariables,
        createdBy: 'admin',
      };

      if (editingTemplate) {
        await onUpdate(editingTemplate._id, data);
      } else {
        await onCreate(data);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTemplate ? 'Editar Template' : 'Novo Template'}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Configuração Padrão"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vendor</label>
            <input
              type="text"
              value={targetVendor}
              onChange={(e) => setTargetVendor(e.target.value)}
              placeholder="Ex: Huawei"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modelo</label>
            <input
              type="text"
              value={targetModel}
              onChange={(e) => setTargetModel(e.target.value)}
              placeholder="Ex: HG8245H"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Parâmetros (JSON)
          </label>
          <textarea
            value={parametersText}
            onChange={(e) => setParametersText(e.target.value)}
            rows={6}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all resize-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Variáveis Obrigatórias (separadas por vírgula)
          </label>
          <input
            type="text"
            value={requiredVariablesText}
            onChange={(e) => setRequiredVariablesText(e.target.value)}
            placeholder="Ex: SSID, Password, VLAN"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || submitting}
            className="flex items-center gap-2 bg-[#ff5757] hover:bg-[#ff294f] text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {editingTemplate ? 'Salvar Alterações' : 'Criar Template'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
