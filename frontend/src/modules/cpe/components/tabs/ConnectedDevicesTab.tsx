import { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Loader2,
  Wifi, 
  Network, 
  Search, 
  RefreshCw, 
  ArrowUpDown,
  Laptop,
  Tv,
  Tablet,
  User,
  Info
} from 'lucide-react';
import { api, tableBodyClassName, tableHeaderCellClassName, tableHeaderRowClassName, tableRowClassName } from '../../../../shared';
import { useParams } from 'react-router-dom';

interface ConnectedDevice {
  id: string;
  name: string | null;
  ipAddress: string | null;
  macAddress: string | null;
  connectionType: 'wifi' | 'ethernet' | 'unknown';
  band: '2.4GHz' | '5GHz' | null;
  vendor: string | null;
  lastSeen: string | null;
  status: 'online' | 'offline' | 'unknown';
}

type SortField = 'name' | 'ipAddress' | 'lastSeen';
type SortOrder = 'asc' | 'desc';

export default function ConnectedDevicesTab() {
  const { id } = useParams<{ id: string }>();
  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const fetchDevices = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/cpes/${id}/connected-devices`);
      setDevices(data);
    } catch (err) {
      console.error('Erro ao buscar dispositivos conectados:', err);
      setError('Não foi possível carregar os dispositivos conectados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, [id]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const filteredDevices = devices
    .filter(device => {
      const search = searchTerm.toLowerCase();
      return (
        (device.name?.toLowerCase().includes(search)) ||
        (device.ipAddress?.toLowerCase().includes(search)) ||
        (device.macAddress?.toLowerCase().includes(search)) ||
        (device.connectionType.toLowerCase().includes(search))
      );
    })
    .sort((a, b) => {
      const valA = a[sortField] || '';
      const valB = b[sortField] || '';
      
      if (sortOrder === 'asc') {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });

  const getDeviceIcon = (name: string | null) => {
    const n = name?.toLowerCase() || '';
    if (n.includes('iphone') || n.includes('phone') || n.includes('galaxy')) return <Smartphone size={18} />;
    if (n.includes('tv') || n.includes('smart')) return <Tv size={18} />;
    if (n.includes('ipad') || n.includes('tablet')) return <Tablet size={18} />;
    if (n.includes('pc') || n.includes('laptop') || n.includes('desktop') || n.includes('notebook')) return <Laptop size={18} />;
    return <User size={18} />;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
        <Loader2 size={40} className="text-[#c76236] animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Buscando dispositivos na rede...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] px-6 text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-4">
          <Info size={32} />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">{error}</h3>
        <button 
          onClick={fetchDevices}
          className="mt-4 flex items-center gap-2 text-[#c76236] font-bold hover:underline"
        >
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-4 md:p-6 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 text-gray-800">
            <Smartphone size={20} />
            <h3 className="font-bold text-base md:text-lg">Dispositivos na Rede Local</h3>
          </div>
          
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -trangray-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por nome, IP ou MAC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#c76236]/20"
            />
          </div>
        </div>

        {filteredDevices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className={tableHeaderRowClassName}>
                <tr>
                  <th className={`${tableHeaderCellClassName} pr-4`}>
                    <button 
                      onClick={() => handleSort('name')}
                      className="flex items-center gap-2 text-[10px] uppercase font-bold text-gray-400 tracking-wider hover:text-gray-600 transition-colors"
                    >
                      Dispositivo <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className={`${tableHeaderCellClassName} px-4`}>
                    <button 
                      onClick={() => handleSort('ipAddress')}
                      className="flex items-center gap-2 text-[10px] uppercase font-bold text-gray-400 tracking-wider hover:text-gray-600 transition-colors"
                    >
                      Endereço IP <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className={`${tableHeaderCellClassName} px-4`}>MAC Address</th>
                  <th className={`${tableHeaderCellClassName} px-4`}>Conexão</th>
                  <th className={`${tableHeaderCellClassName} px-4`}>
                    <button 
                      onClick={() => handleSort('lastSeen')}
                      className="flex items-center gap-2 text-[10px] uppercase font-bold text-gray-400 tracking-wider hover:text-gray-600 transition-colors"
                    >
                      Visto em <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className={`${tableHeaderCellClassName} pl-4 text-right`}>Status</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {filteredDevices.map((device) => (
                  <tr key={device.id} className={tableRowClassName}>
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 group-hover:bg-blue-50 group-hover:text-[#c76236] transition-colors">
                          {getDeviceIcon(device.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-800 text-sm truncate">{device.name || 'Dispositivo Desconhecido'}</p>
                          <p className="text-[10px] text-gray-400 truncate uppercase font-medium">{device.vendor || 'Fabricante N/D'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600 font-mono">{device.ipAddress || '---'}</code>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-xs text-gray-600 font-mono">{device.macAddress || '---'}</p>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        {device.connectionType === 'wifi' ? (
                          <>
                            <Wifi size={14} className="text-amber-500" />
                            <span className="text-xs text-gray-600">Wi-Fi {device.band ? `(${device.band})` : ''}</span>
                          </>
                        ) : device.connectionType === 'ethernet' ? (
                          <>
                            <Network size={14} className="text-blue-500" />
                            <span className="text-xs text-gray-600">Cabo (LAN)</span>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Desconhecido</span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-xs text-gray-500">
                        {device.lastSeen ? new Date(device.lastSeen).toLocaleString() : '---'}
                      </p>
                    </td>
                    <td className="py-4 pl-4 text-right">
                      <span className={`
                        inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider
                        ${device.status === 'online' 
                          ? 'bg-emerald-50 text-emerald-600' 
                          : device.status === 'offline'
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-amber-50 text-amber-600'
                        }
                      `}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${device.status === 'online' ? 'bg-emerald-500' : device.status === 'offline' ? 'bg-gray-400' : 'bg-amber-400'}`}></span>
                        {device.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-3">
              <Search size={24} />
            </div>
            <p className="text-gray-500 text-sm font-medium">Nenhum dispositivo encontrado para os critérios de busca.</p>
            <button 
              onClick={() => setSearchTerm('')}
              className="mt-2 text-[#c76236] text-xs font-bold hover:underline"
            >
              Limpar Filtros
            </button>
          </div>
        )}
      </div>

      <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
        <Info size={18} className="text-[#c76236] shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-blue-900">Sobre os dados de dispositivos</p>
          <p className="text-[11px] text-blue-800 leading-relaxed">
            As informações exibidas são obtidas diretamente do CPE via TR-069 (Tabela de Hosts). 
            Alguns equipamentos podem demorar alguns minutos para atualizar o status de desconexão de um dispositivo. 
            Nomes de dispositivos dependem da identificação enviada pelo próprio equipamento terminal (DHCP Hostname).
          </p>
        </div>
      </div>
    </div>
  );
}



