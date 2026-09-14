import React from 'react';
import { 
  Activity, 
  Wifi, 
  Network, 
  Clock, 
  AlertTriangle,
  CheckCircle2,
  Signal,
  ArrowDownUp
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useCpeDetail } from '../../../cpe/hooks/useCpeData';
import { formatSignal } from '../../../../shared';

interface AnalysisCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  status?: 'normal' | 'warning' | 'critical';
}

const AnalysisCard: React.FC<AnalysisCardProps> = ({ title, icon, children, status = 'normal' }) => {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="text-gray-800">
            {icon}
          </div>
          <h3 className="text-[16px] font-bold text-gray-800">{title}</h3>
        </div>
        <div className={`w-2 h-2 rounded-full ${status === 'normal' ? 'bg-emerald-500' : status === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`} />
      </div>
      <div className="flex-1 space-y-4">
        {children}
      </div>
    </div>
  );
};

interface MetricItemProps {
  label: string;
  value: string | number;
  subValue?: string;
  status?: 'normal' | 'warning' | 'critical';
}

const MetricItem: React.FC<MetricItemProps> = ({ label, value, subValue, status }) => {
  const statusTextColors = {
    normal: 'text-emerald-600',
    warning: 'text-amber-600',
    critical: 'text-rose-600'
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className={`text-lg font-bold ${status ? statusTextColors[status] : 'text-gray-800'}`}>
          {value}
        </span>
        {subValue && (
          <span className="text-xs text-gray-400 font-medium">{subValue}</span>
        )}
      </div>
    </div>
  );
};

export default function SurveyTab() {
  const { id } = useParams<{ id: string }>();
  const { data: cpe, isLoading, isError } = useCpeDetail(id || '');

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="h-48 bg-white rounded-2xl border border-gray-100" />
        ))}
      </div>
    );
  }

  if (isError || !cpe) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm text-center px-6">
        <AlertTriangle size={48} className="text-rose-500 mb-4" />
        <h3 className="text-lg font-bold text-gray-900 mb-2">Erro ao carregar análise</h3>
        <p className="text-gray-500 text-sm">Não foi possível obter os dados operacionais do equipamento.</p>
      </div>
    );
  }

  const networkHealth = cpe.status === 'Online' && (cpe.packetLoss || 0) < 5 && (cpe.opticalSignal || 0) > -25;
  const signalStatus = (cpe.opticalSignal || 0) < -27 ? 'critical' : (cpe.opticalSignal || 0) < -25 ? 'warning' : 'normal';

  return (
    <div className="flex flex-col gap-6">
      {/* Resumo de Saúde */}
      <div className={`p-6 rounded-2xl border flex items-center gap-4 transition-colors ${networkHealth ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
        {networkHealth ? (
          <CheckCircle2 size={32} className="text-emerald-500 shrink-0" />
        ) : (
          <AlertTriangle size={32} className="text-amber-500 shrink-0" />
        )}
        <div>
          <h3 className={`font-bold text-lg ${networkHealth ? 'text-emerald-900' : 'text-amber-900'}`}>
            {networkHealth ? 'Rede Saudável' : 'Atenção Necessária'}
          </h3>
          <p className={`text-sm ${networkHealth ? 'text-emerald-700' : 'text-amber-700'}`}>
            {networkHealth 
              ? 'Todos os parâmetros operacionais locais estão dentro da normalidade.' 
              : 'Foram detectadas anomalias em um ou mais parâmetros da rede local.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Sinal Óptico & Estabilidade */}
        <AnalysisCard title="Conexão Óptica" icon={<Signal size={20} />} status={signalStatus}>
          <MetricItem 
            label="Sinal RX" 
            value={formatSignal(cpe.opticalSignal || 0)} 
            status={signalStatus}
          />
          <MetricItem 
            label="Estabilidade" 
            value={cpe.status} 
            status={cpe.status === 'Online' ? 'normal' : 'critical'}
          />
        </AnalysisCard>

        {/* Wi-Fi & Dispositivos */}
        <AnalysisCard title="Rede Sem Fio" icon={<Wifi size={20} />}>
          <div className="grid grid-cols-2 gap-4">
            <MetricItem 
              label="2.4GHz" 
              value={cpe.wifi24?.clients || 0} 
              subValue="cl." 
            />
            <MetricItem 
              label="5GHz" 
              value={cpe.wifi5?.clients || 0} 
              subValue="cl." 
            />
          </div>
          <MetricItem 
            label="Canal" 
            value={cpe.wifi24?.channel || '--'} 
            subValue="2.4G" 
          />
        </AnalysisCard>

        {/* LAN & DHCP */}
        <AnalysisCard title="Interface LAN" icon={<Network size={20} />}>
          <MetricItem 
            label="Estado DHCP" 
            value="Ativo" 
            status="normal"
          />
          <MetricItem 
            label="IP Local" 
            value={cpe.ipAddress || '---'} 
          />
        </AnalysisCard>

        {/* Latência & Performance */}
        <AnalysisCard title="Performance" icon={<ArrowDownUp size={20} />} status={(cpe.latency || 0) > 100 ? 'warning' : 'normal'}>
          <MetricItem 
            label="Latência" 
            value={`${cpe.latency || 0}ms`} 
            status={(cpe.latency || 0) > 100 ? 'warning' : 'normal'}
          />
          <MetricItem 
            label="Perda Pacotes" 
            value={`${cpe.packetLoss || 0}%`} 
            status={(cpe.packetLoss || 0) > 2 ? 'critical' : 'normal'}
          />
        </AnalysisCard>

        {/* Uptime & Sistema */}
        <AnalysisCard title="Sistema" icon={<Clock size={20} />}>
          <MetricItem 
            label="Uptime" 
            value={cpe?.uptime ? `${Math.floor(cpe.uptime / 86400)}d ${Math.floor((cpe.uptime % 86400) / 3600)}h` : '---'} 
          />
          <MetricItem 
            label="Último Inform" 
            value={new Date(cpe.lastInform).toLocaleTimeString()} 
          />
        </AnalysisCard>

        {/* Alertas Operacionais */}
        <AnalysisCard title="Alertas" icon={<Activity size={20} />} status={!networkHealth ? 'warning' : 'normal'}>
          <div className="space-y-2">
            {!networkHealth ? (
              <div className="flex items-start gap-2 p-2 bg-amber-50 rounded-lg border border-amber-100">
                <AlertTriangle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                <p className="text-[11px] text-amber-800 leading-tight">
                  Oscilação de sinal detectada nas últimas 24h.
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2 p-2 bg-emerald-50 rounded-lg border border-emerald-100">
                <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                <p className="text-[11px] text-emerald-800 leading-tight">
                  Nenhuma anomalia detectada no período.
                </p>
              </div>
            )}
          </div>
        </AnalysisCard>
      </div>
    </div>
  );
}



