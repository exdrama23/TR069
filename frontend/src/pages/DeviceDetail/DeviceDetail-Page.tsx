import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  RefreshCw, 
  Power, 
  Wifi, 
  Network, 
  Cpu, 
  Signal, 
  ShieldCheck,
  TrendingDown,
  Edit2,
  Lock,
  XCircle
} from 'lucide-react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { StatusBadge } from '../../components/ui/Alert-Badge';
import { Modal } from '../../components/ui/Modal-Dialog';
import { useCpeActions } from '../../hooks/mutations/useCpeMutations-DeviceActions';
import { useCpeDetail } from '../../hooks/queries/useCpeQueries-DeviceQueries';
import { api } from '../../api/client';
import { formatSignal, getSignalColor } from '../../utils/formatters-DateFormatters';

const signalHistory = [
  { time: '22:00', dbm: -18.2 },
  { time: '00:00', dbm: -18.5 },
  { time: '02:00', dbm: -18.4 },
  { time: '04:00', dbm: -19.1 },
  { time: '06:00', dbm: -20.5 },
  { time: '08:00', dbm: -18.6 },
  { time: '10:00', dbm: -18.5 },
];

interface IOperationLog {
  id: string;
  time: string;
  action: string;
  user: string;
  status: 'Sucesso' | 'Falha';
  details: string;
}

