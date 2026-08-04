import { useState, useEffect, useCallback } from 'react';
import { 
  ArrowLeft as ArrowLeftIcon, 
  Plus as PlusIcon, 
  ChevronDown as ChevronDownIcon,
  X as XIcon,
  Layers as LayersIcon,
  Clock as ClockIcon,
  Loader2 as Loader2Icon,
  AlertCircle as AlertCircleIcon,
  CheckCircle as CheckCircleIcon,
  XCircle as XCircleIcon,
  RefreshCw as RefreshCwIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName } from '../../shared';
import { useToast } from '../../hooks/useToast';

interface ServiceDefinition {
  _id: string;
  name: string;
  variables?: Record<string, unknown>[];
}

interface ServiceInstance {
  _id: string;
  definitionId: { _id: string; name: string; language?: string } | string;
  deviceId: string;
  serialNumber?: string;
  variableValues: Record<string, string>;
  status: 'pending' | 'running' | 'success' | 'failed';
  logs: { time: string; message: string }[];
  startedAt?: string;
  completedAt?: string;
  createdAt?: string;
}

const statusConfig: Record<string, { label: string; class: string; icon: React.ComponentType<{ size?: number }> }> = {
  pending:  { label: 'Pendente',  class: 'bg-amber-50 text-amber-700 border-white', icon: ClockIcon },
  running:  { label: 'Executando', class: 'bg-blue-50 text-blue-700 border-white', icon: RefreshCwIcon },
  success:  { label: 'Sucesso',   class: 'bg-emerald-50 text-emerald-700 border-white', icon: CheckCircleIcon },
  failed:   { label: 'Falha',     class: 'bg-rose-50 text-rose-700 border-white', icon: XCircleIcon },
};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function CriarInstanciaModal({ isOpen, onClose, onSaved }: ModalProps) {
  const [definitions, setDefinitions] = useState<ServiceDefinition[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [definitionId, setDefinitionId] = useState('');
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [selectedDefVars, setSelectedDefVars] = useState<Record<string, unknown>[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingDefs, setLoadingDefs] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDeviceId('');
      setDefinitionId('');
      setVariableValues({});
      setSelectedDefVars([]);
      setError(null);
      fetchDefinitions();
    }
  }, [isOpen]);

  const fetchDefinitions = async () => {
    setLoadingDefs(true);
    try {
      const res = await api.get('/services/definitions');
      setDefinitions(res.data);
    } catch {
      setDefinitions([]);
    } finally {
      setLoadingDefs(false);
    }
  };

  const handleDefChange = (defId: string) => {
    setDefinitionId(defId);
    const def = definitions.find(d => d._id === defId);
    setSelectedDefVars(def?.variables || []);
    setVariableValues({});
  };

  const handleSave = async () => {
    if (!deviceId.trim()) { setError('ID do dispositivo é obrigatório'); return; }
    if (!definitionId) { setError('Selecione uma definição de serviço'); return; }
    setSaving(true);
    setError(null);
    try {
      await api.post('/services/instances', { definitionId, deviceId: deviceId.trim(), variableValues });
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao criar instância');
    } finally {
      setSaving(false);
    }
  };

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

        {error && (
          <div className="px-8 pt-4">
            <div className="bg-rose-50 border border-rose-100 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium">
              <AlertCircleIcon size={18} />
              {error}
            </div>
          </div>
        )}

        <div className="p-8 space-y-8">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">ID do dispositivo</label>
              <input
                type="text"
                value={deviceId}
                onChange={e => setDeviceId(e.target.value)}
                placeholder="Insira o serial ou identificador..."
                className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">Definição de serviço</label>

              <div className="relative">
                <select
                  value={definitionId}
                  onChange={e => handleDefChange(e.target.value)}
                  className="w-full p-3.5 pr-10 text-sm font-bold rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="">Selecione um modelo...</option>
                  {loadingDefs ? (
                    <option disabled>Carregando...</option>
                  ) : (
                    definitions.map(d => (
                      <option key={d._id} value={d._id}>{d.name}</option>
                    ))
                  )}
                </select>
                <ChevronDownIcon size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest mb-3 ml-1">Variáveis do serviço</h3>
            {selectedDefVars.length === 0 ? (
              <div className="bg-white border border-blue-100 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm transition-all hover:bg-blue-50/40 hover:border-blue-200 cursor-default">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 border border-blue-100 shrink-0">
                  <AlertCircleIcon size={14} />
                </div>
                <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                  Selecione uma definição de serviço com variáveis para preencher os valores.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {(selectedDefVars as Array<{ key: string; label?: string; required?: boolean; type?: string }>).map((v) => (
                  <div key={v.key} className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                      {v.label || v.key}
                      {v.required && <span className="text-rose-500 ml-1">*</span>}
                    </label>
                    {v.type === 'boolean' ? (
                      <select
                        value={variableValues[v.key] || 'false'}
                        onChange={e => setVariableValues(p => ({ ...p, [v.key]: e.target.value }))}
                        className="w-full p-3.5 text-sm font-bold rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="true">Verdadeiro</option>
                        <option value="false">Falso</option>
                      </select>
                    ) : (
                      <input
                        type={v.type === 'number' ? 'number' : 'text'}
                        value={variableValues[v.key] || ''}
                        onChange={e => setVariableValues(p => ({ ...p, [v.key]: e.target.value }))}
                        placeholder={`Valor para ${v.key}`}
                        className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="px-8 py-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2Icon size={14} className="animate-spin inline mr-1" /> : null}
            {saving ? 'Salvando...' : 'Salvar instância'}
          </button>
        </footer>
        
      </div>
    </div>
  );
}

function InstanceStatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] || { label: status, class: 'bg-slate-50 text-slate-700 border-slate-200', icon: AlertCircleIcon };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${cfg.class}`}>
      <Icon size={12} />
      {cfg.label}
    </span>
  );
}

export default function InstanciasServico() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [instances, setInstances] = useState<ServiceInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const fetchInstances = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await api.get('/services/instances');
      setInstances(res.data);
    } catch (err: unknown) {
      setListError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao carregar instâncias');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  const getDefinitionName = (inst: ServiceInstance): string => {
    if (typeof inst.definitionId === 'object' && inst.definitionId?.name) {
      return inst.definitionId.name;
    }
    return 'Definição removida';
  };

  const formatDate = (dateStr?: string): string => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleString('pt-BR');
  };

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

      {listError && (
        <div className="bg-rose-50 border border-rose-100 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium">
          <AlertCircleIcon size={18} />
          {listError}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <Loader2Icon size={32} className="animate-spin text-slate-300" />
          <p className="text-sm text-slate-500">Carregando instâncias...</p>
        </div>
      ) : instances.length > 0 ? (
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
                {instances.map((item) => (
                  <tr key={item._id} className={tableRowClassName}>
                    <td className={tableCellClassName}>
                      <InstanceStatusBadge status={item.status} />
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-slate-800 text-sm group-hover:text-blue-700 transition-colors">{item.deviceId}</span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                        {getDefinitionName(item)}
                        {typeof item.definitionId === 'object' && item.definitionId?.language && (
                          <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase tracking-wider ml-1">
                            {item.definitionId.language}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-tight">
                        <ClockIcon size={14} />
                        {formatDate(item.startedAt || item.createdAt)}
                      </div>
                    </td>
                    <td className={`${tableCellClassName} text-right`}>
                      <button
                        onClick={async () => {
                          try {
                            await api.post(`/services/instances/${item._id}/retry`);
                            addToast('success', 'Reexecutando', `Instância ${item.deviceId} foi reenfileirada.`);
                            fetchInstances();
                          } catch {
                            addToast('error', 'Erro', 'Falha ao reexecutar instância.');
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all cursor-pointer"
                        title="Reexecutar"
                      >
                        <RefreshCwIcon size={18} />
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
          <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 px-4 py-2.5 rounded-xl mt-2 cursor-default">
            <AlertCircleIcon size={16} className="text-blue-500" />
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Aguardando novos provisionamentos</span>
          </div>
        </div>
      )}

      <CriarInstanciaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={fetchInstances}
      />
    </div>
  );
}

