import React, { useState, useEffect, useMemo } from "react";
import { 
  Search, Plus, Eye, Pencil, Trash2, 
  ChevronLeft, ChevronRight, ArrowLeft, Save, Code, FolderOpen, Edit3, FileText, AlertTriangle, X
} from "lucide-react";
import api from "../../services/api";
import { messageTemplateService } from "../../services/messageTemplateService";
import { MessageType } from "../../types/messageTemplates.types";

type ViewState = 'list' | 'new' | 'edit' | 'view' | 'presets' | 'edit-preset';

// Constantes de estilo fora do componente para evitar recriação
const primaryOrange = "#C8521D";
const tableHeaderBg = "#163645";

export default function AutomationsPage() {
  const [currentView, setCurrentView] = useState<ViewState>('list');
  const [templates, setTemplates] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Form state
  const [name, setName] = useState('');
  const [type, setType] = useState<MessageType>('Set');
  const [payload, setPayload] = useState('');
  const [originalData, setOriginalData] = useState<any>(null);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  // Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const response = await api.get('/templates');
      setTemplates(response.data);
    } catch (error) {
      console.error('Erro ao buscar templates:', error);
    }
  };

  const isChanged = useMemo(() => {
    if (!originalData && currentView === 'new') return name !== '' || payload !== '';
    if (!originalData) return false;
    return name !== originalData.name || type !== originalData.type || payload !== originalData.payload;
  }, [name, type, payload, originalData, currentView]);

  const handleSave = async () => {
    if (!name || !payload || !isChanged) return;
    try {
      const isUSP = ['Set', 'Delete', 'Add', 'Operate', 'Get', 'Get Supported DM', 'Get Instances'].includes(type);
      const templateData = {
        name,
        type,
        protocol: isUSP ? 'USP' : 'CWMP',
        payload,
        isDefault: false
      };
      
      if (editingTemplateId) {
        await api.put(`/templates/${editingTemplateId}`, templateData);
      } else {
        await api.post('/templates', templateData);
      }
      
      await fetchTemplates();
      setCurrentView('list');
      resetForm();
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const confirmDelete = (id: string) => {
    setTemplateToDelete(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!templateToDelete) return;
    try {
      await api.delete(`/templates/${templateToDelete}`);
      await fetchTemplates();
      setShowDeleteModal(false);
      setTemplateToDelete(null);
    } catch (error) {
      console.error('Erro ao excluir:', error);
    }
  };

  const handleEdit = (template: any) => {
    setEditingTemplateId(template._id);
    setName(template.name);
    setType(template.type);
    setPayload(template.payload);
    setOriginalData({ name: template.name, type: template.type, payload: template.payload });
    setCurrentView('edit');
  };

  const editPreset = (preset: any) => {
    setName(preset.name);
    setType(preset.type);
    setPayload(preset.payload);
    setOriginalData({ name: preset.name, type: preset.type, payload: preset.payload });
    setCurrentView('edit-preset');
  };

  const resetForm = () => {
    setName('');
    setType('Set');
    setPayload('');
    setEditingTemplateId(null);
    setOriginalData(null);
  };

  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ================= COMPONENTES DE UI =================

  const DeleteModal = () => (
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
            onClick={() => setShowDeleteModal(false)}
            className="flex-1 px-6 py-5 text-sm font-bold text-slate-400 hover:bg-slate-50 transition-colors uppercase tracking-widest cursor-pointer"
          >
            Cancelar
          </button>
          <button 
            onClick={handleDelete}
            className="flex-1 px-6 py-5 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors border-l border-slate-100 uppercase tracking-widest cursor-pointer"
          >
            Confirmar Exclusão
          </button>
        </div>
      </div>
    </div>
  );

  if (currentView === 'list') {
    return (
      <div className="min-h-screen bg-white p-8 font-sans text-gray-800 animate-in fade-in duration-300">
        {showDeleteModal && <DeleteModal />}
        <div className="max-w-[1200px] mx-auto">
          <div className="flex justify-between items-end mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Templates de Automação</h1>
              <p className="text-sm text-gray-500">Gerencie seus templates para ações em massa.</p>
            </div>
            <button 
              onClick={() => setCurrentView('presets')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-[13px] uppercase tracking-widest border border-gray-200 hover:bg-gray-50 transition-all text-gray-600 bg-white cursor-pointer"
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
              onClick={() => { resetForm(); setCurrentView('new'); }}
              className="flex items-center gap-2 text-white px-5 py-2 rounded-lg font-medium shadow-sm hover:opacity-90 transition-opacity text-[14px] active:scale-95 cursor-pointer"
              style={{ backgroundColor: primaryOrange }}
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              Novo Template
            </button>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <table className="w-full text-left border-collapse">
              <thead style={{ backgroundColor: tableHeaderBg }} className="text-white text-[12px] uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-4 w-12 text-center"><input type="checkbox" className="rounded-sm border-gray-400 cursor-pointer" /></th>
                  <th className="px-4 py-4">Nome do Template</th>
                  <th className="px-4 py-4 text-center">Tipo / Protocolo</th>
                  <th className="px-4 py-4 text-center">Data de Criação</th>
                  <th className="px-4 py-4 text-center">Status</th>
                  <th className="px-4 py-4 text-center">Opções</th>
                </tr>
              </thead>
              <tbody className="text-[14px] text-gray-700">
                {filteredTemplates.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400 italic">Nenhum template encontrado.</td></tr>
                ) : (
                  filteredTemplates.map((row, index) => (
                    <tr key={row._id} className={`border-gray-100 hover:bg-gray-50 transition-colors ${index !== filteredTemplates.length - 1 ? 'border-b' : ''}`}>
                      <td className="px-4 py-4 text-center"><input type="checkbox" className="rounded-sm border-gray-300 cursor-pointer" /></td>
                      <td className="px-4 py-4 font-medium text-gray-900">{row.name}</td>
                      <td className="px-4 py-4 text-center">
                        <span className="bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-blue-100">{row.type}</span>
                      </td>
                      <td className="px-4 py-4 text-center">{new Date(row.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-4 text-center"><span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-semibold border text-green-600 border-green-600 bg-green-50">Ativo</span></td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-center gap-3">
                          <button onClick={() => { setName(row.name); setType(row.type); setPayload(row.payload); setCurrentView('view'); }} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"><Eye className="w-[18px] h-[18px]" strokeWidth={2} /></button>
                          <button onClick={() => handleEdit(row)} className="text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"><Pencil className="w-[18px] h-[18px]" strokeWidth={2} /></button>
                          <button onClick={() => confirmDelete(row._id)} className="text-red-400 hover:text-red-600 transition-colors cursor-pointer"><Trash2 className="w-[18px] h-[18px]" strokeWidth={2} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="px-6 py-3 border-t border-gray-100 bg-white flex items-center justify-end gap-6 text-[13px] text-gray-500 font-medium">
              <span>1-{filteredTemplates.length} de {filteredTemplates.length}</span>
              <div className="flex items-center gap-4 ml-2">
                <button disabled className="text-gray-300 cursor-not-allowed cursor-pointer"><ChevronLeft className="w-5 h-5" /></button>
                <button disabled className="text-gray-300 cursor-not-allowed cursor-pointer"><ChevronRight className="w-5 h-5" /></button>
              </div>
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
          {presets.usp.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-6">TR-069 (USP)</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {presets.usp.map((t, idx) => (
                  <div key={`usp-${idx}`} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all flex flex-col justify-between min-h-[280px] group">
                    <div>
                      <div className="flex items-start justify-between mb-6">
                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-blue-100 text-blue-600">USP</span>
                      </div>
                      <h3 className="font-bold text-gray-900 text-base mb-3">{t.name}</h3>
                      <p className="text-[13px] text-gray-600 leading-relaxed">{t.description}</p>
                    </div>
                    <div className="flex items-center justify-end gap-4 mt-6 pt-4 border-t border-gray-100">
                      <button onClick={() => editPreset(t)} className="p-2 text-gray-300 hover:text-blue-500 transition-colors cursor-pointer"><Edit3 size={18} /></button>
                      <button className="p-2 text-gray-300 hover:text-blue-500 transition-colors cursor-pointer"><FileText size={18} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {presets.cwmp.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-6">CWMP (Classic)</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {presets.cwmp.map((t, idx) => (
                  <div key={`cwmp-${idx}`} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all flex flex-col justify-between min-h-[280px] group">
                    <div>
                      <div className="flex items-start justify-between mb-6">
                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-green-100 text-green-600">CWMP</span>
                      </div>
                      <h3 className="font-bold text-gray-900 text-base mb-3">{t.name}</h3>
                      <p className="text-[13px] text-gray-600 leading-relaxed">{t.description}</p>
                    </div>
                    <div className="flex items-center justify-end gap-4 mt-6 pt-4 border-t border-gray-100">
                      <button onClick={() => editPreset(t)} className="p-2 text-gray-300 hover:text-blue-500 transition-colors cursor-pointer"><Edit3 size={18} /></button>
                      <button className="p-2 text-gray-300 hover:text-blue-500 transition-colors cursor-pointer"><FileText size={18} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Editor View (Inlined properly to avoid focus loss)
  return (
    <div className="p-8 min-h-screen bg-white animate-in slide-in-from-right-8 duration-300">
      <div className="max-w-[1100px] mx-auto">
        <div className="bg-white p-10 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-100 flex flex-col gap-10">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              {currentView === 'view' ? 'Visualizar' : currentView === 'edit-preset' ? 'Adaptar Preset' : editingTemplateId ? 'Editar' : 'Novo Template'}
            </h1>
            {currentView === 'view' && (
              <button 
                onClick={() => setCurrentView('edit')} 
                className="text-white px-6 py-2 rounded-lg font-bold text-[13px] uppercase tracking-widest shadow-lg transition-all cursor-pointer" 
                style={{ backgroundColor: primaryOrange }}
              >
                Habilitar Edição
              </button>
            )}
          </div>
          <div className="flex gap-10">
            <div className="flex flex-col flex-1 border-b-[1.5px] pb-1.5 transition-colors" style={{ borderColor: name ? primaryOrange : "#E2E8F0" }}>
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Nome *</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                disabled={currentView === 'view'} 
                placeholder="Ex: Reiniciar WiFi 5G" 
                className="w-full text-[15px] text-gray-900 font-bold outline-none bg-transparent disabled:text-gray-500" 
              />
            </div>
            <div className="flex flex-col w-64 border-b-[1.5px] border-gray-300 pb-1.5 transition-colors">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Tipo</label>
              <select 
                value={type} 
                onChange={(e) => setType(e.target.value as MessageType)} 
                disabled={currentView === 'view'} 
                className="w-full text-[14px] text-gray-900 font-bold outline-none bg-transparent cursor-pointer disabled:text-gray-500"
              >
                <optgroup label="TR-069 (USP)">
                  <option value="Set">Set</option><option value="Delete">Delete</option><option value="Add">Add</option><option value="Operate">Operate</option><option value="Get">Get</option><option value="Get Supported DM">Get Supported DM</option><option value="Get Instances">Get Instances</option>
                </optgroup>
                <optgroup label="CWMP (Classic)">
                  <option value="SetParameterValues">SetParameterValues</option><option value="DeleteObject">DeleteObject</option><option value="AddObject">AddObject</option><option value="Reboot">Reboot</option><option value="GetParameterValues">GetParameterValues</option><option value="GetParameterNames">GetParameterNames</option><option value="GetParameterAttributes">GetParameterAttributes</option>
                </optgroup>
              </select>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-gray-400"><Code size={16} /><span className="text-[11px] font-black uppercase tracking-widest">Código</span></div>
            <div className={`w-full h-[400px] rounded-2xl border p-6 overflow-hidden ${currentView === 'edit-preset' ? 'bg-slate-900 text-white border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
              <textarea 
                value={payload} 
                onChange={(e) => setPayload(e.target.value)} 
                disabled={currentView === 'view'} 
                className="w-full h-full bg-transparent border-none outline-none resize-none font-mono text-[14px] leading-relaxed" 
                placeholder='{ "payload": ... }' 
              />
            </div>
          </div>
          <div className="flex justify-between items-center">
            <button 
              onClick={() => { setCurrentView(currentView === 'edit-preset' ? 'presets' : 'list'); resetForm(); }} 
              className="flex items-center gap-2 font-bold text-[13px] uppercase tracking-widest text-[#C8521D] hover:opacity-80 transition-all cursor-pointer"
            >
              <ArrowLeft size={18} strokeWidth={3} /> Voltar
            </button>
            {currentView !== 'view' && (
              <button 
                onClick={handleSave} 
                disabled={!isChanged}
                className={`flex items-center gap-3 text-white px-10 py-3.5 rounded-2xl font-black text-[13px] uppercase tracking-widest shadow-xl transition-all ${isChanged ? 'opacity-100 scale-100 cursor-pointer shadow-orange-600/20' : 'opacity-40 scale-95 cursor-not-allowed shadow-none'}`}
                style={{ backgroundColor: primaryOrange }}
              >
                <Save size={18} /> {currentView === 'edit-preset' ? 'Aplicar e Salvar' : 'Salvar Template'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
