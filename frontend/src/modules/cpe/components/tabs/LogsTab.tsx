import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  Info,
  RefreshCw,
  Clock,
  AlertCircle,
  CheckCircle2,
  Search
} from 'lucide-react';
import { api } from '../../../../shared';

interface DeviceLog {
  level: string;
  message: string;
  timestamp: string;
}

export default function LogsTab() {
  const { id } = useParams<{ id: string }>();
  const [logs, setLogs] = useState<DeviceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/cpes/${id}/logs`);
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erro ao buscar logs:', err);
      setError('Não foi possível carregar os logs do dispositivo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [id]);

  const filteredLogs = logs.filter(log => {
    if (filter !== 'all' && log.level !== filter.toUpperCase()) return false;
    if (searchTerm && !log.message.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const getLevelIcon = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR': return <AlertCircle size={16} className="text-rose-500" />;
      case 'WARN': return <AlertTriangle size={16} className="text-amber-500" />;
      default: return <Info size={16} className="text-blue-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
        <RefreshCw size={32} className="text-blue-500 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">Carregando logs do dispositivo...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-slate-200 shadow-sm px-6 text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">{error}</h3>
        <button
          onClick={fetchLogs}
          className="mt-4 flex items-center gap-2 text-blue-600 font-bold hover:underline"
        >
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 text-blue-600">
            <FileText size={20} />
            <h3 className="font-bold text-base md:text-lg">Registros do Dispositivo</h3>
            <span className="text-xs text-slate-400 font-medium ml-2">({logs.length} eventos)</span>
          </div>

          <div className="flex gap-2">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Buscar nos logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none"
            >
              <option value="all">Todos</option>
              <option value="error">Erros</option>
              <option value="warn">Alertas</option>
              <option value="info">Info</option>
            </select>
          </div>
        </div>

        {filteredLogs.length > 0 ? (
          <div className="space-y-2">
            {filteredLogs.map((log, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${
                  log.level === 'ERROR'
                    ? 'bg-rose-50 border-rose-100'
                    : log.level === 'WARN'
                    ? 'bg-amber-50 border-amber-100'
                    : 'bg-slate-50 border-slate-100'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {getLevelIcon(log.level)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                      log.level === 'ERROR'
                        ? 'bg-rose-200 text-rose-800'
                        : log.level === 'WARN'
                        ? 'bg-amber-200 text-amber-800'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {log.level}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 break-words">{log.message}</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 shrink-0">
                  <Clock size={10} />
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 size={24} />
            </div>
            <p className="text-slate-500 text-sm font-medium">
              {searchTerm || filter !== 'all'
                ? 'Nenhum log encontrado para os filtros aplicados.'
                : 'Nenhum registro de evento encontrado para este dispositivo.'}
            </p>
          </div>
        )}
      </div>

      <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
        <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-blue-900">Sobre os registros</p>
          <p className="text-[11px] text-blue-800 leading-relaxed">
            Os logs são obtidos diretamente do GenieACS (eventos e falhas). 
            Alguns dispositivos podem não reportar todos os eventos dependendo do firmware e configuração.
          </p>
        </div>
      </div>
    </div>
  );
}



