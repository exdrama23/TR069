import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../../../shared';

interface MassBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (deviceIds: string[]) => Promise<void>;
}

export function MassBackupModal({ isOpen, onClose, onConfirm }: MassBackupModalProps) {
  const [deviceIdsText, setDeviceIdsText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const ids = deviceIdsText
      .split(/[\n,]+/)
      .map(id => id.trim())
      .filter(Boolean);
    if (ids.length === 0) return;
    setSubmitting(true);
    try {
      await onConfirm(ids);
      setDeviceIdsText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Backup em Massa">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            IDs dos Dispositivos
          </label>
          <textarea
            value={deviceIdsText}
            onChange={(e) => setDeviceIdsText(e.target.value)}
            placeholder="Cole os IDs, um por linha ou separados por vírgula..."
            rows={6}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all resize-none"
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
            disabled={!deviceIdsText.trim() || submitting}
            className="flex items-center gap-2 bg-[#ff5757] hover:bg-[#ff294f] text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Executar Backup
          </button>
        </div>
      </div>
    </Modal>
  );
}
