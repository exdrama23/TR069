import { useState, useEffect } from 'react';
import { 
  Power, 
  Loader2,
  RefreshCw, 
  Wifi, 
  Smartphone,
  Terminal, 
  Play, 
  Calendar, 
  Search,
  Key,
  Radio,
  History,
  Activity,
  CheckCircle2,
  XCircle,
  Info,
  ShieldCheck
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useCpeActions } from '../../../cpe/hooks/useCpeActions';
import { useCpeDetail } from '../../../cpe/hooks/useCpeData';
import { api, Modal } from '../../../../shared';
import { ServiceCard } from '../../../../components/ui/service-card';

export interface AuditLogEntry {
  id: string;
  action: string;
  user: string;
  timestamp: string;
  status: string;
  details: string;
}

export default function ActionsTab() {
  const { id } = useParams<{ id: string }>();
  const { data: cpe } = useCpeDetail(id || '');
  const { reboot, sync, isRebooting, isSyncing } = useCpeActions();
  
  const [history, setHistory] = useState<AuditLogEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  
  // Modais de ação
  const [isTr069ModalOpen, setIsTr069ModalOpen] = useState(false);
  const [tr069Param, setTr069Param] = useState('');
  const [tr069Value, setTr069Value] = useState('');
  const [isSendingTr069, setIsSendingTr069] = useState(false);

  // Novos modais e estados
  const [isWifiModalOpen, setIsWifiModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isDiagLoading, setIsDiagLoading] = useState(false);
  const [isClientRefreshing, setIsClientRefreshing] = useState(false);

  const [wifiRadio, setWifiRadio] = useState<'2.4GHz' | '5GHz'>('2.4GHz');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiChannel, setWifiChannel] = useState('auto');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduleAction, setScheduleAction] = useState('reboot');

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const fetchHistory = async () => {
    if (!id) return;
    setLoadingHistory(true);
    try {
      const { data } = await api.get(`/audit/device/${id}`);
      setHistory(data.map((log: Record<string, unknown>) => ({
        id: log._id,
        action: log.action,
        user: log.user,
        timestamp: log.timestamp,
        status: log.status || 'Sucesso',
        details: log.details
      })));
    } catch (err) {
      console.error('Erro ao buscar histórico:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    if (cpe) {
      setWifiSsid(wifiRadio === '2.4GHz' ? cpe.wifi24?.ssid : cpe.wifi5?.ssid);
      setWifiChannel(wifiRadio === '2.4GHz' ? String(cpe.wifi24?.channel) : String(cpe.wifi5?.channel));
    }
  }, [id, isRebooting, isSyncing, cpe, wifiRadio]);

  const handleAction = async (actionName: string, executeFn: () => Promise<unknown>) => {
    try {
      await executeFn();
      fetchHistory();
    } catch (err) {
      console.error(`Erro na ação ${actionName}:`, err);
    }
  };

  const runQuickDiag = async () => {
    setIsDiagLoading(true);
    await handleAction('Diagnóstico Rápido', async () => {
      await api.get(`/cpes/${id}/health`);
    });
    setIsDiagLoading(false);
  };

  const refreshClients = async () => {
    setIsClientRefreshing(true);
    await handleAction('Atualizar Clientes', async () => {
      await api.get(`/cpes/${id}/connected-devices`);
    });
    setIsClientRefreshing(false);
  };

  const handleSendTr069 = async () => {
    if (!id || !tr069Param) return;
    setIsSendingTr069(true);
    await handleAction(`TR-069: ${tr069Param}`, async () => {
      await api.post(`/cpes/custom-rpc`, { 
        deviceId: id, 
        parameter: tr069Param, 
        value: tr069Value 
      });
    });
    setIsSendingTr069(false);
    setIsTr069ModalOpen(false);
  };

  const handleWifiUpdate = async () => {
    setIsSendingTr069(true);
    await handleAction(`Alterar SSID ${wifiRadio}`, async () => {
      await api.post(`/cpes/${id}/wifi`, { radio: wifiRadio, ssid: wifiSsid });
    });
    setIsSendingTr069(false);
    setIsWifiModalOpen(false);
  };

  const handlePasswordUpdate = async () => {
    setIsSendingTr069(true);
    await handleAction(`Alterar Senha ${wifiRadio}`, async () => {
      await api.post(`/cpes/${id}/wifi/password`, { radio: wifiRadio, password: wifiPassword });
    });
    setIsSendingTr069(false);
    setIsPasswordModalOpen(false);
  };

  const handleChannelUpdate = async () => {
    setIsSendingTr069(true);
    await handleAction(`Alterar Canal ${wifiRadio}`, async () => {
      await api.post(`/cpes/${id}/wifi/channel`, { radio: wifiRadio, channel: wifiChannel });
    });
    setIsSendingTr069(false);
    setIsChannelModalOpen(false);
  };

  const handleScheduleAction = async () => {
    setIsSendingTr069(true);
    await handleAction(`Agendar ${scheduleAction}`, async () => {
      await api.post(`/cpes/schedule`, { deviceId: id, action: scheduleAction, time: scheduleTime });
    });
    setIsSendingTr069(false);
    setIsScheduleModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Bloco 1: Ações Rápidas */}
      <div>
        <div className="flex items-center gap-2 mb-4 text-gray-800">
          <h3 className="font-bold text-base">Ações Rápidas de Diagnóstico</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ServiceCard 
            title="Sincronizar" 
            description="Força a leitura completa de todos os parâmetros via TR-069."
            icon={<RefreshCw size={20} />}
            onClick={() => cpe && sync(cpe.id)}
            isLoading={isSyncing}
            disabled={cpe?.status === 'Offline'}
          />
          <ServiceCard 
            title="Diagnóstico Rápido" 
            description="Executa testes de ping, latência e sinal em sequência."
            icon={<Activity size={20} />}
            onClick={runQuickDiag}
            isLoading={isDiagLoading}
            disabled={cpe?.status === 'Offline'}
          />
          <ServiceCard 
            title="Consultar Clientes" 
            description="Atualiza a tabela de dispositivos conectados no momento."
            icon={<Smartphone size={20} />}
            onClick={refreshClients}
            isLoading={isClientRefreshing}
            disabled={cpe?.status === 'Offline'}
          />
          <ServiceCard 
            title="Reiniciar (Reboot)" 
            description="Envia comando de reinicialização remota para o equipamento."
            icon={<Power size={20} />}
            onClick={() => cpe && reboot(cpe.id)}
            isLoading={isRebooting}
            variant="red"
            disabled={cpe?.status === 'Offline'}
          />
        </div>
      </div>

      {/* Bloco 2: Configuração de Rede */}
      <div>
        <div className="flex items-center gap-2 mb-4 text-gray-800">
          <h3 className="font-bold text-base">Configuração de Rede & Wi-Fi</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ServiceCard 
            title="Alterar Wi-Fi" 
            description="Modificar SSID e visibilidade das redes sem fio."
            icon={<Wifi size={20} />}
            onClick={() => setIsWifiModalOpen(true)}
            disabled={cpe?.status === 'Offline'}
          />
          <ServiceCard 
            title="Trocar Senha" 
            description="Alterar a chave de segurança WPA2 das redes Wi-Fi."
            icon={<Key size={20} />}
            onClick={() => setIsPasswordModalOpen(true)}
            disabled={cpe?.status === 'Offline'}
          />
          <ServiceCard 
            title="Mudar Canal" 
            description="Selecionar manualmente o canal de operação (2.4G/5G)."
            icon={<Radio size={20} />}
            onClick={() => setIsChannelModalOpen(true)}
            disabled={cpe?.status === 'Offline'}
          />
        </div>
      </div>

      {/* Bloco 3: Ferramentas Avançadas */}
      <div>
        <div className="flex items-center gap-2 mb-4 text-gray-800">
          <Terminal size={18} className="text-[#c76236]" />
          <h3 className="font-bold text-base">Ferramentas Avançadas</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ServiceCard 
            title="Comando TR-069" 
            description="Enviar setParameterValues manualmente para qualquer objeto."
            icon={<Play size={20} />}
            onClick={() => setIsTr069ModalOpen(true)}
            variant="gray"
            disabled={cpe?.status === 'Offline'}
          />
          <ServiceCard 
            title="Agendar Tarefa" 
            description="Programar ações (reboot, firmware) para horários específicos."
            icon={<Calendar size={20} />}
            onClick={() => setIsScheduleModalOpen(true)}
            variant="gray"
          />
          <ServiceCard 
            title="Consultar Logs" 
            description="Buscar logs internos do firmware para depuração profunda."
            icon={<Search size={20} />}
            onClick={() => handleAction('Consultar Logs', async () => {
              await api.get(`/cpes/${id}/logs`);
              await new Promise(resolve => setTimeout(resolve, 1500));
            })} 
            variant="gray"
            disabled={cpe?.status === 'Offline'}
          />
        </div>
      </div>

      {/* Bloco 4: Histórico de Execuções */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-2">
            <History size={18} className="text-gray-400" />
            <h3 className="font-bold text-gray-800 text-base">Histórico Recente de Ações</h3>
          </div>
          <button 
            onClick={fetchHistory}
            className="text-xs font-bold text-[#c76236] hover:underline flex items-center gap-1"
          >
            <RefreshCw size={12} /> Atualizar
          </button>
        </div>
        
        <div className="divide-y divide-gray-50">
          {loadingHistory ? (
            <div className="p-12 flex flex-col items-center justify-center text-gray-400 gap-3">
              <Loader2 size={24} className="animate-spin text-[#c76236]" />
              <p className="text-xs font-medium italic">Carregando histórico de operações...</p>
            </div>
          ) : history.length > 0 ? (
            history.map((log) => (
              <div key={log.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`mt-1 p-1.5 rounded-lg ${log.status === 'Sucesso' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                    {log.status === 'Sucesso' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-800 text-sm truncate">{log.action}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Executado por <span className="font-semibold">{log.user}</span> em {new Date(log.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${log.status === 'Sucesso' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {log.status}
                  </span>
                  <button 
                    onClick={() => { setSelectedLog(log); setIsLogModalOpen(true); }}
                    className="text-[10px] text-[#c76236] font-bold hover:underline mt-1"
                  >
                    Ver Detalhes
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 flex flex-col items-center justify-center text-gray-400 gap-2">
              <Info size={32} strokeWidth={1.5} />
              <p className="text-xs font-medium italic">Nenhuma ação registrada para este dispositivo.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modais de Ação */}
      <Modal isOpen={isWifiModalOpen} onClose={() => setIsWifiModalOpen(false)} title="Configurar SSID Wi-Fi">
        <div className="flex flex-col gap-5">
          <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
            {(['2.4GHz', '5GHz'] as const).map(radio => (
              <button
                key={radio}
                onClick={() => setWifiRadio(radio)}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${wifiRadio === radio ? 'bg-white text-[#c76236] shadow-sm' : 'text-gray-50'}`}
              >
                {radio}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Novo SSID</label>
            <input 
              type="text" 
              value={wifiSsid}
              onChange={(e) => setWifiSsid(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm"
            />
          </div>
          <button onClick={handleWifiUpdate} disabled={isSendingTr069} className="w-full bg-[#c76236] text-white py-3 rounded-xl font-bold text-sm">
            {isSendingTr069 ? 'Salvando...' : 'Salvar Alteração'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} title="Alterar Senha Wi-Fi">
        <div className="flex flex-col gap-5">
          <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
            {(['2.4GHz', '5GHz'] as const).map(radio => (
              <button
                key={radio}
                onClick={() => setWifiRadio(radio)}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${wifiRadio === radio ? 'bg-white text-[#c76236] shadow-sm' : 'text-gray-50'}`}
              >
                {radio}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Nova Senha WPA2</label>
            <input 
              type="password" 
              value={wifiPassword}
              onChange={(e) => setWifiPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm"
            />
          </div>
          <button onClick={handlePasswordUpdate} disabled={isSendingTr069} className="w-full bg-[#c76236] text-white py-3 rounded-xl font-bold text-sm">
            {isSendingTr069 ? 'Salvando...' : 'Atualizar Senha'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={isChannelModalOpen} onClose={() => setIsChannelModalOpen(false)} title="Configurar Canal Wi-Fi">
        <div className="flex flex-col gap-5">
          <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
            {(['2.4GHz', '5GHz'] as const).map(radio => (
              <button
                key={radio}
                onClick={() => setWifiRadio(radio)}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${wifiRadio === radio ? 'bg-white text-[#c76236] shadow-sm' : 'text-gray-50'}`}
              >
                {radio}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Canal</label>
            <select 
              value={wifiChannel}
              onChange={(e) => setWifiChannel(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none"
            >
              <option value="auto">Automático (Recomendado)</option>
              {wifiRadio === '2.4GHz' 
                ? [1,2,3,4,5,6,7,8,9,10,11].map(c => <option key={c} value={c}>Canal {c}</option>)
                : [36,40,44,48,149,153,157,161].map(c => <option key={c} value={c}>Canal {c}</option>)
              }
            </select>
          </div>
          <button onClick={handleChannelUpdate} disabled={isSendingTr069} className="w-full bg-[#c76236] text-white py-3 rounded-xl font-bold text-sm">
            {isSendingTr069 ? 'Aplicando...' : 'Aplicar Canal'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={isScheduleModalOpen} onClose={() => setIsScheduleModalOpen(false)} title="Agendar Tarefa Operacional">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Ação</label>
            <select 
              value={scheduleAction}
              onChange={(e) => setScheduleAction(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm"
            >
              <option value="reboot">Reiniciar Equipamento</option>
              <option value="firmware_update">Atualizar Firmware</option>
              <option value="factory_reset">Reset de Fábrica</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Data e Hora</label>
            <input 
              type="datetime-local" 
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm"
            />
          </div>
          <button onClick={handleScheduleAction} disabled={isSendingTr069} className="w-full bg-[#c76236] text-white py-3 rounded-xl font-bold text-sm">
            {isSendingTr069 ? 'Agendando...' : 'Confirmar Agendamento'}
          </button>
        </div>
      </Modal>

      {/* Modal TR-069 Customizado */}
      <Modal isOpen={isTr069ModalOpen} onClose={() => setIsTr069ModalOpen(false)} title="Executar Comando TR-069">
        <div className="flex flex-col gap-5">
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
            <Terminal size={20} className="text-[#c76236] shrink-0" />
            <p className="text-[11px] text-gray-600 leading-relaxed">
              Utilize esta ferramenta para enviar comandos <b>setParameterValues</b> específicos. 
              Certifique-se de que o caminho do objeto está correto de acordo com o modelo do CPE.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Caminho do Parâmetro</label>
              <input 
                type="text" 
                placeholder="Ex: Device.WiFi.Radio.1.Enable"
                value={tr069Param}
                onChange={(e) => setTr069Param(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#c76236]/20"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Valor do Parâmetro</label>
              <input 
                type="text" 
                placeholder="Ex: true, 123, string_value"
                value={tr069Value}
                onChange={(e) => setTr069Value(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#c76236]/20"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              onClick={() => setIsTr069ModalOpen(false)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={handleSendTr069}
              disabled={isSendingTr069 || !tr069Param}
              className="flex-1 flex items-center justify-center gap-2 bg-[#c76236] hover:bg-[#c76236]/90 disabled:bg-[#c76236]/30 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-colors shadow-sm"
            >
              {isSendingTr069 ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
              {isSendingTr069 ? 'Enviando...' : 'Executar Comando'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Detalhes do Log */}
      <Modal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} title="Detalhes da Operação">
        {selectedLog && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="p-3 bg-[#c76236]/10 text-[#c76236] rounded-lg shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h4 className="font-bold text-gray-900">{selectedLog.action}</h4>
                <p className="text-xs text-gray-500">Operação via Dashboard NOC</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Horário</span>
                <span className="text-sm font-semibold text-gray-700">{new Date(selectedLog.timestamp).toLocaleString()}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Operador</span>
                <span className="text-sm font-semibold text-gray-700">{selectedLog.user}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Logs Técnicos</span>
              <div className="p-4 bg-gray-900 rounded-lg">
                <code className={`text-xs font-mono leading-relaxed ${selectedLog.status === 'Sucesso' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  [{selectedLog.status.toUpperCase()}] {selectedLog.details}
                </code>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}



