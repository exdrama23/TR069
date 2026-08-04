import React, { useState } from 'react';
import { ArrowDownUp, ChevronDown, Play, TrendingUp, FileText, Loader2, AlertCircle } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useDiagnostics, PingResult, TracerouteResult } from '../../../cpe/hooks/useDiagnostics';
import DiagnosticResultModal from '../../../cpe/components/DiagnosticResultModal';

interface DiagnosticInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  isDropdown?: boolean;
  placeholder?: string;
  error?: boolean;
  inputType?: React.HTMLInputTypeAttribute;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  transformValue?: (value: string) => string;
}

const presets = [
  { label: "Personalizado", value: "" },
  { label: "Google DNS", value: "8.8.8.8" },
  { label: "Cloudflare DNS", value: "1.1.1.1" },
  { label: "OpenDNS", value: "208.67.222.222" },
  { label: "Google", value: "google.com" },
];

const DiagnosticInput: React.FC<DiagnosticInputProps> = ({ 
  label, 
  value, 
  onChange, 
  isDropdown = false, 
  placeholder,
  error,
  inputType = 'text',
  inputMode,
  maxLength,
  transformValue,
}) => {
  return (
    <div className={`flex flex-col justify-center px-4 py-2.5 border rounded-lg bg-white mb-3 transition-colors ${error ? 'border-rose-300 bg-rose-50' : 'border-gray-100'}`}>
      <span className={`text-[12px] font-medium mb-0.5 ${error ? 'text-rose-500' : 'text-gray-500'}`}>
        {label}
      </span>
      <div className="flex justify-between items-center">
        {isDropdown ? (
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
          >
            {presets.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={inputType}
            value={value}
            onChange={(e) => {
              const nextValue = transformValue ? transformValue(e.target.value) : e.target.value;
              onChange(nextValue);
            }}
            placeholder={placeholder}
            inputMode={inputMode}
            maxLength={maxLength}
            className="text-[14px] font-semibold text-gray-800 bg-transparent outline-none w-full"
          />
        )}
        {isDropdown && <ChevronDown size={16} className="text-gray-600 flex-shrink-0 ml-2 pointer-events-none" />}
      </div>
    </div>
  );
};


// onChange={(e) => {
//   let value = e.target.value.replace(/[^\d]/g, "");

//   if (value.length > 12) value = value.slice(0, 12);

//   const parts = [];
//   for (let i = 0; i < value.length; i += 3) {
//     parts.push(value.slice(i, i + 3));
//   }

//   onChange(parts.join("."));
// }}
interface DiagnosticCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onExecute: () => void;
  isLoading?: boolean;
  showGraphIcon?: boolean;
  showLogIcon?: boolean;
  status?: string;
  onShowDetails?: () => void;
  onShowGraph?: () => void;
  onShowReport?: () => void;
}

