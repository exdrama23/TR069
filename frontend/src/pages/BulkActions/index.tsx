import { useState } from 'react';
import { 
  Plus as PlusIcon, 
  Layers as LayersIcon, 
  Info as InfoIcon, 
  ArrowLeft as ArrowLeftIcon, 
  ArrowRight as ArrowRightIcon,
  Mail as MailIcon, 
  Download as DownloadIcon,
  Check as CheckIcon,
  XCircle as XCircleIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  ChevronDown as ChevronDownIcon
} from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';

// --- COMPONENTE DO MODAL (MANTIDO INALTERADO NO DESIGN) ---
function FilterInput({ placeholder }: { placeholder: string }) {
  return (
    <input
      type="text"
      placeholder={placeholder}
      className="w-full px-3 py-2 text-[11px] font-medium border border-slate-100 bg-slate-50/50 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all cursor-text"
    />
  );
}

function FilterSelect({ placeholder }: { placeholder: string }) {
  return (
    <div className="relative">
      <select 
        defaultValue=""
        className="w-full px-3 py-2 text-[11px] font-bold border border-slate-100 bg-slate-50/50 rounded-xl text-slate-400 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all cursor-pointer"
      >
        <option value="" disabled>{placeholder}</option>
        <option value="1">Opção 1</option>
      </select>
      <ChevronDownIcon size={14} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" />
    </div>
  );
}

