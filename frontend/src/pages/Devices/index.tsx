import { 
  Search as SearchIcon, 
  Filter as FilterIcon, 
  Eye as EyeIcon, 
  RefreshCw as RefreshCwIcon, 
  X as XIcon, 
  Router as RouterIcon, 
  Activity as ActivityIcon, 
  Loader2 as Loader2Icon,
  SearchX as SearchXIcon
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useMemo, useEffect } from 'react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatUptime, formatSignal, getSignalColor } from '../../utils/formatters';
import type { ICpe } from '../../types/cpe.types';
import api from '../../services/api';

export default function DevicesList() {
  const [cpes, setCpes] = useState<ICpe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterModel, setFilterModel] = useState('Todos');

  const fetchCpes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/cpes');
      setCpes(data);
      setError(null);
    } catch (err: any) {
      console.error('Erro ao buscar CPEs:', err);
      setError('Não foi possível carregar a lista de dispositivos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCpes();
  }, []);

  const filteredCpes = useMemo(() => {
    return cpes.filter(cpe => {
      const matchesSearch = 
        (cpe.serialNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (cpe.pppoeUser?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (cpe.ipAddress || '').includes(searchTerm);
      
      const matchesStatus = filterStatus === 'Todos' || cpe.status === filterStatus;
      const matchesModel = filterModel === 'Todos' || cpe.modelName === filterModel;

      return matchesSearch && matchesStatus && matchesModel;
    });
  }, [cpes, searchTerm, filterStatus, filterModel]);

  const models = useMemo(() => {
    const uniqueModels = Array.from(new Set(cpes.map(c => c.modelName)));
    return ['Todos', ...uniqueModels];
  }, [cpes]);

  const clearFilters = () => {
    setSearchTerm('');
    setFilterStatus('Todos');
    setFilterModel('Todos');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">Dispositivos gerenciados</h2>
          <p className="text-slate-500 text-sm mt-1">
            Exibindo <span className="text-blue-600 font-medium">{filteredCpes.length}</span> de {cpes.length} unidades na rede
          </p>
        </div>
        <button 
          onClick={fetchCpes}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition-all shadow-lg shadow-blue-600/20 active:scale-95 w-full md:w-auto"
        >
          {loading ? <Loader2Icon className="animate-spin" size={18} /> : <RefreshCwIcon size={18} />}
          Sincronizar rede
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl text-sm font-medium animate-pulse">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex-1 relative group">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por S/N, PPPoE ou IP..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all placeholder:text-slate-400"
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center justify-center gap-2 px-6 py-3 border rounded-xl font-medium text-sm transition-all ${
              showFilters || filterStatus !== 'Todos' || filterModel !== 'Todos'
                ? 'bg-blue-50 border-blue-200 text-blue-600 shadow-sm shadow-blue-500/10' 
                : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'
            }`}
          >
            <FilterIcon size={18} />
            {showFilters ? 'Recolher painel' : 'Filtros avançados'}
          </button>
        </div>

        {showFilters && (
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/20 grid grid-cols-1 sm:grid-cols-3 gap-6 animate-in slide-in-from-top-4 fade-in duration-300 ease-out">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 ml-1">
                <ActivityIcon size={14} className="text-blue-500" /> Status de conexão
              </label>
              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all cursor-pointer"
              >
                <option value="Todos">Todos os status</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 ml-1">
                <RouterIcon size={14} className="text-blue-500" /> Modelo do equipamento
              </label>
              <select 
                value={filterModel}
                onChange={(e) => setFilterModel(e.target.value)}
                className="w-full px-4 py-2.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all cursor-pointer"
              >
                {models.map(model => (
                  <option key={model} value={model}>{model === 'Todos' ? 'Todos os modelos' : model}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1">
              <button 
                onClick={clearFilters}
                className="flex items-center gap-2 text-red-500 hover:text-red-600 text-xs font-semibold px-2 py-2 transition-colors group"
              >
                <XIcon size={16} className="group-hover:rotate-90 transition-transform" />
                Resetar filtros
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
          <table className="w-full text-left border-collapse min-w-225\">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200">
                <th className="px-6 py-5 text-xs font-semibold text-slate-500">Status</th>
                <th className="px-6 py-5 text-xs font-semibold text-slate-500">Dispositivo / S/N</th>
                <th className="px-6 py-5 text-xs font-semibold text-slate-500">Contrato / PPPoE</th>
                <th className="px-6 py-5 text-xs font-semibold text-slate-500">Nível de sinal</th>
                <th className="px-6 py-5 text-xs font-semibold text-slate-500">Tempo online</th>
                <th className="px-6 py-5 text-xs font-semibold text-slate-500 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-4">
                      <div className="relative">
                        <Loader2Icon className="animate-spin text-blue-600" size={48} />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <RouterIcon size={16} className="text-blue-400" />
                        </div>
                      </div>
                      <span className="text-sm font-medium animate-pulse">Mapeando rede...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCpes.length > 0 ? (
                filteredCpes.map((cpe) => (
                  <tr key={cpe.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-6 py-5">
                      <StatusBadge status={cpe.status} />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-800 text-sm group-hover:text-blue-700 transition-colors">{cpe.serialNumber}</span>
                        <span className="text-xs text-slate-500">{cpe.modelName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700">{cpe.pppoeUser || 'N/A'}</span>
                        <span className="text-xs text-slate-400 font-mono">{cpe.ipAddress}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${getSignalColor(cpe.opticalSignal).replace('text-', 'bg-')}`} />
                        <span className={`text-sm font-semibold ${getSignalColor(cpe.opticalSignal)}`}>
                          {formatSignal(cpe.opticalSignal)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-sm font-medium text-slate-600">
                      {formatUptime(cpe.uptime)}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <Link 
                        to={`/devices/${cpe.id}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50/50 hover:bg-blue-600 hover:text-white transition-all rounded-lg active:scale-90"
                      >
                        <EyeIcon size={14} /> Detalhes
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-24 text-center">
                    <div className="flex flex-col items-center gap-3 opacity-50">
                      <SearchXIcon size={48} className="text-slate-300" />
                      <div className="flex flex-col">
                        <span className="text-base font-semibold text-slate-900">Nenhum dispositivo</span>
                        <p className="text-sm text-slate-500 mt-1">Refine seus termos de busca ou filtros</p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
