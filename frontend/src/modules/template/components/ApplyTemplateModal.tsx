import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../../../shared';
import type { ICpeTemplate } from '../types';

interface ApplyTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: ICpeTemplate | null;
  onApply: (templateId: string, deviceIds: string[], variables: Record<string, string>) => Promise<void>;
}

export function ApplyTemplateModal({ isOpen, onClose, template, onApply }: ApplyTemplateModalProps) {
  const [deviceIdsText, setDeviceIdsText] = useState('');
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleVariableChange = (key: string, value: string) => {
    setVariableValues(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!template) return;
    const deviceIds = deviceIdsText
      .split(/[\n,]+/)
      .map(id => id.trim())
      .filter(Boolean);
    if (deviceIds.length === 0) return;

    setSubmitting(true);
    try {
      await onApply(template._id, deviceIds, variableValues);
      setDeviceIdsText('');
      setVariableValues({});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Aplicar Template: ${template?.name || ''}`}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            IDs dos Dispositivos
          </label>
          <textarea
            value={deviceIdsText}
            onChange={(e) => setDeviceIdsText(e.target.value)}
            placeholder="Cole os IDs, um por linha ou separados por vírgula..."
            rows={4}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all resize-none"
          />
        </div>

        {template && template.requiredVariables.length > 0 && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              Variáveis
            </label>
            {template.requiredVariables.map((varName) => (
              <div key={varName}>
                <label className="block text-xs text-gray-500 mb-1">{varName}</label>
                <input
                  type="text"
                  value={variableValues[varName] || ''}
                  onChange={(e) => handleVariableChange(varName, e.target.value)}
                  placeholder={`Valor para ${varName}`}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                />
              </div>
            ))}
          </div>
        )}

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
            disabled={!deviceIdsText.trim() || submitting}
            className="flex items-center gap-2 bg-[#ff5757] hover:bg-[#ff294f] text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Aplicar Template
          </button>
        </div>
      </div>
    </Modal>
  );
}
