import { useState } from 'react';
import { 
  ArrowLeft as ArrowLeftIcon, 
  Plus as PlusIcon, 
  Info as InfoIcon,
  ChevronDown as ChevronDownIcon,
  X as XIcon,
  Cpu as CpuIcon,
  Layers as LayersIcon,
  Clock as ClockIcon,
  History as HistoryIcon,
  PlayCircle as PlayCircleIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import { tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName } from '../../types/globalStyles';

interface ServiceInstance {
  id: string;
  deviceId: string;
  serviceName: string;
  status: 'Online' | 'Offline' | 'Warning';
  startTime: string;
}

const tableData: ServiceInstance[] = [
  {
    id: 'inst-001',
    deviceId: 'ZTEGC123456',
    serviceName: 'Alterar senha Wi-Fi 2.4GHz',
    status: 'Online',
    startTime: 'Há 5 minutos'
  }
];

// --- COMPONENTE DO MODAL (MANTIDO INALTERADO NO DESIGN) ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function CriarInstanciaModal({ isOpen, onClose }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 cursor-pointer"
        onClick={onClose}
      />
      <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-300 flex flex-col">
        
        <header className="px-8 py-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-xl font-semibold text-slate-900 tracking-tight">Criar instância</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Provisionamento em tempo real</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-xl transition-all active:scale-90 cursor-pointer"
          >
            <XIcon size={20} />
          </button>
        </header>

        <div className="p-8 space-y-8">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <CpuIcon size={12} className="text-blue-500" /> ID do dispositivo
              </label>
              <input
                type="text"
                placeholder="Insira o serial ou identificador..."
                className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <LayersIcon size={12} className="text-blue-500" /> Definição de serviço
              </label>
              <div className="relative">
                <select 
                  defaultValue=""
                  className="w-full p-3.5 pr-10 text-sm font-bold rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="" disabled>Selecione um modelo...</option>
                  <option value="1">Alterar senha Wi-Fi 2.4GHz</option>
                  <option value="2">Configuração de WAN PPPoE</option>
                </select>
                <ChevronDownIcon size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest mb-3 ml-1">Variáveis do serviço</h3>
            <div className="bg-white border border-blue-100 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm transition-all hover:bg-blue-50/40 hover:border-blue-200 cursor-default">
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 border border-blue-100 shrink-0">
                <InfoIcon size={14} />
              </div>
              <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                Selecione uma definição de serviço com variáveis para preencher os valores.
              </p>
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
            Salvar instância
          </button>
        </footer>
        
      </div>
    </div>
  );
}

// --- PÁGINA PRINCIPAL ---
export default function InstanciasServico() {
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
            Instâncias de serviço
          </h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">
            Monitoramento de execuções ativas na rede
          </p>
        </div>
      </header>

      <div className="flex justify-end">
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer"
        >
          <PlusIcon size={18} />
          Nova instância
        </button>
      </div>

      {tableData.length > 0 ? (
        <div className={tableContainerClassName}>
          <div className={tableWrapperClassName}>
            <table className={tableClassName}>
              <thead className={tableHeaderRowClassName}>
                <tr>
                  <th className={tableHeaderCellClassName}>Status</th>
                  <th className={tableHeaderCellClassName}>Dispositivo</th>
                  <th className={tableHeaderCellClassName}>Serviço</th>
                  <th className={tableHeaderCellClassName}>Início</th>
                  <th className={`${tableHeaderCellClassName} text-right`}>Ações</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {tableData.map((item) => (
                  <tr key={item.id} className={tableRowClassName}>
                    <td className={tableCellClassName}>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                          <CpuIcon size={16} />
                        </div>
                        <span className="font-medium text-slate-800 text-sm group-hover:text-blue-700 transition-colors">{item.deviceId}</span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                        <PlayCircleIcon size={16} className="text-blue-500" />
                        {item.serviceName}
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-tight">
                        <ClockIcon size={14} />
                        {item.startTime}
                      </div>
                    </td>
                    <td className={`${tableCellClassName} text-right`}>
                      <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer">
                        <HistoryIcon size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
            <LayersIcon size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-900 tracking-tight">Nenhuma instância ativa</h3>
            <p className="text-sm text-slate-500 max-w-xs">
              Atualmente não existem processos de serviço sendo executados. Clique em "Nova instância" para iniciar.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 px-4 py-2.5 rounded-xl mt-2 animate-pulse cursor-default">
            <InfoIcon size={16} className="text-blue-500" />
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Aguardando novos provisionamentos</span>
          </div>
        </div>
      )}

      {/* MODAL */}
      <CriarInstanciaModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </div>
  );
}
