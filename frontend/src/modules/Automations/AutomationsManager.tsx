import React from 'react';
import { 
  Search, Plus, Eye, Pencil, Trash2, 
  ArrowLeft, FolderOpen, Edit3, FileText, AlertTriangle 
} from "lucide-react";
import { useAutomations } from './hooks/useAutomations';
import { AutomationEditor } from './components/AutomationEditor';
import { messageTemplateService } from '../../services/messageTemplateService';
import { tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName, GlobalButton, GlobalTitle, GlobalSubTitle, SecondButton } from '../../types/globalStyles';
import type { DeleteModalProps } from '../../types/global';

const primaryOrange = "#C8521D";

const DeleteModal: React.FC<DeleteModalProps> = ({ onClose, onConfirm }) => (
  <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
    <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
      <div className="p-8 text-center space-y-6">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500 shadow-inner">
          <AlertTriangle size={40} strokeWidth={1.5} />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">Excluir Template?</h2>
          <p className="text-slate-500 text-sm leading-relaxed px-4">
            Esta ação não pode ser desfeita. O template será removido permanentemente do banco de dados.
          </p>
        </div>
      </div>
      <div className="flex border-t border-slate-100">
        <button 
          onClick={onClose}
          className="flex-1 px-6 py-5 text-sm font-bold text-slate-400 hover:bg-slate-50 transition-colors uppercase tracking-widest cursor-pointer"
        >
          Cancelar
        </button>
        <button 
          onClick={onConfirm}
          className="flex-1 px-6 py-5 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors border-l border-slate-100 uppercase tracking-widest cursor-pointer"
        >
          Confirmar Exclusão
        </button>
      </div>
    </div>
  </div>
);

