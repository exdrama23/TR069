import { useState } from 'react';
import {
  Search, Plus, Download, RotateCcw, Layers,
  AlertCircle, CheckCircle2, Clock
} from 'lucide-react';
import { useBackups } from './hooks/useBackups';
import { RequestBackupModal } from './components/RequestBackupModal';
import { MassBackupModal } from './components/MassBackupModal';
import {
  DeleteModal,
  tableContainerClassName,
  tableWrapperClassName,
  tableClassName,
  tableHeaderRowClassName,
  tableHeaderCellClassName,
  tableBodyClassName,
  tableRowClassName,
  tableCellClassName,
  GlobalButton,
  GlobalTitle,
  GlobalSubTitle,
  SecondButton,
  TableRowSkeleton,
} from '../../shared';
import type { ICpeBackup } from './types';

const statusConfig: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  PENDING: {
    label: 'Pendente',
    className: 'text-yellow-700 bg-yellow-50',
    icon: <Clock size={14} />,
  },
  COMPLETED: {
    label: 'Concluído',
    className: 'text-green-700 bg-green-50',
    icon: <CheckCircle2 size={14} />,
  },
  FAILED: {
    label: 'Falhou',
    className: 'text-red-700 bg-red-50',
    icon: <AlertCircle size={14} />,
  },
};

export function BackupManager() {
  const {
    backups, loading, deviceId, setDeviceId,
    showRequestModal, setShowRequestModal,
    showMassModal, setShowMassModal,
    fetchBackups, requestBackup, massBackup,
    downloadBackup, restoreBackup,
  } = useBackups();

  const [restoreTarget, setRestoreTarget] = useState<ICpeBackup | null>(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);

  const handleSearch = () => {
    if (deviceId.trim()) {
      fetchBackups(deviceId.trim());
    }
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;
    try {
      await restoreBackup(restoreTarget._id);
      if (deviceId.trim()) fetchBackups(deviceId.trim());
    } finally {
      setShowRestoreModal(false);
      setRestoreTarget(null);
    }
  };

  return (
    <div className="min-h-screen bg-white p-8 font-sans text-gray-800 animate-in fade-in duration-300">
      <DeleteModal
        isOpen={showRestoreModal}
        onClose={() => { setShowRestoreModal(false); setRestoreTarget(null); }}
        onConfirm={handleRestore}
        title="Restaurar Backup?"
        message={`Tem certeza que deseja restaurar o backup "${restoreTarget?.fileName}"? Esta ação irá aplicar a configuração salva ao dispositivo.`}
      />
      <RequestBackupModal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        onConfirm={requestBackup}
      />
      <MassBackupModal
        isOpen={showMassModal}
        onClose={() => setShowMassModal(false)}
        onConfirm={massBackup}
      />

      <div className="max-w-[1600px] mx-auto">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className={GlobalTitle}>Gerenciamento de Backups</h1>
            <p className={GlobalSubTitle}>Solicite, baixe e restaure backups de configuração dos dispositivos.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowMassModal(true)}
              className={SecondButton}
            >
              <Layers size={18} />
              Backup em Massa
            </button>
            <button
              onClick={() => setShowRequestModal(true)}
              className={GlobalButton}
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              Novo Backup
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar por Device ID..."
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-[14px] w-full focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-sm placeholder:text-gray-400 transition-all"
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            Buscar
          </button>
        </div>

        <div className={tableContainerClassName}>
          <div className={tableWrapperClassName}>
            <table className={tableClassName}>
              <thead>
                <tr className={tableHeaderRowClassName}>
                  <th className={tableHeaderCellClassName}>Dispositivo</th>
                  <th className={tableHeaderCellClassName}>Arquivo</th>
                  <th className={tableHeaderCellClassName}>Tipo</th>
                  <th className={tableHeaderCellClassName}>Status</th>
                  <th className={tableHeaderCellClassName}>Data</th>
                  <th className={`${tableHeaderCellClassName} text-center`}>Ações</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} />)
                ) : backups.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-400 italic">
                      Nenhum backup encontrado. Informe um Device ID para buscar.
                    </td>
                  </tr>
                ) : (
                  backups.map((backup) => {
                    const status = statusConfig[backup.status] || statusConfig.PENDING;
                    return (
                      <tr key={backup._id} className={tableRowClassName}>
                        <td className={`${tableCellClassName} font-semibold text-sm text-gray-900`}>
                          {backup.serialNumber}
                        </td>
                        <td className={`${tableCellClassName} text-sm text-left`}>
                          {backup.fileName}
                        </td>
                        <td className={`${tableCellClassName} text-left`}>
                          <span className="text-red-600 px-2.5 py-0.5 rounded-full text-sm font-bold">
                            {backup.triggerType === 'MANUAL' ? 'Manual' : 'Agendado'}
                          </span>
                        </td>
                        <td className={`${tableCellClassName} text-left`}>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${status.className}`}>
                            {status.icon}
                            {status.label}
                          </span>
                        </td>
                        <td className={`${tableCellClassName} text-sm text-left`}>
                          {new Date(backup.createdAt).toLocaleDateString()}
                        </td>
                        <td className={tableCellClassName}>
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() => downloadBackup(backup._id)}
                              disabled={backup.status !== 'COMPLETED'}
                              className="text-gray-400 hover:text-blue-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              title="Baixar"
                            >
                              <Download className="w-[18px] h-[18px]" strokeWidth={2} />
                            </button>
                            <button
                              onClick={() => { setRestoreTarget(backup); setShowRestoreModal(true); }}
                              disabled={backup.status !== 'COMPLETED'}
                              className="text-gray-400 hover:text-green-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              title="Restaurar"
                            >
                              <RotateCcw className="w-[18px] h-[18px]" strokeWidth={2} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
