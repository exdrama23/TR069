import { Search, Filter, ShieldCheck, Download, Eye, Calendar, Activity, FileText, Loader2 } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import api from '../../services/api';

interface IAuditLog {
  _id: string;
  date: string;
  user: string;
  action: string;
  target: string;
  targetIp: string;
  status: string;
  response: string;
}

export default function Audit() {
  const [logs, setLogs] = useState<IAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<IAuditLog | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const { data } = await api.get('/audit');
        
        const mappedLogs = data.map((log: any) => ({
          _id: log._id,
          date: log.timestamp || new Date().toISOString(),
          user: log.user || 'Sistema',
          action: log.action || 'Ação desconhecida',
          target: log.deviceId || 'N/A',
          targetIp: log.details?.ip || '0.0.0.0',
          status: log.status || 'Sucesso',
          response: typeof log.details === 'object' ? JSON.stringify(log.details) : log.details || 'Sem detalhes'
        }));
        setLogs(mappedLogs);
      } catch (err) {
        console.error('Erro ao buscar logs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = 
        log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'Todos' || log.status === filterStatus;
      const logDate = new Date(log.date).getTime();
      const start = filterStartDate ? new Date(filterStartDate).getTime() : 0;
      const end = filterEndDate ? new Date(filterEndDate).getTime() + 86400000 : Infinity;
      
      const matchesDate = logDate >= start && logDate <= end;
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [logs, searchTerm, filterStatus, filterStartDate, filterEndDate]);

  
  const exportToCSV = () => {
    const headers = ['ID', 'Data/Hora', 'Operador', 'Ação', 'Alvo', 'IP', 'Status', 'Resposta'];
    const csvContent = [headers.join(','), ...filteredLogs.map(l => [l._id, l.date, l.user, l.action, l.target, l.targetIp, l.status, `"${l.response}"`].join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `auditoria_noc_${new Date().toISOString().split('T')[0]}.csv`);
    link.click();
  };

  const exportToReport = () => {
    let report = `RELATÓRIO DE AUDITORIA - SISTEMA TR-069\n`;
    report += `Data de Geração: ${new Date().toLocaleString()}\n`;
    report += `Total de Registros: ${filteredLogs.length}\n`;
    report += `------------------------------------------------------------\n\n`;

    filteredLogs.forEach((log, index) => {
      report += `REGISTRO #${index + 1}\n`;
      report += `ID: ${log._id}\n`;
      report += `DATA/HORA: ${log.date.replace('T', ' ')}\n`;
      report += `OPERADOR: ${log.user.toUpperCase()}\n`;
      report += `AÇÃO: ${log.action}\n`;
      report += `DISPOSITIVO ALVO: ${log.target} (IP: ${log.targetIp})\n`;
      report += `STATUS: ${log.status.toUpperCase()}\n`;
      report += `RESPOSTA TÉCNICA: ${log.response}\n`;
      report += `------------------------------------------------------------\n\n`;
    });

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_auditoria_${new Date().getTime()}.doc`);
    link.click();
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Auditoria Global</h2>
          <p className="text-slate-500 text-sm">Gere relatórios detalhados das operações TR-069.</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={exportToReport}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
          >
            <FileText size={18} />
            Relatório DOC
          </button>
          <button 
            onClick={exportToCSV}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
          >
            <Download size={18} />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3 bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por operador, S/N ou ação..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center justify-center gap-2 px-4 py-2 border rounded-lg font-medium transition-colors text-sm ${
              showFilters ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter size={18} />
            Filtros Avançados
          </button>
        </div>

        {showFilters && (
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 animate-in slide-in-from-top-2 duration-200">
             <div className="flex flex-col gap-1.5 text-xs">
              <label className="font-bold text-slate-400 uppercase flex items-center gap-1">
                <Activity size={12} className="text-blue-500" /> Status
              </label>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="p-2 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500/20">
                <option value="Todos">Todos os Status</option>
                <option value="Sucesso">Apenas Sucesso</option>
                <option value="Falha">Apenas Falha</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5 text-xs">
              <label className="font-bold text-slate-400 uppercase flex items-center gap-1">
                <Calendar size={12} className="text-blue-500" /> Data Inicial
              </label>
              <input type="date" value={filterStartDate} onChange={(e) => setFilterStartDate(e.target.value)} className="p-2 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <div className="flex flex-col gap-1.5 text-xs">
              <label className="font-bold text-slate-400 uppercase flex items-center gap-1">
                <Calendar size={12} className="text-blue-500" /> Data Final
              </label>
              <input type="date" value={filterEndDate} onChange={(e) => setFilterEndDate(e.target.value)} className="p-2 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500/20" />
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Data / Hora</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Operador</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ação</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Alvo (S/N)</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase text-right">Ver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <Loader2 className="animate-spin inline-block mr-2" /> Carregando logs...
                  </td>
                </tr>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-xs text-slate-600 font-medium">
                      {log.date.replace('T', ' ').substring(0, 19)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 uppercase">
                          {log.user.substring(0, 2)}
                        </div>
                        <span className="text-xs font-semibold text-slate-700">{log.user}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-800">{log.action}</td>
                    <td className="px-6 py-4 font-mono text-xs text-blue-600">{log.target}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                        log.status === 'Sucesso' || log.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => { setSelectedLog(log); setIsModalOpen(true); }}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors rounded-lg hover:bg-blue-50"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                    Nenhum registro de auditoria encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Auditoria Técnica">
        {selectedLog && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="p-3 bg-blue-100 text-blue-600 rounded-lg shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 truncate max-w-[200px]">Log: {selectedLog._id}</h4>
                <p className="text-xs text-slate-500">Log persistido no MongoDB</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="flex flex-col gap-1"><span className="text-slate-400 font-bold uppercase">Operador</span><span className="font-semibold">{selectedLog.user}</span></div>
              <div className="flex flex-col gap-1"><span className="text-slate-400 font-bold uppercase">Data</span><span className="font-semibold">{selectedLog.date.replace('T', ' ')}</span></div>
              <div className="flex flex-col gap-1"><span className="text-slate-400 font-bold uppercase">Ação</span><span className="font-semibold">{selectedLog.action}</span></div>
              <div className="flex flex-col gap-1"><span className="text-slate-400 font-bold uppercase">Alvo</span><span className="font-mono">{selectedLog.target}</span></div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Resposta do Servidor</span>
              <div className="p-4 bg-slate-900 rounded-lg font-mono text-xs leading-relaxed overflow-auto max-h-40">
                <span className={selectedLog.status === 'Sucesso' || selectedLog.status === 'success' ? 'text-emerald-400' : 'text-rose-400'}>
                  [{selectedLog.status.toUpperCase()}] {selectedLog.response}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