export default function DeviceDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: cpe, isLoading, isError } = useCpeDetail(id || '');
  const { reboot, sync, updateWifi, isRebooting, isSyncing, isUpdatingWifi } = useCpeActions();
  
  const [logs, setLogs] = useState<IOperationLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [selectedLog, setSelectedLog] = useState<IOperationLog | null>(null);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  useEffect(() => {
    const fetchLogs = async () => {
      if (!id) return;
      try {
        const { data } = await api.get(`/audit/device/${id}`);
        const mappedLogs = data.map((log: any) => ({
          id: log._id, 
          time: new Date(log.timestamp).toLocaleString(),
          action: log.action,
          user: log.user,
          status: log.status || 'Sucesso',
          details: log.details || 'Sem detalhes técnicos'
        }));
        setLogs(mappedLogs);
      } catch (err) {
        console.error('Erro ao buscar histórico do dispositivo:', err);
      } finally {
        setLoadingLogs(false);
      }
    };
    fetchLogs();
  }, [id, isRebooting, isSyncing]); 
  
  
  const [isWifiModalOpen, setIsWifiModalOpen] = useState(false);
  const [editingWifi, setEditingWifi] = useState<{ radio: '2.4GHz' | '5GHz', ssid: string } | null>(null);
  const [newSsid, setNewSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');

  const handleOpenWifiEdit = (radio: '2.4GHz' | '5GHz', currentSsid: string) => {
    setEditingWifi({ radio, ssid: currentSsid });
    setNewSsid(currentSsid);
    setWifiPassword('');
    setIsWifiModalOpen(true);
  };

  const handleSaveWifi = async () => {
    if (!editingWifi || !cpe) return;
    const success = await updateWifi(cpe.serialNumber, editingWifi.radio, newSsid);
    if (success) setIsWifiModalOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-16 bg-white rounded-xl border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 h-100 bg-white rounded-xl border border-slate-200 animate-pulse" />
          <div className="lg:col-span-1 h-100 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !cpe) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-slate-200 shadow-sm text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-4">
          <XCircle size={32} />
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">Dispositivo não encontrado</h3>
        <p className="text-slate-500 mb-6">Não foi possível carregar os detalhes deste dispositivo no momento.</p>
        <button 
          onClick={() => navigate('/devices')}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors"
        >
          Voltar para Lista
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Header com back button e título */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/devices')}
            className="p-2 hover:bg-slate-200 rounded-full transition-colors shrink-0"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900 truncate">{cpe.serialNumber}</h2>
              <StatusBadge status={cpe.status} />
            </div>
            <p className="text-slate-500 text-xs md:text-sm truncate">{cpe.modelName} • {cpe.softwareVersion} • {cpe.macAddress}</p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={() => sync(cpe.serialNumber)}
            disabled={isSyncing || cpe.status === 'Offline'}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 px-4 py-2.5 rounded-lg font-bold text-xs md:text-sm transition-colors"
          >
            <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
            {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
          </button>
          <button 
            onClick={() => reboot(cpe.serialNumber)}
            disabled={isRebooting || cpe.status === 'Offline'}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white px-4 py-2.5 rounded-lg font-bold text-xs md:text-sm transition-colors shadow-sm"
          >
            <Power size={16} className={isRebooting ? 'animate-pulse' : ''} />
            {isRebooting ? 'Reiniciando...' : 'Reboot'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Gráficos e Informações Principais */}
        <div className="lg:col-span-3 bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2 text-blue-600">
              <Signal size={18} />
              <h3 className="font-bold text-sm md:text-base">Histórico de Sinal (RX)</h3>
            </div>
            <div className="flex items-center gap-3 text-[10px] md:text-xs">
              <span className={`${getSignalColor(cpe.opticalSignal)} font-bold bg-slate-50 px-2 py-1 rounded border border-slate-100`}>
                Atual: {formatSignal(cpe.opticalSignal)}
              </span>
              <span className="text-slate-400 flex items-center gap-1"><TrendingDown size={12} /> Oscil.: 2.3 dB</span>
            </div>
          </div>
          <div className="h-62.5 md:h-75 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={signalHistory}>
                <defs>
                  <linearGradient id="colorDbm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis domain={[-35, -15]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} unit="dBm" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }} />
                <Area type="monotone" dataKey="dbm" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorDbm)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {}
        <div className="flex flex-col gap-4 md:gap-6 lg:col-span-1">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-4 text-indigo-600">
              <Network size={18} />
              <h3 className="font-bold text-sm md:text-base">Rede & Latência</h3>
            </div>
            <div className="space-y-4 text-xs md:text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Latência (Ping)</p>
                  <p className={`font-bold ${cpe.latency > 150 ? 'text-amber-500' : 'text-emerald-600'}`}>{cpe.latency}ms</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Perda Pacotes</p>
                  <p className={`font-bold ${cpe.packetLoss > 0 ? 'text-rose-500' : 'text-emerald-600'}`}>{cpe.packetLoss}%</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Download (RX)</p>
                  <p className="font-bold text-blue-600">{cpe.trafficRx.toFixed(1)} Mbps</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Upload (TX)</p>
                  <p className="font-bold text-indigo-600">{cpe.trafficTx.toFixed(1)} Mbps</p>
                </div>
              </div>
              <div>
                <p className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Usuário PPPoE</p>
                <p className="font-semibold text-slate-800 truncate">{cpe.pppoeUser}</p>
              </div>
              <div>
                <p className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Endereço IP</p>
                <p className="font-semibold text-slate-800 truncate">{cpe.ipAddress}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-4 text-purple-600">
              <Cpu size={18} />
              <h3 className="font-bold text-sm md:text-base">Performance</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-slate-500 uppercase font-bold tracking-wider">CPU</span>
                  <span className="font-bold">{cpe.cpuUsage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-purple-500 h-full transition-all duration-500" style={{ width: `${cpe.cpuUsage}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-slate-500 uppercase font-bold tracking-wider">Memória</span>
                  <span className="font-bold">{cpe.memUsage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-purple-500 h-full transition-all duration-500" style={{ width: `${cpe.memUsage}%` }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {}
        <div className="lg:col-span-2 bg-white p-5 md:p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-amber-500">
              <Wifi size={18} />
              <h3 className="font-bold text-sm md:text-base">Wi-Fi (SSID)</h3>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 group relative">
              <div className="flex justify-between items-start mb-2">
                <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-bold rounded">2.4 GHz</span>
                <span className="text-[10px] text-slate-400">{cpe.wifi24.clients} cl.</span>
              </div>
              <p className="font-bold text-slate-800 text-sm truncate">{cpe.wifi24.ssid}</p>
              <div className="flex items-center justify-between mt-2">
                <p className="text-[10px] text-slate-500 uppercase">Canal: {cpe.wifi24.channel}</p>
                <button 
                  onClick={() => handleOpenWifiEdit('2.4GHz', cpe.wifi24.ssid)}
                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Edit2 size={14} />
                </button>
              </div>
            </div>
            {}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 group relative">
              <div className="flex justify-between items-start mb-2">
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-bold rounded">5 GHz</span>
                <span className="text-[10px] text-slate-400">{cpe.wifi5.clients} cl.</span>
              </div>
              <p className="font-bold text-slate-800 text-sm truncate">{cpe.wifi5.ssid}</p>
              <div className="flex items-center justify-between mt-2">
                <p className="text-[10px] text-slate-500 uppercase">Canal: {cpe.wifi5.channel}</p>
                <button 
                  onClick={() => handleOpenWifiEdit('5GHz', cpe.wifi5.ssid)}
                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Edit2 size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {}
        <div className="lg:col-span-2 bg-white p-5 md:p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-6 text-slate-700">
            <ShieldCheck size={18} />
            <h3 className="font-bold text-sm md:text-base">Histórico de Operações</h3>
          </div>
          <div className="space-y-3">
            {loadingLogs ? (
              <div className="flex items-center justify-center py-8 text-slate-400 text-xs italic">
                <RefreshCw size={14} className="animate-spin mr-2" /> Carregando histórico...
              </div>
            ) : logs.length > 0 ? (
              logs.map((log) => (
                <div key={log.id} className="flex items-center justify-between p-2.5 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition-all">
                  <div className="flex gap-3 min-w-0">
                    <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${log.status === 'Sucesso' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-xs md:text-sm truncate">{log.action}</p>
                      <p className="text-[10px] text-slate-400 truncate">{log.time} • {log.user}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => { setSelectedLog(log); setIsLogModalOpen(true); }}
                    className="text-blue-600 text-[10px] md:text-xs font-bold hover:underline shrink-0"
                  >
                    Ver
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs italic">
                Nenhuma operação registrada para este dispositivo.
              </div>
            )}
          </div>
        </div>
      </div>

      {}
      <Modal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} title="Detalhes da Operação">
        {selectedLog && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="p-3 bg-blue-100 text-blue-600 rounded-lg shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{selectedLog.action}</h4>
                <p className="text-xs text-slate-500">Operação via Dashboard NOC</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Horário</span>
                <span className="text-sm font-semibold text-slate-700">{selectedLog.time}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Operador</span>
                <span className="text-sm font-semibold text-slate-700">{selectedLog.user}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Logs Técnicos</span>
              <div className="p-4 bg-slate-900 rounded-lg">
                <code className={`text-xs font-mono leading-relaxed ${selectedLog.status === 'Sucesso' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  [{selectedLog.status.toUpperCase()}] {selectedLog.details}
                </code>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {}
      <Modal isOpen={isWifiModalOpen} onClose={() => setIsWifiModalOpen(false)} title={`Configurar Wi-Fi ${editingWifi?.radio}`}>
        <div className="flex flex-col gap-5">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-start gap-3">
            <div className="p-2 bg-white rounded-lg text-amber-600 shadow-sm shrink-0">
              <Wifi size={20} />
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">
              As alterações de Wi-Fi serão enviadas via comando TR-069. A conexão dos dispositivos sem fio poderá cair temporariamente.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                Nome da Rede (SSID)
              </label>
              <input 
                type="text" 
                value={newSsid}
                onChange={(e) => setNewSsid(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                Nova Senha (WPA2-PSK)
                <Lock size={12} />
              </label>
              <input 
                type="password" 
                placeholder="Mínimo 8 caracteres"
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              onClick={() => setIsWifiModalOpen(false)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={handleSaveWifi}
              disabled={isUpdatingWifi || newSsid.length < 3 || (wifiPassword.length > 0 && wifiPassword.length < 8)}
              className="flex-2 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-colors shadow-sm"
            >
              {isUpdatingWifi ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
              {isUpdatingWifi ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


function Save({ size }: { size: number }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  );
}
