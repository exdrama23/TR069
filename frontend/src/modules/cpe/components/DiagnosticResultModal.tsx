import { X, Activity, List, MapPin, Clock, FileText, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

/* ------------------------------------------------------------------ */
/*  Helpers – GenieACS wraps values in { _value: … } objects.          */
/*  This safely unwraps them.                                          */
/* ------------------------------------------------------------------ */
function v(raw: unknown): unknown {
  if (raw && typeof raw === 'object' && '_value' in (raw as Record<string, unknown>)) {
    return (raw as { _value: unknown })._value;
  }
  return raw;
}

function vNum(raw: unknown, fallback = 0): number {
  const val = v(raw);
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

function vStr(raw: unknown, fallback = '—'): string {
  const val = v(raw);
  return val != null && val !== '' ? String(val) : fallback;
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
interface HopData {
  Host?: unknown;
  IPAddresses?: unknown;
  RTT?: unknown;
  Status?: unknown;
  [key: string]: unknown;
}

interface DiagnosticResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: string;
  viewMode?: 'chart' | 'report';
  data: Record<string, unknown>;
  host: string;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
export default function DiagnosticResultModal({
  isOpen,
  onClose,
  type,
  viewMode = 'chart',
  data,
  host,
}: DiagnosticResultModalProps) {
  if (!isOpen) return null;

  const isPing = type === 'ping';
  const state = vStr(data.DiagnosticsState, 'None');
  const isComplete = state === 'Complete';
  const isError = state.toLowerCase().startsWith('error');

  /* ── Ping metrics ── */
  const successCount = vNum(data.SuccessCount);
  const failureCount = vNum(data.FailureCount);
  const totalPackets = successCount + failureCount;
  const lossPercent = totalPackets > 0 ? Math.round((failureCount / totalPackets) * 100) : 0;
  const avgRTT = vNum(data.AverageResponseTime);
  const minRTT = vNum(data.MinimumResponseTime);
  const maxRTT = vNum(data.MaximumResponseTime);
  const responseTime = vNum(data.ResponseTime);

  /* ── Traceroute metrics ── */
  const hopCount = vNum(data.RouteHopsNumberOfEntries);
  const hops: HopData[] = [];
  if (data.RouteHops && typeof data.RouteHops === 'object') {
    const hopObj = data.RouteHops as Record<string, unknown>;
    for (let i = 1; i <= hopCount + 5; i++) {
      const hop = hopObj[String(i)] as HopData | undefined;
      if (hop) hops.push(hop);
    }
  }

  /* ── Chart data (ping) ── */
  const pingChartData = isPing
    ? [
        { name: 'Min', ms: minRTT },
        { name: 'Avg', ms: avgRTT },
        { name: 'Max', ms: maxRTT },
      ]
    : [];

  /* ── Chart data (traceroute – hop RTTs) ── */
  const traceChartData =
    !isPing && hops.length > 0
      ? hops.map((hop, i) => ({
          name: `#${i + 1}`,
          ms: vNum(hop.RTT),
          host: vStr(hop.Host, '?'),
        }))
      : [];

  /* ================================================================ */
  /*  CHART VIEW (TrendingUp icon)                                     */
  /* ================================================================ */
  const renderChartView = () => (
    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Metrics */}
        <div className="space-y-6">
          <section>
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Activity size={16} /> Status da Operação
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold uppercase">Estado</span>
                <p className={`text-lg font-bold ${isComplete ? 'text-emerald-600' : isError ? 'text-rose-600' : 'text-amber-600'}`}>
                  {state}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold uppercase">Tempo Total</span>
                <p className="text-lg font-bold text-gray-800">
                  {isPing ? `${avgRTT}ms` : `${responseTime}ms`}
                </p>
              </div>
            </div>
          </section>

          {isPing && (
            <section>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <List size={16} /> Resumo de Pacotes
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Pacotes Enviados', value: totalPackets, color: 'text-gray-900' },
                  { label: 'Sucesso', value: successCount, color: 'text-emerald-600' },
                  { label: 'Falha / Perda', value: failureCount, color: 'text-rose-600' },
                  { label: 'Taxa de Perda', value: `${lossPercent}%`, color: lossPercent > 0 ? 'text-rose-600' : 'text-emerald-600' },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors">
                    <span className="text-sm text-gray-600 font-medium">{row.label}</span>
                    <span className={`text-sm font-bold ${row.color}`}>{row.value}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!isPing && hops.length > 0 && (
            <section>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <MapPin size={16} /> Saltos na Rota ({hopCount})
              </h3>
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
                <Clock size={18} className="text-amber-600 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900">Análise de Hops</p>
                  <p className="text-xs text-amber-700 leading-relaxed">
                    Foram detectados {hopCount} saltos entre o equipamento e o destino final.
                    Veja o relatório completo para detalhes de cada hop.
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right: Chart */}
        <div className="bg-gray-50 rounded-3xl p-6 border border-gray-100 flex flex-col min-h-[300px]">
          <h3 className="text-sm font-bold text-gray-800 mb-6">
            {isPing ? 'Comportamento da Latência (ms)' : 'RTT por Hop (ms)'}
          </h3>
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {isPing ? (
                <LineChart data={pingChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" />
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
                <BarChart data={traceChartData.length > 0 ? traceChartData : [{ name: 'Total', ms: responseTime, host: '' }]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" />
                  <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="ms" fill="#a86445" radius={[8, 8, 0, 0]} barSize={40} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );

  /* ================================================================ */
  /*  REPORT VIEW (FileText icon) — full detailed breakdown            */
  /* ================================================================ */
  const renderReportView = () => (
    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-8">

      {/* ── Section 1: Operation Status ── */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Activity size={16} /> 1. Status da Operação
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="Estado" value={state} accent={isComplete ? 'emerald' : isError ? 'rose' : 'amber'} />
          <MetricCard label="Host Destino" value={host} />
          {isPing && (
            <>
              <MetricCard label="Tipo" value="IPPing" />
              <MetricCard label="Protocolo" value="ICMP" />
            </>
          )}
          {!isPing && (
            <>
              <MetricCard label="Tipo" value="TraceRoute" />
              <MetricCard label="Total de Saltos" value={String(hopCount)} />
            </>
          )}
        </div>
      </section>

      {/* ── Section 2: Timing ── */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Clock size={16} /> 2. Métricas de Tempo
        </h3>
        {isPing ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="RTT Médio" value={`${avgRTT}ms`} />
            <MetricCard label="RTT Mínimo" value={`${minRTT}ms`} />
            <MetricCard label="RTT Máximo" value={`${maxRTT}ms`} />
            <MetricCard label="Jitter" value={`${maxRTT - minRTT}ms`} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <MetricCard label="Tempo Total" value={`${responseTime}ms`} />
            <MetricCard label="Tempo Médio por Hop" value={hopCount > 0 ? `${Math.round(responseTime / hopCount)}ms` : '—'} />
          </div>
        )}
      </section>

      {/* ── Section 3: Packet Stats (Ping) ── */}
      {isPing && (
        <section>
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <List size={16} /> 3. Estatísticas de Pacotes
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="Enviados" value={String(totalPackets)} />
            <MetricCard label="Recebidos" value={String(successCount)} icon={<CheckCircle2 size={14} className="text-emerald-500" />} />
            <MetricCard label="Perdidos" value={String(failureCount)} icon={<XCircle size={14} className="text-rose-500" />} />
            <MetricCard
              label="Taxa de Perda"
              value={`${lossPercent}%`}
              icon={lossPercent > 0 ? <AlertTriangle size={14} className="text-rose-500" /> : <CheckCircle2 size={14} className="text-emerald-500" />}
              accent={lossPercent > 0 ? 'rose' : 'emerald'}
            />
          </div>

          {/* Quality assessment */}
          <div className={`mt-4 p-4 rounded-2xl border ${
            lossPercent === 0 && avgRTT < 50
              ? 'bg-emerald-50 border-emerald-100'
              : lossPercent <= 5 && avgRTT < 150
                ? 'bg-amber-50 border-amber-100'
                : 'bg-rose-50 border-rose-100'
          }`}>
            <div className="flex items-start gap-3">
              {lossPercent === 0 && avgRTT < 50 ? (
                <CheckCircle2 size={18} className="text-emerald-600 mt-0.5" />
              ) : lossPercent <= 5 ? (
                <AlertTriangle size={18} className="text-amber-600 mt-0.5" />
              ) : (
                <XCircle size={18} className="text-rose-600 mt-0.5" />
              )}
              <div>
                <p className={`text-sm font-bold ${
                  lossPercent === 0 && avgRTT < 50 ? 'text-emerald-900' : lossPercent <= 5 ? 'text-amber-900' : 'text-rose-900'
                }`}>
                  {lossPercent === 0 && avgRTT < 50
                    ? 'Conexão Excelente'
                    : lossPercent <= 5 && avgRTT < 150
                      ? 'Conexão com Perdas Leves'
                      : 'Conexão com Problemas'}
                </p>
                <p className={`text-xs leading-relaxed ${
                  lossPercent === 0 && avgRTT < 50 ? 'text-emerald-700' : lossPercent <= 5 ? 'text-amber-700' : 'text-rose-700'
                }`}>
                  {lossPercent === 0 && avgRTT < 50
                    ? `Sem perda de pacotes e latência baixa (${avgRTT}ms). A qualidade da conexão é excelente.`
                    : lossPercent <= 5
                      ? `Perda de ${lossPercent}% com latência de ${avgRTT}ms. Ainda dentro do aceitável, mas pode haver instabilidade.`
                      : `Perda de ${lossPercent}% e/ou latência elevada (${avgRTT}ms). A conexão apresenta problemas significativos.`}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Section 4: Traceroute Hops ── */}
      {!isPing && (
        <section>
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <MapPin size={16} /> 3. Mapa da Rota (Hop-by-Hop)
          </h3>
          {hops.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-[11px] font-bold text-gray-400 uppercase">Hop</th>
                    <th className="text-left py-3 px-4 text-[11px] font-bold text-gray-400 uppercase">Status</th>
                    <th className="text-left py-3 px-4 text-[11px] font-bold text-gray-400 uppercase">Host</th>
                    <th className="text-left py-3 px-4 text-[11px] font-bold text-gray-400 uppercase">IP</th>
                    <th className="text-right py-3 px-4 text-[11px] font-bold text-gray-400 uppercase">RTT</th>
                  </tr>
                </thead>
                <tbody>
                  {hops.map((hop, i) => {
                    const hopStatus = vStr(hop.Status, 'Unknown');
                    const isTimeout = hopStatus.toLowerCase().includes('timeout') || hopStatus === 'Error';

                    // Extract IP from IPAddresses structure
                    let hopIP = '—';
                    if (hop.IPAddresses && typeof hop.IPAddresses === 'object') {
                      const ipObj = hop.IPAddresses as Record<string, unknown>;
                      const firstIP = ipObj['1'] as Record<string, unknown> | undefined;
                      if (firstIP) {
                        hopIP = vStr(firstIP.IPAddress, '—');
                      }
                    }

                    return (
                      <tr key={i} className={`border-b border-gray-50 ${isTimeout ? 'bg-rose-50/50' : 'hover:bg-gray-50'}`}>
                        <td className="py-3 px-4 font-bold text-gray-800">{i + 1}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                            isTimeout
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {isTimeout ? <XCircle size={10} /> : <CheckCircle2 size={10} />}
                            {hopStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700 font-medium">{vStr(hop.Host)}</td>
                        <td className="py-3 px-4 text-gray-500 font-mono text-xs">{hopIP}</td>
                        <td className="py-3 px-4 text-right font-bold text-gray-800">
                          {isTimeout ? '—' : `${vNum(hop.RTT)}ms`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
              <Clock size={18} className="text-amber-600 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-amber-900">Dados de Hops Indisponíveis</p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  O diagnóstico foi concluído com {hopCount} saltos, mas os dados detalhados de cada hop
                  não foram retornados pelo equipamento. Isso pode ocorrer com CPEs que não suportam
                  a leitura completa dos hops via TR-069.
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ── Section 5: Raw TR-069 Data ── */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <FileText size={16} /> 4. Dados Brutos TR-069
        </h3>
        <div className="bg-gray-900 rounded-2xl p-5 overflow-x-auto">
          <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap break-all leading-relaxed">
            {JSON.stringify(data, (_key, val) => {
              // Simplify _value wrappers for readability
              if (val && typeof val === 'object' && '_value' in val && Object.keys(val).length === 1) {
                return (val as { _value: unknown })._value;
              }
              return val;
            }, 2)}
          </pre>
        </div>
      </section>
    </div>
  );

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#fdf6f2] flex items-center justify-center text-[#a86445]">
              {viewMode === 'chart' ? <Activity size={24} /> : <FileText size={24} />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {viewMode === 'chart'
                  ? `Relatório de ${isPing ? 'Ping' : 'Traceroute'}`
                  : `Relatório Detalhado — ${isPing ? 'Ping' : 'Traceroute'}`}
              </h2>
              <p className="text-sm text-gray-500 font-medium">Host: {host}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {viewMode === 'chart' && (
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-bold text-[#a86445] bg-[#fdf6f2] hover:bg-[#f5e6de] rounded-xl transition-colors flex items-center gap-2"
              >
                <FileText size={16} /> Ver Relatório Completo
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        {viewMode === 'chart' ? renderChartView() : renderReportView()}

        {/* Footer */}
        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
          <span className="text-xs text-gray-400 font-medium">
            Dados coletados via TR-069 (GenieACS) • {new Date().toLocaleString('pt-BR')}
          </span>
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

/* ------------------------------------------------------------------ */
/*  MetricCard sub-component                                           */
/* ------------------------------------------------------------------ */
function MetricCard({
  label,
  value,
  icon,
  accent = 'default',
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  accent?: 'default' | 'emerald' | 'rose' | 'amber';
}) {
  const accentColors = {
    default: 'text-gray-800',
    emerald: 'text-emerald-600',
    rose: 'text-rose-600',
    amber: 'text-amber-600',
  };

  return (
    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
      <span className="text-[11px] text-gray-400 font-bold uppercase">{label}</span>
      <div className="flex items-center gap-1.5 mt-1">
        {icon}
        <p className={`text-lg font-bold ${accentColors[accent]}`}>{value}</p>
      </div>
    </div>
  );
}
