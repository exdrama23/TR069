import { useState, useEffect } from 'react';
import { 
  Network, 
  Activity, 
  ArrowDown, 
  ArrowUp, 
  AlertCircle, 
  RefreshCw,
  Info,
  Zap
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import api from '../../../services/api';

interface PortStats {
  rxBytes: number;
  txBytes: number;
  errors: number;
  drops: number;
}

interface DevicePort {
  id: string;
  name: string;
  type: 'WAN' | 'LAN' | 'VoIP' | 'Fiber';
  status: 'online' | 'offline';
  speed: string;
  duplex: string;
  macAddress: string | null;
  stats: PortStats;
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function PortsTab() {
  const { id } = useParams<{ id: string }>();
  const [ports, setPorts] = useState<DevicePort[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPorts = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/cpes/${id}/ports`);
      setPorts(data);
    } catch (err) {
      console.error('Erro ao buscar portas:', err);
      setError('Não foi possível carregar as informações das portas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPorts();
  }, [id]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-64 bg-white rounded-2xl border border-gray-100 shadow-sm" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm text-center px-6">
        <AlertCircle size={48} className="text-rose-500 mb-4" />
        <h3 className="text-lg font-bold text-gray-900 mb-2">{error}</h3>
        <button 
          onClick={fetchPorts}
          className="mt-4 flex items-center gap-2 text-blue-600 font-bold hover:underline"
        >
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <button
          onClick={fetchPorts}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50 rounded-xl transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Atualizar
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ports.map((port) => (
          <div key={port.id} className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-50 flex flex-col gap-6 transition-all hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`
                  p-3 rounded-xl transition-colors
                  ${port.status === 'online' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}
                `}>
                  <Network size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    {port.name}
                    <span className={`
                      text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full font-bold
                      ${port.type === 'WAN' ? 'bg-blue-100 text-blue-700' : port.type === 'VoIP' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}
                    `}>
                      {port.type}
                    </span>
                  </h3>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">{port.macAddress || 'MAC N/D'}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`
                  inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider
                  ${port.status === 'online' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}
                `}>
                  <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${port.status === 'online' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                  {port.status}
                </span>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                  {port.speed}Mbps • {port.duplex}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg text-blue-500 shadow-sm">
                  <ArrowDown size={16} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Download (RX)</p>
                  <p className="text-sm font-bold text-gray-700">{formatBytes(port.stats.rxBytes)}</p>
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg text-indigo-500 shadow-sm">
                  <ArrowUp size={16} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Upload (TX)</p>
                  <p className="text-sm font-bold text-gray-700">{formatBytes(port.stats.txBytes)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 px-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Erros de Link</span>
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-bold ${port.stats.errors > 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                    {port.stats.errors}
                  </span>
                  {port.stats.errors > 0 && <Activity size={14} className="text-rose-400 animate-pulse" />}
                </div>
              </div>
              <div className="flex flex-col gap-1 px-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Descartes (Drops)</span>
                <span className={`text-sm font-bold ${port.stats.drops > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {port.stats.drops}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-50 flex justify-between items-center text-[10px] text-gray-400 font-medium">
              <span className="flex items-center gap-1">
                <Zap size={10} className="text-amber-400" />
                Negociação: Automática
              </span>
              <span>VLAN: 100 (Default)</span>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-start gap-3">
        <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-blue-900">Sobre os dados das interfaces</p>
          <p className="text-[11px] text-blue-800 leading-relaxed">
            As estatísticas de tráfego e erros são acumulativas desde o último reboot do equipamento. 
            Algumas informações como Duplex e Velocidade dependem do suporte do hardware e da negociação com o dispositivo terminal conectado.
          </p>
        </div>
      </div>
    </div>
  );
}
