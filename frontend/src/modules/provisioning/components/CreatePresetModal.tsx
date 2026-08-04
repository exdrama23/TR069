import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../../../shared';
import type { IProvisioningPreset } from '../types';

interface CreatePresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingPreset: IProvisioningPreset | null;
  onCreate: (data: Omit<IProvisioningPreset, '_id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export function CreatePresetModal({ isOpen, onClose, editingPreset, onCreate }: CreatePresetModalProps) {
  const [name, setName] = useState('');
  const [productClass, setProductClass] = useState('');
  const [hardwareVersion, setHardwareVersion] = useState('');
  const [softwareVersion, setSoftwareVersion] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [configTemplateId, setConfigTemplateId] = useState('');
  const [priority, setPriority] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingPreset) {
      setName(editingPreset.name);
      setProductClass(editingPreset.conditions.productClass || '');
      setHardwareVersion(editingPreset.conditions.hardwareVersion || '');
      setSoftwareVersion(editingPreset.conditions.softwareVersion || '');
      setManufacturer(editingPreset.conditions.manufacturer || '');
      setConfigTemplateId(editingPreset.configTemplateId);
      setPriority(editingPreset.priority);
    } else {
      setName('');
      setProductClass('');
      setHardwareVersion('');
      setSoftwareVersion('');
      setManufacturer('');
      setConfigTemplateId('');
      setPriority(0);
    }
  }, [editingPreset, isOpen]);

  const handleSubmit = async () => {
    if (!name.trim() || !configTemplateId.trim()) return;
    setSubmitting(true);
    try {
      const conditions: Record<string, string> = {};
      if (productClass.trim()) conditions.productClass = productClass.trim();
      if (hardwareVersion.trim()) conditions.hardwareVersion = hardwareVersion.trim();
      if (softwareVersion.trim()) conditions.softwareVersion = softwareVersion.trim();
      if (manufacturer.trim()) conditions.manufacturer = manufacturer.trim();

      await onCreate({
        name: name.trim(),
        conditions,
        configTemplateId: configTemplateId.trim(),
        priority,
        enabled: true,
        createdBy: 'admin',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingPreset ? 'Editar Preset' : 'Novo Preset de Provisionamento'}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Preset Huawei GPON"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Condições</label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Product Class</label>
              <input
                type="text"
                value={productClass}
                onChange={(e) => setProductClass(e.target.value)}
                placeholder="Ex: HG8245H"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Hardware Version</label>
              <input
                type="text"
                value={hardwareVersion}
                onChange={(e) => setHardwareVersion(e.target.value)}
                placeholder="Ex: 168D"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Software Version</label>
              <input
                type="text"
                value={softwareVersion}
                onChange={(e) => setSoftwareVersion(e.target.value)}
                placeholder="Ex: V300R013C10S115"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Manufacturer</label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="Ex: Huawei"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Template ID</label>
          <input
            type="text"
            value={configTemplateId}
            onChange={(e) => setConfigTemplateId(e.target.value)}
            placeholder="ID do template de configuração"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Prioridade</label>
          <input
            type="number"
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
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
            disabled={!name.trim() || !configTemplateId.trim() || submitting}
            className="flex items-center gap-2 bg-[#ff5757] hover:bg-[#ff294f] text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {editingPreset ? 'Salvar Alterações' : 'Criar Preset'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
