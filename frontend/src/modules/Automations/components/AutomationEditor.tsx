import { ArrowLeft, Save, Code } from 'lucide-react';
import { MessageType, TemplateLanguage } from '../../../types/messageTemplates.types';
import { ViewState } from '../types';
import ScriptEditor from '../../../components/ScriptEditor';

interface AutomationEditorProps {
  currentView: ViewState;
  editingTemplateId: string | null;
  name: string;
  setName: (v: string) => void;
  type: MessageType;
  setType: (v: MessageType) => void;
  payload: string;
  setPayload: (v: string) => void;
  language: TemplateLanguage;
  setLanguage: (v: TemplateLanguage) => void;
  isChanged: boolean;
  onBack: () => void;
  onSave: () => void;
  onEnableEdit?: () => void;
  primaryOrange: string;
}

export function AutomationEditor({
  currentView,
  editingTemplateId,
  name,
  setName,
  type,
  setType,
  payload,
  setPayload,
  language,
  setLanguage,
  isChanged,
  onBack,
  onSave,
  onEnableEdit,
  primaryOrange
}: AutomationEditorProps) {
  const monacoLang = language === 'javascript' ? 'javascript' : language === 'xml' ? 'xml' : 'json';

  return (
    <div className="p-8 min-h-screen bg-white animate-in slide-in-from-right-8 duration-300">
      <div className="max-w-[1600px] mx-auto">
        <div className="bg-white p-10 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-100 flex flex-col gap-10">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              {currentView === 'view' ? 'Visualizar' : currentView === 'edit-preset' ? 'Adaptar Preset' : editingTemplateId ? 'Editar' : 'Novo Template'}
            </h1>
            {currentView === 'view' && onEnableEdit && (
              <button 
                onClick={onEnableEdit} 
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
            <div className="flex flex-col w-48 border-b-[1.5px] border-gray-300 pb-1.5 transition-colors">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Linguagem</label>
              <select 
                value={language} 
                onChange={(e) => setLanguage(e.target.value as TemplateLanguage)} 
                disabled={currentView === 'view'} 
                className="w-full text-[14px] text-gray-900 font-bold outline-none bg-transparent cursor-pointer disabled:text-gray-500"
              >
                <option value="json">JSON</option>
                <option value="javascript">JavaScript</option>
                <option value="xml">XML</option>
              </select>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-gray-400"><Code size={16} /><span className="text-[11px] font-black uppercase tracking-widest">Código</span></div>
            <ScriptEditor
              value={payload}
              onChange={setPayload}
              language={monacoLang}
              readOnly={currentView === 'view'}
              height="400px"
            />
          </div>
          <div className="flex justify-between items-center">
            <button 
              onClick={onBack} 
              className="flex items-center gap-2 font-bold text-[13px] uppercase tracking-widest text-[#C8521D] hover:opacity-80 transition-all cursor-pointer"
            >
              <ArrowLeft size={18} strokeWidth={3} /> Voltar
            </button>
            {currentView !== 'view' && (
              <button 
                onClick={onSave} 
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