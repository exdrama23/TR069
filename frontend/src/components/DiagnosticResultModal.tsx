import React from 'react';
import { X, Activity, List, MapPin, Clock } from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

interface DiagnosticResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'ping' | 'traceroute';
  data: any;
  host: string;
}

export default function DiagnosticResultModal({ isOpen, onClose, type, data, host }: DiagnosticResultModalProps) {
  if (!isOpen) return null;

  // Mock data para o gráfico de ping caso não tenhamos o array completo de cada pacote
  // Na vida real, o CPE pode retornar apenas a média, mas simularemos variação para o gráfico
  const pingChartData = type === 'ping' ? [
    { name: '1', ms: data.MinimumResponseTime || 10 },
    { name: '2', ms: data.AverageResponseTime || 15 },
    { name: '3', ms: data.MaximumResponseTime || 20 },
    { name: '4', ms: data.AverageResponseTime || 15 },
  ] : [];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#fdf6f2] flex items-center justify-center text-[#a86445]">
              {type === 'ping' ? <Activity size={24} /> : <List size={24} />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Relatório de {type === 'ping' ? 'Ping' : 'Traceroute'}
              </h2>
              <p className="text-sm text-gray-500 font-medium">Host: {host}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Esquerda: Métricas e Dados Brutos */}
            <div className="space-y-6">
              <section>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Activity size={16} /> Status da Operação
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <span className="text-[11px] text-gray-400 font-bold uppercase">Estado</span>
                    <p className="text-lg font-bold text-emerald-600">{data.DiagnosticsState}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <span className="text-[11px] text-gray-400 font-bold uppercase">Tempo Total</span>
                    <p className="text-lg font-bold text-gray-800">{type === 'ping' ? `${data.AverageResponseTime}ms` : `${data.ResponseTime}ms`}</p>
                  </div>
                </div>
              </section>

              {type === 'ping' && (
                <section>
                  <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <List size={16} /> Resumo de Pacotes
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors">
                      <span className="text-sm text-gray-600 font-medium">Pacotes Enviados</span>
                      <span className="text-sm font-bold text-gray-900">{data.SuccessCount + data.FailureCount}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors">
                      <span className="text-sm text-gray-600 font-medium">Sucesso</span>
                      <span className="text-emerald-600 font-bold">{data.SuccessCount}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors">
                      <span className="text-sm text-gray-600 font-medium">Falha / Perda</span>
                      <span className="text-rose-600 font-bold">{data.FailureCount}</span>
                    </div>
                  </div>
                </section>
              )}

              {type === 'traceroute' && (
                <section>
                  <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <MapPin size={16} /> Saltos na Rota (Hops)
                  </h3>
                  <div className="space-y-4">
                    {/* Aqui renderizaríamos os hops reais se estivessem no formato correto */}
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
                      <Clock size={18} className="text-amber-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-amber-900">Análise de Hops</p>
                        <p className="text-xs text-amber-700 leading-relaxed">
                          Foram detectados {data.RouteHopsNumberOfEntries} saltos entre o equipamento e o destino final.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>

            {/* Direita: Visualização Gráfica */}
            <div className="bg-gray-50 rounded-3xl p-6 border border-gray-100 flex flex-col min-h-[300px]">
              <h3 className="text-sm font-bold text-gray-800 mb-6">Comportamento da Latência (ms)</h3>
              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {type === 'ping' ? (
                    <LineChart data={pingChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="name" hide />
                      <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="ms" 
                        stroke="#a86445" 
                        strokeWidth={3} 
                        dot={{ fill: '#a86445', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                      />
                    </LineChart>
                  ) : (
                    <BarChart data={[{ name: 'Total', ms: data.ResponseTime }]}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="name" />
                      <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{fill: 'transparent'}} />
                      <Bar dataKey="ms" fill="#a86445" radius={[8, 8, 0, 0]} barSize={40} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-all active:scale-95"
          >
            Fechar Relatório
          </button>
        </div>
      </div>
    </div>
  );
}