export function AutomationsManager() {
  const { state, handlers } = useAutomations();
  const { 
    currentView, setCurrentView, templates, searchTerm, setSearchTerm,
    showDeleteModal, setShowDeleteModal,
    name, setName, type, setType, payload, setPayload, editingTemplateId, isChanged
  } = state;

  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (currentView === 'list') {
    return (
      <div className="min-h-screen bg-white p-8 font-sans text-gray-800 animate-in fade-in duration-300">
        {showDeleteModal && <DeleteModal onClose={() => setShowDeleteModal(false)} onConfirm={handlers.handleDelete} />}
        <div className="max-w-[1600px] mx-auto">
          <div className="flex justify-between items-end mb-6">
            <div>
              <h1 className={GlobalTitle}>Templates de Automação</h1>
              <p className={GlobalSubTitle}>Gerencie seus templates para ações em massa.</p>
            </div>
            <button 
              onClick={() => setCurrentView('presets')}
              className={SecondButton}
            >
              <FolderOpen size={18} />
              Pasta de Prontos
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
            <button 
              onClick={() => { handlers.resetForm(); setCurrentView('new'); }}
              className={GlobalButton}
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              Novo Template
            </button>
          </div>

          <div className={tableContainerClassName}>
            <div className={tableWrapperClassName}>
              <table className={tableClassName}>
                <thead>
                  <tr className={tableHeaderRowClassName}>
                    <th className={tableHeaderCellClassName}><input type="checkbox" className="rounded-sm border-gray-400 cursor-pointer" /></th>
                    <th className={tableHeaderCellClassName}>Nome do Template</th>
                    <th className={tableHeaderCellClassName}>Tipo / Protocolo</th>
                    <th className={tableHeaderCellClassName}>Data de Criação</th>
                    <th className={tableHeaderCellClassName}>Status</th>
                    <th className={`${tableHeaderCellClassName} text-center`}>Opções</th>
                  </tr>
                </thead>
                <tbody className={tableBodyClassName}>
                  {filteredTemplates.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400 italic">Nenhum template encontrado.</td></tr>
                  ) : (
                    filteredTemplates.map((row, index) => (
                      <tr key={row._id} className={tableRowClassName}>
                        <td className={`${tableCellClassName} text-center`}><input type="checkbox" className="rounded-sm border-gray-300 cursor-pointer" /></td>
                        <td className={`${tableCellClassName} font-semibold text-sm text-gray-900`}>{row.name}</td>
                        <td className={`${tableCellClassName} text-left`}>
                          <span className="text-red-600 px-2.5 py-0.5 rounded-full text-sm font-bold">{row.type}</span>
                        </td>
                        <td className={`${tableCellClassName} text-sm text-left`}>{new Date(row.createdAt).toLocaleDateString()}</td>
                        <td className={`${tableCellClassName} text-left`}><span className="inline-flex items-center px-3 py-1 rounded-full text-[15px] font-semibold text-green-600">Ativo</span></td>
                        <td className={tableCellClassName}>
                          <div className="flex items-center justify-center gap-3">
                            <button onClick={() => { setName(row.name); setType(row.type); setPayload(row.payload); setCurrentView('view'); }} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"><Eye className="w-[18px] h-[18px]" strokeWidth={2} /></button>
                            <button 
                              onClick={() => {
                                state.setEditingTemplateId(row._id);
                                setName(row.name);
                                setType(row.type);
                                setPayload(row.payload);
                                state.setOriginalData({ name: row.name, type: row.type, payload: row.payload });
                                setCurrentView('edit');
                              }} 
                              className="text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-[18px] h-[18px]" strokeWidth={2} />
                            </button>
                            <button 
                              onClick={() => { state.setTemplateToDelete(row._id); setShowDeleteModal(true); }} 
                              className="text-red-400 hover:text-red-600 transition-colors cursor-pointer"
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

  if (currentView === 'presets') {
    const defaultTemplates = messageTemplateService.getAllDefaultTemplates();
    const presets = {
      usp: defaultTemplates.filter(t => t.protocol === 'USP'),
      cwmp: defaultTemplates.filter(t => t.protocol === 'CWMP')
    };

    return (
      <div className="max-w-[1400px] mx-auto animate-in fade-in duration-300 p-8 pb-12">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => setCurrentView('list')} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all cursor-pointer"><ArrowLeft size={20} /></button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">Templates Prontos</h1>
            <p className="text-gray-600 text-sm">Scripts pré-prontos para automatizar sua rede.</p>
          </div>
        </div>
        <div className="space-y-12">
          {Object.entries(presets).map(([protocol, items]) => items.length > 0 && (
            <div key={protocol}>
              <h2 className="text-xl font-bold text-gray-800 mb-6">{protocol === 'usp' ? 'TR-069 (USP)' : 'CWMP (Classic)'}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((t, idx) => (
                  <div key={`${protocol}-${idx}`} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all flex flex-col justify-between min-h-[280px] group">
                    <div>
                      <div className="flex items-start justify-between mb-6">
                        <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${protocol === 'usp' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>
                          {protocol.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="font-bold text-gray-900 text-base mb-3">{t.name}</h3>
                      <p className="text-[13px] text-gray-600 leading-relaxed">{t.description}</p>
                    </div>
                    <div className="flex items-center justify-end gap-4 mt-6 pt-4 border-t border-gray-100">
                      <button 
                        onClick={() => {
                          setName(t.name);
                          setType(t.type);
                          setPayload(t.payload);
                          state.setOriginalData({ name: t.name, type: t.type, payload: t.payload });
                          setCurrentView('edit-preset');
                        }} 
                        className="p-2 text-gray-300 hover:text-blue-500 transition-colors cursor-pointer"
                      >
                        <Edit3 size={18} />
                      </button>
                      <button className="p-2 text-gray-300 hover:text-blue-500 transition-colors cursor-pointer"><FileText size={18} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <AutomationEditor 
      currentView={currentView}
      editingTemplateId={editingTemplateId}
      name={name}
      setName={setName}
      type={type}
      setType={setType}
      payload={payload}
      setPayload={setPayload}
      isChanged={isChanged}
      onBack={() => { setCurrentView(currentView === 'edit-preset' ? 'presets' : 'list'); handlers.resetForm(); }}
      onSave={handlers.handleSave}
      onEnableEdit={() => setCurrentView('edit')}
      primaryOrange={primaryOrange}
    />
  );
}
