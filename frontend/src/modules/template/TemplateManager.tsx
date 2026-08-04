import { useState } from 'react';
import {
  Search, Plus, Pencil, Trash2,
  Play
} from 'lucide-react';
import { useTemplates } from './hooks/useTemplates';
import { CreateTemplateModal } from './components/CreateTemplateModal';
import { ApplyTemplateModal } from './components/ApplyTemplateModal';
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
import type { ICpeTemplate } from './types';

export function TemplateManager() {
  const {
    templates, loading, searchTerm, setSearchTerm,
    showCreateModal, setShowCreateModal,
    showApplyModal, setShowApplyModal,
    editingTemplate, setEditingTemplate,
    createTemplate, updateTemplate, deleteTemplate, applyTemplate,
  } = useTemplates();

  const [templateToDelete, setTemplateToDelete] = useState<ICpeTemplate | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<ICpeTemplate | null>(null);

  const handleDelete = async () => {
    if (!templateToDelete) return;
    try {
      await deleteTemplate(templateToDelete._id);
    } finally {
      setShowDeleteModal(false);
      setTemplateToDelete(null);
    }
  };

  const handleEdit = (template: ICpeTemplate) => {
    setEditingTemplate(template);
    setShowCreateModal(true);
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    setShowCreateModal(true);
  };

  return (
    <div className="min-h-screen bg-white p-8 font-sans text-gray-800 animate-in fade-in duration-300">
      <DeleteModal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setTemplateToDelete(null); }}
        onConfirm={handleDelete}
        title="Excluir Template?"
        message={`Tem certeza que deseja excluir "${templateToDelete?.name}"? Esta ação não pode ser desfeita.`}
      />
      <CreateTemplateModal
        isOpen={showCreateModal}
        onClose={() => { setShowCreateModal(false); setEditingTemplate(null); }}
        editingTemplate={editingTemplate}
        onCreate={createTemplate}
        onUpdate={updateTemplate}
      />
      <ApplyTemplateModal
        isOpen={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        template={previewTemplate}
        onApply={applyTemplate}
      />

      <div className="max-w-[1600px] mx-auto">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className={GlobalTitle}>Templates de Configuração</h1>
            <p className={GlobalSubTitle}>Gerencie templates de parâmetros para aplicação em dispositivos.</p>
          </div>
          <button
            onClick={handleCreate}
            className={GlobalButton}
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Novo Template
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar templates..."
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
                  <th className={tableHeaderCellClassName}>Vendor / Modelo</th>
                  <th className={tableHeaderCellClassName}>Variáveis</th>
                  <th className={tableHeaderCellClassName}>Criado por</th>
                  <th className={tableHeaderCellClassName}>Data</th>
                  <th className={`${tableHeaderCellClassName} text-center`}>Ações</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} />)
                ) : templates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-400 italic">
                      Nenhum template encontrado.
                    </td>
                  </tr>
                ) : (
                  templates.map((template) => (
                    <tr key={template._id} className={tableRowClassName}>
                      <td className={`${tableCellClassName} font-semibold text-sm text-gray-900`}>
                        {template.name}
                      </td>
                      <td className={`${tableCellClassName} text-sm text-left`}>
                        <span className="text-gray-600">
                          {template.targetVendor || '—'}
                          {template.targetVendor && template.targetModel && ' / '}
                          {template.targetModel || ''}
                        </span>
                      </td>
                      <td className={`${tableCellClassName} text-left`}>
                        <span className="text-red-600 px-2.5 py-0.5 rounded-full text-sm font-bold">
                          {template.requiredVariables.length} vars
                        </span>
                      </td>
                      <td className={`${tableCellClassName} text-sm text-left`}>
                        {template.createdBy}
                      </td>
                      <td className={`${tableCellClassName} text-sm text-left`}>
                        {new Date(template.createdAt).toLocaleDateString()}
                      </td>
                      <td className={tableCellClassName}>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => {
                              setPreviewTemplate(template);
                              setShowApplyModal(true);
                            }}
                            className="text-gray-400 hover:text-green-600 transition-colors cursor-pointer"
                            title="Aplicar"
                          >
                            <Play className="w-[18px] h-[18px]" strokeWidth={2} />
                          </button>
                          <button
                            onClick={() => handleEdit(template)}
                            className="text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <Pencil className="w-[18px] h-[18px]" strokeWidth={2} />
                          </button>
                          <button
                            onClick={() => { setTemplateToDelete(template); setShowDeleteModal(true); }}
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
