import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  RefreshCw, 
  Power, 
  Wifi, 
  ShieldCheck,
  Edit2,
  Lock,
  XCircle
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import ComingSoon from '../../components/common/ComingSoon';
import { useCpeActions } from '../../hooks/useCpeActions';
import { useCpeDetail } from '../../hooks/useCpeData';
import api from '../../services/api';
import NavigationTabs from './NavigationTabs';
import WifiTab from './tabs/WifiTab';
import DiagnosticTab from './tabs/DiagnosticTab';
import HistoryTab from './tabs/HistoryTab';
import ConnectedDevicesTab from './tabs/ConnectedDevicesTab';
import SurveyTab from './tabs/SurveyTab';
import ActionsTab from './tabs/ActionsTab';
import PortsTab from './tabs/PortsTab';
import LogsTab from './tabs/LogsTab';
import LocationTab from './tabs/LocationTab';
import DiscoveryTab from './tabs/DiscoveryTab';
import CustomRpcsTab from './tabs/CustomRpcsTab';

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
  
  const [activeTab, setActiveTab] = useState('wifi');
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
    const success = await updateWifi(cpe.id, editingWifi.radio, newSsid);
    if (success) setIsWifiModalOpen(false);
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 h-[400px] bg-white rounded-xl border border-slate-200 animate-pulse" />
          <div className="lg:col-span-1 h-[400px] bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      );
    }

    if (isError || (!cpe && !isLoading)) {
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

    if (activeTab === 'wifi') {
      return <WifiTab />;
    }

    if (activeTab === 'survey') {
      return <SurveyTab />;
    }

    if (activeTab === 'actions') {
      return <ActionsTab />;
    }

    if (activeTab === 'ports') {
      return <PortsTab />;
    }

    if (activeTab === 'devices') {
      return <ConnectedDevicesTab />;
    }

    if (activeTab === 'diagnostic') {
      return <DiagnosticTab />;
    }

    if (activeTab === 'history') {
      return <HistoryTab serialNumber={cpe?.serialNumber || ''} />;
    }

    if (activeTab === 'logs') {
      return <LogsTab />;
    }

    if (activeTab === 'location') {
      return <LocationTab />;
    }

    if (activeTab === 'discovery') {
      return <DiscoveryTab />;
    }

    if (activeTab === 'custom-rpcs') {
      return <CustomRpcsTab />;
    }

    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm min-h-[400px]">
        <ComingSoon />
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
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
              <h2 className="text-xl font-bold text-slate-900 truncate">{cpe?.serialNumber || id}</h2>
              {cpe && <StatusBadge status={cpe.status} />}
            </div>
            {cpe ? (
              <p className="text-slate-500 text-xs md:text-sm truncate">{cpe.modelName} • {cpe.softwareVersion} • {cpe.macAddress}</p>
            ) : (
              <p className="text-slate-500 text-xs md:text-sm">Carregando informações...</p>
            )}
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={() => cpe && sync(cpe.id)}
            disabled={isSyncing || !cpe || cpe.status === 'Offline'}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 px-4 py-2.5 rounded-lg font-bold text-xs md:text-sm transition-colors"
          >
            <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
            {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
          </button>
          <button 
            onClick={() => cpe && reboot(cpe.id)}
            disabled={isRebooting || !cpe || cpe.status === 'Offline'}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white px-4 py-2.5 rounded-lg font-bold text-xs md:text-sm transition-colors shadow-sm"
          >
            <Power size={16} className={isRebooting ? 'animate-pulse' : ''} />
            {isRebooting ? 'Reiniciando...' : 'Reboot'}
          </button>
        </div>
      </div>

      <NavigationTabs activeTab={activeTab} setActiveTab={setActiveTab} />

      {renderContent()}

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
              {isUpdatingWifi ? <RefreshCw size={18} className="animate-spin" /> : <SaveIcon size={18} />}
              {isUpdatingWifi ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function SaveIcon({ size }: { size: number }) {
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
