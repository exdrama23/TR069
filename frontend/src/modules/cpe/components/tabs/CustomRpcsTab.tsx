import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Terminal,
  Send,
  RefreshCw,
  Info,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  BookOpen,
  History,
  Copy
} from 'lucide-react';
import { api, Modal } from '../../../../shared';

interface RpcParameter {
  path: string;
  type: string;
  description: string;
}

interface RpcParametersResponse {
  deviceId: string;
  serialNumber: string;
  dataModel: string;
  parameters: RpcParameter[];
  documentation: string;
}

interface AuditEntry {
  _id: string;
  action: string;
  details: string;
  user: string;
  status: string;
  timestamp: string;
}

export default function CustomRpcsTab() {
  const { id } = useParams<{ id: string }>();
  const [rpcData, setRpcData] = useState<RpcParametersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [parameterPath, setParameterPath] = useState('');
  const [parameterValue, setParameterValue] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const [history, setHistory] = useState<AuditEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [selectedLog, setSelectedLog] = useState<AuditEntry | null>(null);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data: rpcResult } = await api.get(`/cpes/${id}/rpc-parameters`);
      setRpcData(rpcResult);
    } catch (err) {
      console.error('Erro ao buscar parâmetros RPC:', err);
      setError('Não foi possível carregar os parâmetros RPC disponíveis.');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!id) return;
    setLoadingHistory(true);
    try {
      const { data } = await api.get(`/audit/device/${id}`);
      const rpcHistory = (Array.isArray(data) ? data : []).filter(
        (log: AuditEntry) => log.action?.includes('TR-069') || log.action?.includes('Custom')
      );
      setHistory(rpcHistory);
    } catch (err) {
      console.error('Erro ao buscar histórico:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchHistory();
  }, [id]);

  const handleSend = async () => {
    if (!id || !parameterPath) return;
    setSending(true);
    setResult(null);
    try {
      const response = await api.post('/cpes/custom-rpc', {
        deviceId: id,
        parameter: parameterPath,
        value: parameterValue
      });
      setResult({ success: true, message: response.data.message || 'Comando enviado com sucesso!' });
      fetchHistory();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string; details?: { message?: string }[] } } };
      setResult({
        success: false,
        message: apiErr.response?.data?.error || apiErr.response?.data?.details?.[0]?.message || 'Erro ao executar comando.'
      });
    } finally {
      setSending(false);
    }
  };

  const selectParameter = (path: string) => {
    setParameterPath(path);
    setParameterValue('');
    setResult(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
        <Terminal size={32} className="text-purple-500 animate-pulse mb-4" />
        <p className="text-slate-500 font-medium">Carregando parâmetros TR-069...</p>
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
          onClick={fetchData}
          className="mt-4 flex items-center gap-2 text-blue-600 font-bold hover:underline"
        >
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Executor de Comando */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-6 text-purple-600">
          <Terminal size={20} />
          <h3 className="font-bold text-base">Executor de Comandos TR-069</h3>
          {rpcData && (
            <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full ml-2">
              {rpcData.dataModel}
            </span>
          )}
        </div>

        <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 flex items-start gap-3 mb-6">
          <Info size={18} className="text-purple-600 shrink-0 mt-0.5" />
          <p className="text-xs text-purple-800 leading-relaxed">
            Envie comandos <b>setParameterValues</b> para o dispositivo via TR-069.
            Selecione um parâmetro da lista abaixo ou digite o caminho completo manualmente.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Caminho do Parâmetro
            </label>
            <input
              type="text"
              value={parameterPath}
              onChange={(e) => setParameterPath(e.target.value)}
              placeholder="Ex: Device.WiFi.Radio.1.Enable"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Valor
            </label>
            <input
              type="text"
              value={parameterValue}
              onChange={(e) => setParameterValue(e.target.value)}
              placeholder="Ex: true, false, 1, texto"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSend}
            disabled={sending || !parameterPath}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-colors shadow-sm"
          >
            {sending ? (
              <RefreshCw size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
            {sending ? 'Enviando...' : 'Executar Comando'}
          </button>
          <button
            onClick={() => { setParameterPath(''); setParameterValue(''); setResult(null); }}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors"
          >
            Limpar
          </button>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors"
          >
            <History size={16} />
            Histórico
          </button>
        </div>

        {result && (
          <div className={`mt-4 p-4 rounded-xl border flex items-start gap-3 ${
            result.success ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'
          }`}>
            {result.success ? (
              <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />
            ) : (
              <XCircle size={20} className="text-rose-500 shrink-0 mt-0.5" />
            )}
            <div>
              <p className={`text-sm font-bold ${result.success ? 'text-emerald-800' : 'text-rose-800'}`}>
                {result.success ? 'Sucesso' : 'Falha'}
              </p>
              <p className={`text-xs mt-0.5 ${result.success ? 'text-emerald-700' : 'text-rose-700'}`}>
                {result.message}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Parâmetros Disponíveis */}
      {rpcData && rpcData.parameters.length > 0 && (
        <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-6 text-slate-700">
            <BookOpen size={20} />
            <h3 className="font-bold text-base">Parâmetros Disponíveis</h3>
            <span className="text-xs text-slate-400 font-medium">({rpcData.parameters.length})</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="border-b border-slate-100">
                <tr>
                  <th className="pb-3 pr-4 text-[10px] uppercase font-bold text-slate-400 tracking-wider">Caminho</th>
                  <th className="pb-3 px-4 text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tipo</th>
                  <th className="pb-3 pl-4 text-[10px] uppercase font-bold text-slate-400 tracking-wider">Descrição</th>
                  <th className="pb-3 pl-4 text-right text-[10px] uppercase font-bold text-slate-400 tracking-wider">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rpcData.parameters.map((param, index) => (
                  <tr key={index} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-4">
                      <code className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-700 font-mono break-all">
                        {param.path}
                      </code>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded uppercase">
                        {param.type}
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <p className="text-xs text-slate-600">{param.description}</p>
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        onClick={() => selectParameter(param.path)}
                        className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        title="Usar este parâmetro"
                      >
                        <Copy size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Histórico de Comandos */}
      {showHistory && (
        <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4 text-slate-700">
            <History size={18} />
            <h3 className="font-bold text-sm">Histórico de Comandos TR-069</h3>
          </div>
          {loadingHistory ? (
            <div className="flex justify-center py-8">
              <RefreshCw size={20} className="animate-spin text-slate-400" />
            </div>
          ) : history.length > 0 ? (
            <div className="space-y-2">
              {history.map((log) => (
                <div
                  key={log._id}
                  className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition-all cursor-pointer"
                  onClick={() => { setSelectedLog(log); setIsLogModalOpen(true); }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-1.5 rounded-lg ${log.status === 'Sucesso' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                      {log.status === 'Sucesso' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-xs truncate">{log.action}</p>
                      <p className="text-[10px] text-slate-400 truncate">{log.user} • {new Date(log.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                    log.status === 'Sucesso' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-xs text-slate-400 py-6 italic">Nenhum comando TR-069 executado ainda.</p>
          )}
        </div>
      )}

      <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
        <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-blue-900">Segurança</p>
          <p className="text-[11px] text-blue-800 leading-relaxed">
            Apenas parâmetros de diagnóstico e configuração básica são permitidos por segurança.
            Comandos que alteram parâmetros críticos do sistema ou firmware são bloqueados automaticamente.
          </p>
        </div>
      </div>

      <Modal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} title="Detalhes do Comando">
        {selectedLog && (
          <div className="flex flex-col gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm">{selectedLog.action}</h4>
              <p className="text-xs text-slate-500 mt-1">por {selectedLog.user}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Timestamp</span>
              <p className="text-sm font-semibold text-slate-700 mt-1">{new Date(selectedLog.timestamp).toLocaleString()}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Detalhes Técnicos</span>
              <div className="p-4 bg-slate-900 rounded-lg mt-1">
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



