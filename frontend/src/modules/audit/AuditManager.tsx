import { ArrowLeft, ChevronLeft, ChevronRight, Search, Clock, Shield, Eye, X, User, Activity } from "lucide-react";
import { useAudit } from './hooks/useAudit';
import { AuditLogItem } from './types';
import { tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName, GlobalTitle, GlobalSubTitle } from '../../shared/types';

const primaryRust = "#C8521D";

interface DetailModalProps {
  log: AuditLogItem;
  onClose: () => void;
}

const DetailModal: React.FC<DetailModalProps> = ({ log, onClose }) => (
  <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
    <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 flex flex-col max-h-[90vh]">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
            <Activity size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Detalhes do Evento</h2>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">ID: {log?.id ?? '—'}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors cursor-pointer text-slate-400 hover:text-slate-600">
          <X size={24} />
        </button>
      </div>
      
      <div className="p-8 overflow-y-auto space-y-8">
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Usuário</label>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-400 border border-slate-100">
                <User size={16} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{log?.user}</p>
                <p className="text-[11px] text-slate-500 font-medium">Registro do backend</p>
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Dispositivo</label>
            <div className="flex items-center h-[54px] p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-sm font-bold text-blue-600">{log?.deviceId || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detalhes da Operação</label>
            <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 uppercase border border-emerald-100">Texto livre</span>
          </div>
          <div className="w-full bg-slate-900 rounded-2xl p-6 font-mono text-[13px] leading-relaxed text-blue-300 overflow-x-auto shadow-inner">
            <pre>{log?.details || 'Sem detalhes'}</pre>
          </div>
        </div>
      </div>

      <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex justify-end">
        <button 
          onClick={onClose}
          className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-[12px] uppercase tracking-widest hover:bg-slate-50 transition-all cursor-pointer shadow-sm active:scale-95"
        >
          Fechar Detalhes
        </button>
      </div>
    </div>
  </div>
);

export function AuditManager() {
  const { state } = useAudit();
  const { filteredLogs, searchTerm, setSearchTerm, isLoading, selectedLog, setSelectedLog } = state;

  return (
    <div className="min-h-screen bg-white p-8 font-sans text-gray-800 flex flex-col items-center animate-in fade-in duration-500">
      {selectedLog && <DetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
      
      <div className="w-full max-w-[1600px] flex flex-col gap-6">
        
        <div className="flex justify-between items-end mb-2">
          <div>
            <h1 className={GlobalTitle}>Registro de Auditoria</h1>
            <p className={GlobalSubTitle}>Histórico completo de ações e operações no sistema.</p>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Filtrar por usuário, ação ou dispositivo..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-[13px] w-80 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-sm placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className={tableContainerClassName}>
          <div className={tableWrapperClassName}>
            <table className={tableClassName}>
              <thead>
                <tr className={tableHeaderRowClassName}>
                  <th className={`${tableHeaderCellClassName} `}>Usuário</th>
                  <th className={`${tableHeaderCellClassName} `}>Ação</th>
                  <th className={`${tableHeaderCellClassName} `}>Dispositivo</th>
                  <th className={`${tableHeaderCellClassName} `}>Serial</th>
                  <th className={`${tableHeaderCellClassName} `}>Data / Hora</th>
                  <th className={`${tableHeaderCellClassName} `}>Detalhes</th>
                  <th className={`${tableHeaderCellClassName} `}>Ações</th>
                </tr>
              </thead>
              
              <tbody className={tableBodyClassName}>
                {isLoading ? (
                  <tr><td colSpan={7} className="py-20 text-center text-gray-400 italic">Carregando logs de auditoria...</td></tr>
                ) : filteredLogs.length === 0 ? (
                  <tr><td colSpan={7} className="py-20 text-center text-gray-400 italic">Nenhum registro de auditoria encontrado.</td></tr>
                ) : (
                  filteredLogs.map((log, index) => (
                    <tr key={log.id ?? String(index)} className={tableRowClassName}>
  <td className={tableCellClassName}>
    <div className="flex flex-col">
      <span className="font-semibold text-gray-800 text-sm">{log.user}</span>
      <span className="text-xs text-gray-500">{log.action}</span>
    </div>
  </td>
  <td className={tableCellClassName}>
    <span className="inline-block bg-slate-50 text-slate-600 text-xs font-medium px-2.5 py-1 rounded-lg border border-slate-200/60">
      {log.action}
    </span>
  </td>
  <td className={tableCellClassName}>
    <div className="flex items-center gap-1.5 text-sm text-gray-600">
      <Shield size={14} className="text-gray-400" />
      <span className="font-medium">{log.deviceId}</span>
    </div>
  </td>
  <td className={`${tableCellClassName} text-sm text-gray-600 font-medium`}>
    {log.serialNumber || 'N/A'}
  </td>
  <td className={tableCellClassName}>
    <div className="flex flex-col">
      <div className="flex items-center gap-1.5 text-sm text-gray-700">
        <Clock size={14} className="text-gray-400" />
        {new Date(log.timestamp).toLocaleDateString()}
      </div>
      <span className="text-xs text-gray-400 mt-0.5">
        {new Date(log.timestamp).toLocaleTimeString()}
      </span>
    </div>
  </td>
  <td className={`${tableCellClassName} text-sm text-gray-600`}>
    {(log.details || 'Sem detalhes').slice(0, 36)}
  </td>
  <td className={tableCellClassName}>
    <div className="flex justify-end">
      <button
        onClick={() => setSelectedLog(log)}
        className="p-1.5 text-gray-400 hover:text-blue-500 transition-colors rounded-lg"
        title="Ver detalhes"
      >
        <Eye size={18} strokeWidth={1.5} />
      </button>
    </div>
  </td>
</tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 bg-white flex items-center justify-end gap-6 text-[12px] text-gray-500 font-semibold">
            <div className="flex items-center gap-2"><span>Itens por página:</span><select className="border-none bg-transparent focus:ring-0 cursor-pointer font-black text-gray-700 outline-none"><option>10</option><option>20</option><option>50</option></select></div>
            <span>1-{filteredLogs.length} de {filteredLogs.length}</span>
            <div className="flex items-center gap-4 ml-2"><button disabled className="text-gray-300 cursor-not-allowed transition-colors hover:text-orange-500"><ChevronLeft className="w-5 h-5" strokeWidth={2.5} /></button><button disabled className="text-gray-300 cursor-not-allowed transition-colors hover:text-orange-500"><ChevronRight className="w-5 h-5" strokeWidth={2.5} /></button></div>
          </div>
        </div>

        <div className="w-full flex justify-end mt-2">
          <button className="flex items-center gap-2 font-bold text-[14px] uppercase tracking-widest hover:opacity-80 transition-all cursor-pointer active:scale-95" style={{ color: primaryRust }}><ArrowLeft className="w-5 h-5" strokeWidth={3} /> Voltar ao Dashboard</button>
        </div>
      </div>
    </div>
  );
}

