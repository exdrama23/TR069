import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Search,
  Network,
  Monitor,
  Smartphone,
  Laptop,
  Tv,
  Tablet,
  RefreshCw,
  AlertTriangle,
  Info,
  User,
  Wifi,
  Globe,
  Clock,
  Activity
} from 'lucide-react';
import api from '../../../services/api';
import {
  tableBodyClassName,
  tableHeaderCellClassName,
  tableHeaderRowClassName,
  tableRowClassName
} from '../../../types/globalStyles';

interface DiscoveredHost {
  name: string;
  ipAddress: string;
  macAddress: string;
  interfaceType: string;
  active: boolean;
  leaseTime: number | null;
}

interface DiscoveryData {
  serialNumber: string;
  modelName: string;
  softwareVersion: string;
  uptime: number;
  localIp: string;
  macAddress: string;
  dhcpPool: {
    totalAddresses: number;
    usedAddresses: number;
    freeAddresses: number;
    subnetMask: string;
    gateway: string;
    dnsServers: string[];
  };
  connectedHosts: DiscoveredHost[];
  totalHosts: number;
}

export default function DiscoveryTab() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<DiscoveryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDiscovery = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data: result } = await api.get(`/cpes/${id}/discovery`);
      setData(result);
    } catch (err) {
      console.error('Erro ao buscar dados de descoberta:', err);
      setError('Não foi possível carregar os dados de descoberta da rede.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscovery();
  }, [id]);

  const getDeviceIcon = (name: string) => {
    const n = name?.toLowerCase() || '';
    if (n.includes('iphone') || n.includes('phone') || n.includes('galaxy')) return <Smartphone size={16} />;
    if (n.includes('tv') || n.includes('smart')) return <Tv size={16} />;
    if (n.includes('ipad') || n.includes('tablet')) return <Tablet size={16} />;
    if (n.includes('pc') || n.includes('laptop') || n.includes('desktop') || n.includes('notebook')) return <Laptop size={16} />;
    return <User size={16} />;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
        <Search size={32} className="text-indigo-500 animate-pulse mb-4" />
        <p className="text-slate-500 font-medium">Escaneando rede local...</p>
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
          onClick={fetchDiscovery}
          className="mt-4 flex items-center gap-2 text-blue-600 font-bold hover:underline"
        >
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-slate-200 shadow-sm text-center">
        <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-4">
          <Network size={32} />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Dados não disponíveis</h3>
        <p className="text-slate-500 text-sm">Não foi possível obter informações de descoberta de rede.</p>
      </div>
    );
  }

  const dhcpUsage = data.dhcpPool.totalAddresses > 0
    ? Math.round((data.dhcpPool.usedAddresses / data.dhcpPool.totalAddresses) * 100)
    : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Informações do Dispositivo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Monitor size={16} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Modelo</span>
          </div>
          <p className="font-bold text-slate-800 text-sm">{data.modelName}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Globe size={16} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Firmware</span>
          </div>
          <p className="font-bold text-slate-800 text-sm">{data.softwareVersion}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Activity size={16} />
            <span className="text-[10px] font-bold uppercase tracking-wider">IP Local</span>
          </div>
          <p className="font-bold text-slate-800 text-sm font-mono">{data.localIp}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Clock size={16} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Uptime</span>
          </div>
          <p className="font-bold text-slate-800 text-sm">{Math.floor(data.uptime / 86400)}d {Math.floor((data.uptime % 86400) / 3600)}h</p>
        </div>
      </div>

      {/* Pool DHCP */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-emerald-600">
          <Wifi size={20} />
          <h3 className="font-bold text-base">Pool DHCP</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Endereços Totais</p>
            <p className="text-lg font-bold text-slate-800">{data.dhcpPool.totalAddresses}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Em Uso</p>
            <p className="text-lg font-bold text-blue-600">{data.dhcpPool.usedAddresses}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Disponíveis</p>
            <p className={`text-lg font-bold ${data.dhcpPool.freeAddresses < 20 ? 'text-amber-500' : 'text-emerald-600'}`}>
              {data.dhcpPool.freeAddresses}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Utilização</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${dhcpUsage > 80 ? 'bg-amber-500' : dhcpUsage > 50 ? 'bg-blue-500' : 'bg-emerald-500'}`}
                  style={{ width: `${Math.min(dhcpUsage, 100)}%` }}
                />
              </div>
              <span className="text-sm font-bold text-slate-700">{dhcpUsage}%</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-slate-500">
          <span>Gateway: <strong className="text-slate-700 font-mono">{data.dhcpPool.gateway}</strong></span>
          <span>Máscara: <strong className="text-slate-700 font-mono">{data.dhcpPool.subnetMask}</strong></span>
          <span>DNS: <strong className="text-slate-700 font-mono">{data.dhcpPool.dnsServers.join(', ')}</strong></span>
        </div>
      </div>

      {/* Hosts Conectados */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 text-indigo-600">
            <Network size={20} />
            <h3 className="font-bold text-base">Dispositivos Descobertos na Rede</h3>
            <span className="text-xs text-slate-400 font-medium">({data.totalHosts} dispositivos)</span>
          </div>
          <button
            onClick={fetchDiscovery}
            className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
          >
            <RefreshCw size={12} /> Atualizar
          </button>
        </div>

        {data.connectedHosts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className={tableHeaderRowClassName}>
                <tr>
                  <th className={`${tableHeaderCellClassName} pr-4`}>Dispositivo</th>
                  <th className={`${tableHeaderCellClassName} px-4`}>Endereço IP</th>
                  <th className={`${tableHeaderCellClassName} px-4`}>MAC Address</th>
                  <th className={`${tableHeaderCellClassName} px-4`}>Interface</th>
                  <th className={`${tableHeaderCellClassName} px-4`}>Tempo Restante</th>
                  <th className={`${tableHeaderCellClassName} pl-4 text-right`}>Status</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {data.connectedHosts.map((host, index) => (
                  <tr key={index} className={tableRowClassName}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                          {getDeviceIcon(host.name)}
                        </div>
                        <p className="font-bold text-slate-800 text-sm truncate max-w-[150px]">{host.name}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <code className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-mono">{host.ipAddress}</code>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs text-slate-600 font-mono">{host.macAddress || '---'}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-medium ${host.interfaceType?.toLowerCase().includes('wifi') ? 'text-amber-600' : 'text-blue-600'}`}>
                        {host.interfaceType || 'desconhecido'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs text-slate-500">
                        {host.leaseTime ? `${Math.round(host.leaseTime / 60)}min` : '---'}
                      </p>
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        host.active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${host.active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {host.active ? 'online' : 'offline'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-3">
              <Search size={24} />
            </div>
            <p className="text-slate-500 text-sm font-medium">Nenhum dispositivo conectado encontrado.</p>
          </div>
        )}
      </div>

      <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
        <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-blue-900">Sobre a descoberta de rede</p>
          <p className="text-[11px] text-blue-800 leading-relaxed">
            A descoberta é realizada através da tabela de hosts do CPE via TR-069. 
            Dispositivos podem levar alguns minutos para aparecer ou desaparecer da lista após desconexão.
          </p>
        </div>
      </div>
    </div>
  );
}
