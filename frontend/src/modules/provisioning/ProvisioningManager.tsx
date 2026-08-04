import { useState } from 'react';
import {
  Search, Plus, Pencil, Trash2,
  ToggleLeft, ToggleRight, Zap
} from 'lucide-react';
import { usePresets } from './hooks/usePresets';
import { CreatePresetModal } from './components/CreatePresetModal';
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
  TableRowSkeleton,
} from '../../shared';
import type { IProvisioningPreset } from './types';

export function ProvisioningManager() {
  const {
    presets, loading, searchTerm, setSearchTerm,
    showCreateModal, setShowCreateModal,
    editingPreset, setEditingPreset,
    createPreset, togglePreset, deletePreset,
  } = usePresets();

  const [presetToDelete, setPresetToDelete] = useState<IProvisioningPreset | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleDelete = async () => {
    if (!presetToDelete) return;
    try {
      await deletePreset(presetToDelete._id);
    } finally {
      setShowDeleteModal(false);
      setPresetToDelete(null);
    }
  };

  const handleEdit = (preset: IProvisioningPreset) => {
    setEditingPreset(preset);
    setShowCreateModal(true);
  };

  const handleCreate = () => {
    setEditingPreset(null);
    setShowCreateModal(true);
  };

  const formatConditions = (conditions: IProvisioningPreset['conditions']) => {
    const entries = Object.entries(conditions).filter(([, v]) => v);
    if (entries.length === 0) return '—';
    return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
  };

  return (
    <div className="min-h-screen bg-white p-8 font-sans text-gray-800 animate-in fade-in duration-300">
      <DeleteModal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setPresetToDelete(null); }}
        onConfirm={handleDelete}
        title="Excluir Preset?"
        message={`Tem certeza que deseja excluir "${presetToDelete?.name}"? Esta ação não pode ser desfeita.`}
      />
      <CreatePresetModal
        isOpen={showCreateModal}
        onClose={() => { setShowCreateModal(false); setEditingPreset(null); }}
        editingPreset={editingPreset}
        onCreate={createPreset}
      />

      <div className="max-w-[1600px] mx-auto">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className={GlobalTitle}>Presets de Provisionamento</h1>
            <p className={GlobalSubTitle}>Configure regras automáticas de provisionamento para dispositivos.</p>
          </div>
          <button
            onClick={handleCreate}
            className={GlobalButton}
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Novo Preset
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar presets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-[14px] w-64 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-sm placeholder:text-gray-400 transition-all"
            />
          </div>
        </div>

        <div className={tableContainerClassName}>
          <div className={tableWrapperClassName}>
            <table className={tableClassName}>
              <thead>
                <tr className={tableHeaderRowClassName}>
                  <th className={tableHeaderCellClassName}>Nome</th>
                  <th className={tableHeaderCellClassName}>Condições</th>
                  <th className={tableHeaderCellClassName}>Template</th>
                  <th className={tableHeaderCellClassName}>Prioridade</th>
                  <th className={tableHeaderCellClassName}>Status</th>
                  <th className={`${tableHeaderCellClassName} text-center`}>Ações</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} />)
                ) : presets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-400 italic">
                      Nenhum preset encontrado.
                    </td>
                  </tr>
                ) : (
                  presets.map((preset) => (
                    <tr key={preset._id} className={tableRowClassName}>
                      <td className={`${tableCellClassName} font-semibold text-sm text-gray-900`}>
                        <div className="flex items-center gap-2">
                          <Zap size={14} className="text-orange-500" />
                          {preset.name}
                        </div>
                      </td>
                      <td className={`${tableCellClassName} text-sm text-left max-w-xs truncate`}>
                        {formatConditions(preset.conditions)}
                      </td>
                      <td className={`${tableCellClassName} text-sm text-left`}>
                        <span className="text-gray-600 font-mono text-xs">
                          {preset.configTemplateId}
                        </span>
                      </td>
                      <td className={`${tableCellClassName} text-left`}>
                        <span className="text-red-600 px-2.5 py-0.5 rounded-full text-sm font-bold">
                          {preset.priority}
                        </span>
                      </td>
                      <td className={`${tableCellClassName} text-left`}>
                        <button
                          onClick={() => togglePreset(preset._id)}
                          className="cursor-pointer flex items-center gap-1.5"
                          title={preset.enabled ? 'Desativar' : 'Ativar'}
                        >
                          {preset.enabled ? (
                            <>
                              <ToggleRight size={22} className="text-green-500" />
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-green-700 bg-green-50">
                                Ativo
                              </span>
                            </>
                          ) : (
                            <>
                              <ToggleLeft size={22} className="text-gray-400" />
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-gray-500 bg-gray-100">
                                Inativo
                              </span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className={tableCellClassName}>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => handleEdit(preset)}
                            className="text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <Pencil className="w-[18px] h-[18px]" strokeWidth={2} />
                          </button>
                          <button
                            onClick={() => { setPresetToDelete(preset); setShowDeleteModal(true); }}
                            className="text-red-400 hover:text-red-600 transition-colors cursor-pointer"
                            title="Excluir"
                          >
                            <Trash2 className="w-[18px] h-[18px]" strokeWidth={2} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
