import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../../../shared';

interface RequestBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (deviceId: string) => Promise<void>;
}

export function RequestBackupModal({ isOpen, onClose, onConfirm }: RequestBackupModalProps) {
  const [deviceId, setDeviceId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!deviceId.trim()) return;
    setSubmitting(true);
    try {
      await onConfirm(deviceId.trim());
      setDeviceId('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Solicitar Backup">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            ID do Dispositivo
          </label>
          <input
            type="text"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            placeholder="Ex: 00112233-445566778899"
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
            disabled={!deviceId.trim() || submitting}
            className="flex items-center gap-2 bg-[#ff5757] hover:bg-[#ff294f] text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Solicitar Backup
          </button>
        </div>
      </div>
    </Modal>
  );
}