const AcoesEmMassa: React.FC = () => {
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    'Ação',
    'Dispositivos',
    'Configuração',
    'Agendamento',
    'Revisão'
  ];

  const tableData = [
    { id: 1, serial: 'ZTEGC123456', apelido: 'F670L', modelo: 'F670L', fabricante: 'ZTE', firmware: 'v1.0.4', status: 'Online' }
  ];

  if (isCreating) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <header className="flex items-center gap-4">
          <button 
            onClick={() => currentStep === 0 ? setIsCreating(false) : setCurrentStep(currentStep - 1)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all active:scale-90 cursor-pointer"
          >
            <ArrowLeftIcon size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
              Criar nova ação
            </h1>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">
              Passo {currentStep + 1} de {steps.length}: {steps[currentStep]}
            </p>
          </div>
        </header>

        <div className="max-w-4xl mx-auto relative px-4">
          <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-100 z-0 hidden md:block"></div>
          <div className="flex items-start justify-between relative z-10">
            {steps.map((step, index) => {
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;
              return (
                <div key={step} className="flex flex-col items-center gap-3 md:w-32">
                  <div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 border-4 ${
                      isActive 
                        ? 'bg-blue-600 text-white border-blue-100 scale-110 shadow-lg shadow-blue-600/20' 
                        : isCompleted
                        ? 'bg-emerald-500 text-white border-emerald-50'
                        : 'bg-white text-slate-300 border-slate-50'
                    }`}
                  >
                    {isCompleted ? <CheckIcon size={18} strokeWidth={3} /> : index + 1}
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-widest text-center ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {currentStep === 0 && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom-4 duration-500 px-4">
            
            {/* Card 1: Mensagem Customizada */}
            <div 
              onClick={() => setCurrentStep(1)}
              className="group relative bg-white rounded-3xl border border-slate-200 p-8 hover:border-blue-500/50 hover:shadow-2xl hover:shadow-blue-600/5 hover:bg-gray-50 transition-all duration-500 overflow-hidden cursor-pointer"
            >
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all duration-500">
                <MailIcon size={120} className="text-blue-900" />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-1 mb-0">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-blue-900 shrink-0 group-hover:rotate-3 transition-transform">
                    <MailIcon size={38} />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Mensagem customizada</h2>
                </div>
                
                <p className="text-slate-500 leading-relaxed mb-5 max-w-md">
                  Envie mensagens USP ou CWMP personalizadas baseadas em modelos nativos para depuração ou comandos rápidos.
                </p>
                
                <div className="flex items-center gap-2 text-blue-900 font-bold mt-4 transition-all">
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">Configurar mensagem</span>
                </div>
              </div>
            </div>

            {/* Card 2: Atualização de Firmware */}
            <div 
              className="group relative bg-white rounded-3xl border border-slate-200 p-8 hover:border-fuchsia-500/50 hover:shadow-2xl hover:shadow-fuchsia-600/5 hover:bg-gray-50 transition-all duration-500 overflow-hidden cursor-pointer"
            >
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all duration-500">
                <DownloadIcon size={120} className="text-fuchsia-900" />
              </div>

              <div className="relative z-10">
                <div className="flex items-center gap-1 mb-0">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-fuchsia-900 shrink-0 group-hover:-rotate-3 transition-transform">
                    <DownloadIcon size={38} />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Atualização de firmware</h2>
                </div>

                <p className="text-slate-500 leading-relaxed mb-5 max-w-md">
                  Gerencie o ciclo de vida dos dispositivos aplicando versões específicas ou as mais recentes de forma automatizada.
                </p>

                <div className="flex items-center gap-2 text-fuchsia-900 font-bold mt-4 transition-all">
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">Gerenciar firmware</span>
                </div>
              </div>
            </div>

          </div>
        )}

        {currentStep === 1 && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <SlidersHorizontalIcon size={16} className="text-blue-500" />
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest">Filtros de seleção</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                <FilterInput placeholder="S/N" />
                <FilterInput placeholder="Apelido" />
                <FilterInput placeholder="Endereço IP" />
                <FilterInput placeholder="PPPoE" />
                <FilterSelect placeholder="Fabricante" />
                <FilterSelect placeholder="Status" />
                <div className="flex items-center gap-2 pl-2">
                  <button className="p-2 text-slate-300 hover:text-red-500 transition-colors cursor-pointer" title="Limpar filtros">
                    <XCircleIcon size={20} />
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-225">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="py-4 px-6 w-12 text-center">
                        <input type="checkbox" className="w-4 h-4 rounded border-slate-300 accent-blue-600 cursor-pointer" />
                      </th>
                      <th className="py-4 px-6">S/N</th>
                      <th className="py-4 px-6">Apelido</th>
                      <th className="py-4 px-6">Modelo / Fab.</th>
                      <th className="py-4 px-6">Firmware</th>
                      <th className="py-4 px-6 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableData.map((row) => (
                      <tr key={row.id} className="hover:bg-blue-50/30 transition-colors group">
                        <td className="py-4 px-6 text-center">
                          <input type="checkbox" className="w-4 h-4 rounded border-slate-300 accent-blue-600 cursor-pointer" />
                        </td>
                        <td className="py-4 px-6 text-xs font-black text-slate-800 uppercase">{row.serial || 'N/A'}</td>
                        <td className="py-4 px-6 text-xs font-semibold text-slate-600">{row.apelido}</td>
                        <td className="py-4 px-6">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700">{row.modelo || 'Desconhecido'}</span>
                            <span className="text-[9px] text-slate-400 font-bold uppercase">{row.fabricante || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs font-medium text-slate-500">{row.firmware || 'N/A'}</td>
                        <td className="py-4 px-6 text-center">
                          <StatusBadge status={row.status as 'Online' | 'Offline' | 'Warning'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <footer className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <button 
                onClick={() => setCurrentStep(0)}
                className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-xs uppercase tracking-widest transition-colors cursor-pointer"
              >
                <ArrowLeftIcon size={16} /> Voltar
              </button>

              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selecionados:</span>
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-black">0</span>
                </div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Limite: 100 dispositivos</span>
              </div>

              <button className="flex items-center gap-2 bg-slate-100 text-slate-300 px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest cursor-not-allowed">
                Próximo passo <ArrowRightIcon size={16} />
              </button>
            </footer>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
            Ações em massa
          </h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">
            Execução de tarefas em múltiplos dispositivos simultaneamente
          </p>
        </div>
        
        <button 
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer"
        >
          <PlusIcon size={18} />
          Criar nova ação
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
          <LayersIcon size={32} />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-slate-900 tracking-tight">Nenhuma ação encontrada</h3>
          <p className="text-sm text-slate-500 max-w-xs">
            Você ainda não programou nenhuma execução em massa. Clique em "Criar nova ação" para começar.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 px-4 py-2.5 rounded-xl mt-2 cursor-default">
          <InfoIcon size={16} className="text-blue-500" />
          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Aguardando novas operações</span>
        </div>
      </div>
    </div>
  );
};

export default AcoesEmMassa;
