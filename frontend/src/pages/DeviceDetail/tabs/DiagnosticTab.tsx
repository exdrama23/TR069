import React, { useState } from 'react';
import { ArrowDownUp, Zap, ChevronDown, Play, TrendingUp, FileText, Loader2, AlertCircle } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useDiagnostics } from '../../../hooks/useDiagnostics';
import DiagnosticResultModal from '../../../components/DiagnosticResultModal';

interface DiagnosticInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  isDropdown?: boolean;
  options?: string[];
  placeholder?: string;
  error?: boolean;
}

const DiagnosticInput: React.FC<DiagnosticInputProps> = ({ 
  label, 
  value, 
  onChange, 
  isDropdown = false, 
  options = [], 
  placeholder,
  error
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
            className="text-[14px] font-semibold text-gray-800 bg-transparent outline-none w-full appearance-none cursor-pointer"
          >
            {options.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        ) : (
          <input 
            type="text" 
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="text-[14px] font-semibold text-gray-800 bg-transparent outline-none w-full"
          />
        )}
        {isDropdown && <ChevronDown size={16} className="text-gray-600 flex-shrink-0 ml-2 pointer-events-none" />}
      </div>
    </div>
  );
};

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

export default function DiagnosticTab() {
  const { id } = useParams<{ id: string }>();
  const { loading, results, error, runPing, runTraceroute } = useDiagnostics(id || '');

  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'ping' | 'traceroute'>('ping');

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

  // Speed Test States
  const [speedServer, setSpeedServer] = useState('Hetzner (Germany)');
  const [speedType, setSpeedType] = useState('Download');

  const validateHost = (host: string) => {
    const ipRegex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
    return ipRegex.test(host) || domainRegex.test(host);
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
    runPing({
      host: pingHost,
      count: parseInt(pingCount),
      timeout: parseInt(pingTimeout),
      dataBlockSize: parseInt(pingSize)
    });
  };

  const handleTraceExecute = () => {
    if (!validateHost(traceHost)) {
      setTraceError(true);
      return;
    }
    setTraceError(false);
    runTraceroute({
      host: traceHost,
      maxHops: parseInt(traceMaxHops),
      timeout: parseInt(traceTimeout)
    });
  };

  const openReport = (type: 'ping' | 'traceroute') => {
    setModalType(type);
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
          status={results.ping?.DiagnosticsState}
          onShowDetails={() => openReport('ping')}
        >
          <DiagnosticInput 
            label="Host / IP" 
            value={pingHost} 
            onChange={handlePingHostChange} 
            error={pingError}
            placeholder="ex: 8.8.8.8"
          />
          <DiagnosticInput label="Repetições" value={pingCount} onChange={setPingCount} />
          <DiagnosticInput label="Timeout (ms)" value={pingTimeout} onChange={setPingTimeout} />
          <DiagnosticInput label="Tamanho Dados (Bytes)" value={pingSize} onChange={setPingSize} />
          
          {results.ping?.DiagnosticsState === 'Complete' && (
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
                  <span className="text-sm font-bold text-gray-800">{results.ping.AverageResponseTime}ms</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-400 font-bold uppercase">Perda</span>
                  <span className={`text-sm font-bold ${results.ping.FailureCount > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {Math.round((results.ping.FailureCount / (results.ping.SuccessCount + results.ping.FailureCount)) * 100)}%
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
          status={results.traceroute?.DiagnosticsState}
          onShowDetails={() => openReport('traceroute')}
        >
          <DiagnosticInput 
            label="Host / IP" 
            value={traceHost} 
            onChange={handleTraceHostChange} 
            error={traceError}
            placeholder="ex: google.com"
          />
          <DiagnosticInput label="Máximo de Saltos" value={traceMaxHops} onChange={setTraceMaxHops} />
          <DiagnosticInput label="Timeout (ms)" value={traceTimeout} onChange={setTraceTimeout} />
          
          {results.traceroute?.DiagnosticsState === 'Complete' && (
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
                <span className="text-sm font-bold text-gray-800">{results.traceroute.RouteHopsNumberOfEntries} hops</span>
              </div>
              <div className="mt-3 pt-3 border-t border-[#f5e6de] text-[10px] text-[#a86445] font-bold text-center uppercase tracking-wider">
                Ver lista detalhada de saltos
              </div>
            </div>
          )}
        </DiagnosticCard>
      </div>

      <div className="w-full">
        <DiagnosticCard 
          title="Speed Test" 
          icon={<Zap size={20} />} 
          showGraphIcon={false} 
          showLogIcon={false}
          onExecute={() => alert('Speed Test via TR-069 requer suporte a DownloadDiagnostics (TR-143) no firmware do equipamento.')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DiagnosticInput 
              label="Servidor de Teste" 
              value={speedServer} 
              onChange={setSpeedServer} 
              isDropdown={true} 
              options={['Hetzner (Germany)', 'DigitalOcean (USA)', 'Local Cache (Brazil)']}
            />
            <DiagnosticInput 
              label="Tipo de Teste" 
              value={speedType} 
              onChange={setSpeedType} 
              isDropdown={true} 
              options={['Download', 'Upload']}
            />
          </div>
        </DiagnosticCard>
      </div>

      <DiagnosticResultModal 
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type={modalType}
        data={results[modalType]}
        host={modalType === 'ping' ? pingHost : traceHost}
      />
    </div>
  );
}
