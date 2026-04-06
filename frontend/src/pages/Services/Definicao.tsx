import React, { useState } from 'react';
import { 
  ArrowLeft as ArrowLeftIcon, 
  Plus as PlusIcon, 
  Pencil as PencilIcon, 
  Trash2 as Trash2Icon, 
  ChevronDown as ChevronDownIcon, 
  ChevronLeft as ChevronLeftIcon, 
  ChevronRight as ChevronRightIcon,
  Check as CheckIcon,
  Maximize2 as Maximize2Icon,
  X as XIcon,
  Code2 as Code2Icon,
  Variable as VariableIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ServiceDefinition {
  id: string;
  name: string;
  description: string;
  isAvailable: boolean;
}

const tableData: ServiceDefinition[] = [
  {
    id: '1',
    name: 'Alterar senha Wi-Fi 2.4GHz',
    description: 'Atualiza o SSID e a senha da rede principal do roteador via TR-069.',
    isAvailable: true,
  }
];

// --- COMPONENTE DO MODAL ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function CriarDefinicaoModal({ isOpen, onClose }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 cursor-pointer"
        onClick={onClose}
      />
      <div className="relative bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-300 max-h-[90vh] flex flex-col">
        
        <header className="px-8 py-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-xl font-semibold text-slate-900 tracking-tight">Criar definição</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Novo modelo de serviço tr-069</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-xl transition-all active:scale-90 cursor-pointer"
          >
            <XIcon size={20} />
          </button>
        </header>

        <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
          {/* Formulário Principal */}
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Nome do serviço</label>
              <input
                type="text"
                placeholder="Ex: Alterar Senha Wi-Fi"
                className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Descrição</label>
              <input
                type="text"
                placeholder="Descreva a finalidade deste serviço..."
                className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
              />
            </div>
          </div>

          {/* Seção de Script */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <Code2Icon size={16} className="text-blue-500" />
                <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">Script operacional</span>
              </div>
              <button className="text-blue-600 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest hover:text-blue-700 transition-colors cursor-pointer">
                <Maximize2Icon size={14} />
                Tela cheia
              </button>
            </div>
            <div className="bg-[#0f172a] text-slate-300 font-mono text-xs p-5 rounded-2xl border border-slate-800 shadow-inner min-h-[180px] relative overflow-hidden cursor-text">
              <div className="absolute left-0 top-0 bottom-0 w-10 bg-slate-900/50 border-r border-slate-800 flex flex-col items-center py-5 text-slate-600 select-none">
                <span>1</span>
              </div>
              <div className="pl-8 italic text-slate-500 select-none">// Insira seu código TR-069 aqui...</div>
            </div>
          </div>

          {/* Seção de Variáveis */}
          <div>
            <div className="flex items-center justify-between mb-4 px-1">
              <div className="flex items-center gap-2">
                <VariableIcon size={16} className="text-blue-500" />
                <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">Variáveis dinâmicas</span>
              </div>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer">
                <PlusIcon size={14} />
                Adicionar variável
              </button>
            </div>

            <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-6 space-y-6 relative group/var">
              <div className="flex items-center justify-between">
                <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Variável #1
                </div>
                <button className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer">
                  <Trash2Icon size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nome</label>
                  <input
                    type="text"
                    placeholder="Chave da variável"
                    className="w-full p-3 text-sm font-medium rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all cursor-text"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tipo de dado</label>
                  <div className="relative">
                    <select className="w-full p-3 pr-10 text-sm font-bold rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all appearance-none cursor-pointer">
                      <option value="string">String (Texto)</option>
                      <option value="number">Number (Número)</option>
                      <option value="boolean">Boolean (Lógico)</option>
                    </select>
                    <ChevronDownIcon size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div className="md:col-span-4 space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Descrição amigável</label>
                  <input
                    type="text"
                    placeholder="Para que serve esta variável?"
                    className="w-full p-3 text-sm font-medium rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all cursor-text"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 px-1">
                <div className="flex items-center gap-3 cursor-pointer group/toggle">
                  <div className="w-10 h-5 bg-slate-200 rounded-full relative transition-colors group-hover/toggle:bg-slate-300">
                    <div className="w-4 h-4 bg-white rounded-full shadow-sm absolute left-0.5 top-0.5 transition-transform" />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">Campo obrigatório</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="px-8 py-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer">
            Salvar definição
          </button>
        </footer>
        
      </div>
    </div>
  );
}

// --- PÁGINA PRINCIPAL ---
export default function DefinicoesServico() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/services')}
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all active:scale-90 cursor-pointer"
        >
          <ArrowLeftIcon size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
            Definições de serviço
          </h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">
            Gerenciamento de modelos e lógica de provisionamento
          </p>
        </div>
      </header>

      <div className="flex justify-end">
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer"
        >
          <PlusIcon size={18} />
          Nova definição
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-5 px-6 w-1/4">Nome</th>
                <th className="py-5 px-6 w-1/2">Descrição</th>
                <th className="py-5 px-6 text-center">Disponível</th>
                <th className="py-5 px-6 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableData.map((item) => (
                <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="py-5 px-6 text-sm font-semibold text-slate-800 group-hover:text-blue-700 transition-colors">
                    {item.name}
                  </td>
                  <td className="py-5 px-6 text-sm text-slate-600">
                    {item.description}
                  </td>
                  <td className="py-5 px-6">
                    <div className="flex justify-center">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                        item.isAvailable 
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30' 
                        : 'border-2 border-slate-200'
                      }`}>
                        {item.isAvailable && <CheckIcon size={14} strokeWidth={3} />}
                      </div>
                    </div>
                  </td>
                  <td className="py-5 px-6 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer" title="Editar">
                        <PencilIcon size={16} />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer" title="Excluir">
                        <Trash2Icon size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-end gap-8 py-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <span>Itens por página:</span>
          <div className="flex items-center gap-1 cursor-pointer hover:text-slate-800 transition-colors">
            <span className="font-black text-slate-900">20</span>
            <ChevronDownIcon size={14} />
          </div>
        </div>

        <div>
          <span className="font-black text-slate-900">1–1</span> de 1
        </div>

        <div className="flex items-center gap-2">
          <button className="p-1.5 text-slate-300 cursor-not-allowed cursor-default">
            <ChevronLeftIcon size={18} />
          </button>
          <button className="p-1.5 text-slate-300 cursor-not-allowed cursor-default">
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      {/* MODAL */}
      <CriarDefinicaoModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </div>
  );
}