const DiagnosticCard: React.FC<DiagnosticCardProps> = ({ 
  title, 
  icon, 
  children, 
  onExecute,
  isLoading = false,
  showGraphIcon = false, 
  showLogIcon = false,
  status,
  onShowDetails
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-50 flex flex-col h-full font-sans">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="text-gray-800">
            {icon}
          </div>
          <h3 className="text-[16px] font-bold text-gray-800">{title}</h3>
        </div>
        {status && (
          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
            status === 'Complete' ? 'bg-emerald-100 text-emerald-700' : 
            status === 'Requested' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'
          }`}>
            {status}
          </span>
        )}
      </div>

      <div className="flex-1">
        {children}
      </div>

      <div className="flex justify-end items-center gap-4 mt-6 pt-2">
        {showGraphIcon && (
          <button 
            onClick={onShowDetails}
            className="text-[#b46b47] hover:text-[#8f5234] transition-colors disabled:opacity-30" 
            disabled={isLoading}
          >
            <TrendingUp size={20} strokeWidth={2} />
          </button>
        )}
        {showLogIcon && (
          <button 
            onClick={onShowDetails}
            className="text-[#b46b47] hover:text-[#8f5234] transition-colors disabled:opacity-30" 
            disabled={isLoading}
          >
            <FileText size={20} strokeWidth={2} />
          </button>
        )}
        <button 
          onClick={onExecute}
          disabled={isLoading}
          className="text-[#b46b47] hover:text-[#8f5234] transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 size={22} className="animate-spin" />
          ) : (
            <Play size={22} strokeWidth={1.5} />
          )}
        </button>
      </div>
    </div>
  );
};

const sanitizeHostInput = (value: string) => value.trim();

export default function DiagnosticTab() {
  const { id } = useParams<{ id: string }>();
  const { loading, results, error, runPing, runTraceroute } = useDiagnostics(id || '');

  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'ping' | 'traceroute'>('ping');
  const [, setModalView] = useState<'chart' | 'report'>('chart');

  // Ping States
  const [pingHost, setPingHost] = useState('8.8.8.8');
  const [pingCount, setPingCount] = useState('4');
  const [pingTimeout, setPingTimeout] = useState('1000');
  const [pingSize, setPingSize] = useState('64');
  const [pingError, setPingError] = useState(false);

  // Traceroute States
  const [traceHost, setTraceHost] = useState('8.8.8.8');
  const [traceMaxHops, setTraceMaxHops] = useState('30');
  const [traceTimeout, setTraceTimeout] = useState('5000');
  const [traceError, setTraceError] = useState(false);

  const validateHost = (host: string) => {
    if (!host || host.trim().length === 0) return false;
    // IPv4
    const ipRegex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (ipRegex.test(host)) return true;
    // Domain / hostname (TR-069 aceita ambos)
    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
    return domainRegex.test(host);
  };

  const clampNumeric = (value: string, min: number, max: number): string => {
    const digits = value.replace(/[^\d]/g, '');
    if (digits === '') return '';
    const num = parseInt(digits, 10);
    if (isNaN(num)) return '';
    if (num < min) return String(min);
    if (num > max) return String(max);
    return String(num);
  };

  const handlePingHostChange = (val: string) => {
    setPingHost(val);
    setPingError(val !== '' && !validateHost(val));
  };

  const handleTraceHostChange = (val: string) => {
    setTraceHost(val);
    setTraceError(val !== '' && !validateHost(val));
  };

  const handlePingExecute = () => {
    if (!validateHost(pingHost)) {
      setPingError(true);
      return;
    }
    setPingError(false);
    const count = parseInt(pingCount, 10);
    const timeout = parseInt(pingTimeout, 10);
    const size = parseInt(pingSize, 10);
    runPing({
      host: pingHost,
      count: isNaN(count) ? 4 : count,
      timeout: isNaN(timeout) ? 1000 : timeout,
      dataBlockSize: isNaN(size) ? 64 : size,
    });
  };

  const handleTraceExecute = () => {
    if (!validateHost(traceHost)) {
      setTraceError(true);
      return;
    }
    setTraceError(false);
    const maxHops = parseInt(traceMaxHops, 10);
    const timeout = parseInt(traceTimeout, 10);
    runTraceroute({
      host: traceHost,
      maxHops: isNaN(maxHops) ? 30 : maxHops,
      timeout: isNaN(timeout) ? 5000 : timeout,
    });
  };

  const openReport = (type: 'ping' | 'traceroute', view: 'chart' | 'report' = 'chart') => {
    setModalType(type);
    setModalView(view);
    setModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
        <DiagnosticCard 
          title="Ping" 
          icon={<ArrowDownUp size={20} />} 
          showGraphIcon={!!results.ping} 
          showLogIcon={!!results.ping}
          onExecute={handlePingExecute}
          isLoading={loading.ping}
          status={(results.ping as PingResult | undefined)?.DiagnosticsState}
          onShowDetails={() => openReport('ping')}
        >
          <DiagnosticInput 
            label="Host / IP" 
            value={pingHost} 
            onChange={handlePingHostChange} 
            error={pingError}
            placeholder="ex: 8.8.8.8"
            inputType="text"
            inputMode="text"
            maxLength={253}
            transformValue={sanitizeHostInput}
          />
          <DiagnosticInput
            label="Repetições"
            value={pingCount}
            onChange={setPingCount}
            inputType="text"
            inputMode="numeric"
            maxLength={3}
            transformValue={(value) => clampNumeric(value, 1, 999)}
          />
          <DiagnosticInput
            label="Timeout (ms)"
            value={pingTimeout}
            onChange={setPingTimeout}
            inputType="text"
            inputMode="numeric"
            maxLength={5}
            transformValue={(value) => clampNumeric(value, 100, 60000)}
          />
          <DiagnosticInput
            label="Tamanho Dados (Bytes)"
            value={pingSize}
            onChange={setPingSize}
            inputType="text"
            inputMode="numeric"
            maxLength={5}
            transformValue={(value) => clampNumeric(value, 8, 65507)}
          />
          
          {((results.ping as PingResult | undefined)?.DiagnosticsState === 'Complete') && (
            <div 
              onClick={() => openReport('ping')}
              className="mt-4 p-4 bg-[#fdf6f2] rounded-2xl border border-[#f5e6de] cursor-pointer hover:bg-[#f8ede6] transition-all group"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-bold text-[#a86445] uppercase tracking-widest">Resultado do Teste</span>
                <TrendingUp size={14} className="text-[#a86445] opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-400 font-bold uppercase">Média</span>
                  <span className="text-sm font-bold text-gray-800">{(results.ping as PingResult).AverageResponseTime}ms</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-400 font-bold uppercase">Perda</span>
                  <span className={`text-sm font-bold ${(results.ping as PingResult).FailureCount > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {Math.round(((results.ping as PingResult).FailureCount / ((results.ping as PingResult).SuccessCount + (results.ping as PingResult).FailureCount)) * 100)}%
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#f5e6de] text-[10px] text-[#a86445] font-bold text-center uppercase tracking-wider">
                Clique para ver gráfico completo
              </div>
            </div>
          )}
        </DiagnosticCard>

        <DiagnosticCard 
          title="Traceroute" 
          icon={<ArrowDownUp size={20} />} 
          showGraphIcon={!!results.traceroute} 
          showLogIcon={!!results.traceroute}
          onExecute={handleTraceExecute}
          isLoading={loading.traceroute}
          status={(results.traceroute as TracerouteResult | undefined)?.DiagnosticsState}
          onShowDetails={() => openReport('traceroute')}
        >
          <DiagnosticInput 
            label="Host / IP" 
            value={traceHost} 
            onChange={handleTraceHostChange} 
            error={traceError}
            placeholder="ex: google.com"
            inputType="text"
            inputMode="text"
            maxLength={253}
            transformValue={sanitizeHostInput}
          />
          <DiagnosticInput
            label="Máximo de Saltos"
            value={traceMaxHops}
            onChange={setTraceMaxHops}
            inputType="text"
            inputMode="numeric"
            maxLength={3}
            transformValue={(value) => clampNumeric(value, 1, 255)}
          />
          <DiagnosticInput
            label="Timeout (ms)"
            value={traceTimeout}
            onChange={setTraceTimeout}
            inputType="text"
            inputMode="numeric"
            maxLength={5}
            transformValue={(value) => clampNumeric(value, 100, 120000)}
          />
          
          {((results.traceroute as TracerouteResult | undefined)?.DiagnosticsState === 'Complete') && (
            <div 
              onClick={() => openReport('traceroute')}
              className="mt-4 p-4 bg-[#fdf6f2] rounded-2xl border border-[#f5e6de] cursor-pointer hover:bg-[#f8ede6] transition-all group"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-bold text-[#a86445] uppercase tracking-widest">Rota Identificada</span>
                <FileText size={14} className="text-[#a86445] opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-gray-400 font-bold uppercase">Total de Saltos</span>
                <span className="text-sm font-bold text-gray-800">{(results.traceroute as TracerouteResult).RouteHopsNumberOfEntries} hops</span>
              </div>
              <div className="mt-3 pt-3 border-t border-[#f5e6de] text-[10px] text-[#a86445] font-bold text-center uppercase tracking-wider">
                Ver lista detalhada de saltos
              </div>
            </div>
          )}
        </DiagnosticCard>
      </div>

      <DiagnosticResultModal 
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type={modalType}
        data={(results[modalType] as { DiagnosticsState?: string; AverageResponseTime?: number; ResponseTime?: number; SuccessCount?: number; FailureCount?: number; RouteHopsNumberOfEntries?: number }) || {}}
        host={modalType === 'ping' ? pingHost : traceHost}
      />
    </div>
  );
}

