import React, { useState, useEffect } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Search, Clock, Shield, Eye, X, User, Activity } from "lucide-react";
import api from "../../services/api";
import { AuditLogItem, AuditResponse } from "../../types/audit.types";

const tableHeaderBg = "#163645";
const primaryRust = "#C8521D";

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const response = await api.get<AuditResponse>('/audit');
      setLogs(response.data.items || []);
    } catch (error) {
      console.error('Erro ao buscar logs:', error);
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.actor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.metadata.resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.metadata.action.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const DetailModal = () => (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
              <Activity size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Detalhes do Evento</h2>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">ID: {selectedLog?.id}</p>
            </div>
          </div>
          <button onClick={() => setSelectedLog(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors cursor-pointer text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>
        
        <div className="p-8 overflow-y-auto space-y-8">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Usuário Responsável</label>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-400 border border-slate-100">
                  <User size={16} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{selectedLog?.actor.name}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{selectedLog?.actor.email}</p>
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cargo / Permissão</label>
              <div className="flex items-center h-[54px] p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-sm font-bold text-blue-600">{selectedLog?.actor.role || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Metadados da Operação</label>
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 uppercase border border-emerald-100">Sintaxe JSON</span>
            </div>
            <div className="w-full bg-slate-900 rounded-2xl p-6 font-mono text-[13px] leading-relaxed text-blue-300 overflow-x-auto shadow-inner">
              <pre>{JSON.stringify(selectedLog?.metadata, null, 2)}</pre>
            </div>
          </div>
        </div>

        <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex justify-end">
          <button 
            onClick={() => setSelectedLog(null)}
            className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-[12px] uppercase tracking-widest hover:bg-slate-50 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            Fechar Detalhes
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white p-8 font-sans text-gray-800 flex flex-col items-center animate-in fade-in duration-500">
      {selectedLog && <DetailModal />}
      
      <div className="w-full max-w-[1200px] flex flex-col gap-6">
        
        <div className="flex justify-between items-end mb-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Registro de Auditoria</h1>
            <p className="text-sm text-gray-500 font-medium">Histórico completo de ações e operações no sistema.</p>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Filtrar por usuário ou recurso..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-[13px] w-80 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-sm placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-[0_4px_20px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col">
          <table className="w-full text-left border-collapse">
            
            <thead style={{ backgroundColor: tableHeaderBg }} className="text-white text-[11px] uppercase tracking-wider font-bold">
              <tr>
                <th className="px-4 py-4 w-[18%]">Ator / Usuário</th>
                <th className="px-4 py-4 text-center w-[12%]">Operação</th>
                <th className="px-4 py-4 text-center w-[18%]">Recurso</th>
                <th className="px-4 py-4 text-center w-[18%]">Data / Hora</th>
                <th className="px-4 py-4 text-center w-[12%]">Severidade</th>
                <th className="px-4 py-4 text-center w-[12%]">Status</th>
                <th className="px-4 py-4 text-center w-[10%]">Ações</th>
              </tr>
            </thead>
            
            <tbody className="text-[13px] text-gray-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-gray-400 italic">Carregando logs de auditoria...</td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-gray-400 italic">Nenhum registro de auditoria encontrado.</td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => (
                  <tr key={log.id} className={`border-gray-100 hover:bg-gray-50 transition-colors ${index !== filteredLogs.length - 1 ? 'border-b' : ''}`}>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-gray-900">{log.actor.name}</span>
                        <span className="text-[10px] text-gray-400 uppercase font-black tracking-tighter">{log.actor.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-black uppercase text-[10px] border border-slate-200">
                        {log.metadata.action}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-gray-600 font-semibold">
                        <Shield size={14} className="text-slate-300" />
                        {log.metadata.resource.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                          <Clock size={14} className="text-gray-400" />
                          {new Date(log.timestamp).toLocaleDateString()}
                        </div>
                        <span className="text-[10px] text-gray-400 font-bold">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                       <span className={`text-[10px] font-black uppercase tracking-widest ${
                         log.metadata.severity === 'error' ? 'text-red-500' : 
                         log.metadata.severity === 'warning' ? 'text-amber-500' : 'text-blue-500'
                       }`}>
                         {log.metadata.severity || 'info'}
                       </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-center">
                        {log.metadata.outcome === "success" ? (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold border bg-[#ECFDF5] text-[#059669] border-[#059669]">
                            Sucesso
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold border bg-red-50 text-red-600 border-red-600">
                            Falha
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-center">
                        <button 
                          onClick={() => setSelectedLog(log)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer active:scale-90"
                          title="Ver detalhes"
                        >
                          <Eye size={18} strokeWidth={2.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="px-6 py-4 border-t border-gray-100 bg-white flex items-center justify-end gap-6 text-[12px] text-gray-500 font-semibold">
            <div className="flex items-center gap-2">
              <span>Itens por página:</span>
              <select className="border-none bg-transparent focus:ring-0 cursor-pointer font-black text-gray-700 outline-none">
                <option>10</option>
                <option>20</option>
                <option>50</option>
              </select>
            </div>
            <span>1-{filteredLogs.length} de {filteredLogs.length}</span>
            <div className="flex items-center gap-4 ml-2">
              <button disabled className="text-gray-300 cursor-not-allowed cursor-pointer transition-colors hover:text-orange-500">
                <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button disabled className="text-gray-300 cursor-not-allowed cursor-pointer transition-colors hover:text-orange-500">
                <ChevronRight className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>

        <div className="w-full flex justify-end mt-2">
          <button 
            className="flex items-center gap-2 font-bold text-[14px] uppercase tracking-widest hover:opacity-80 transition-all cursor-pointer active:scale-95"
            style={{ color: primaryRust }}
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={3} />
            Voltar ao Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
