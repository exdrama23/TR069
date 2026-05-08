import { Tag, SlidersHorizontal, FileText, Columns, Plus, Trash2, PenLine, ChevronDown, Loader2, SearchX, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import { StatusBadge } from "../../components/common/StatusBadge";
import { formatUptime, formatSignal, getSignalColor } from "../../utils/formatters";
import { ICpe } from "../../types/cpe.types";
import api from '../../services/api';
import { tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName } from "../../types/globalStyles";
import { GlobalButton } from "../../types/globalStyles";

const TextInput = ({ placeholder, value, onChange }: { placeholder: string, value?: string, onChange?: (val: string) => void }) => (
  <div className="w-full">
    <input
      type="text"
      placeholder={placeholder}
      value={value || ''}
      onChange={(e) => onChange && onChange(e.target.value)}
      className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm text-gray-700 placeholder-gray-500 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
    />
  </div>
);

const SelectInput = ({ placeholder }: { placeholder: string }) => (
  <div className="w-full relative">
    <select 
      className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm text-gray-600 appearance-none bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors cursor-pointer"
      defaultValue=""
    >
      <option value="" disabled hidden>{placeholder}</option>
    </select>
    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-400">
      <ChevronDown size={16} />
    </div>
  </div>
);

export default function DevicesList() {
  const [cpes, setCpes] = useState<ICpe[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [filters, setFilters] = useState({
    serialNumber: '',
    alias: '',
    endpointId: '',
    ipAddress: '',
    connectionIp: '',
    pppoeUser: '',
    wanMac: ''
  });

  const fetchCpes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/cpes');
      setCpes(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCpes();
  }, []);

  const filteredCpes = useMemo(() => {
    return cpes.filter(cpe => {
      const matchSerial = !filters.serialNumber || (cpe.serialNumber || '').toLowerCase().includes(filters.serialNumber.toLowerCase());
      const matchIp = !filters.ipAddress || (cpe.ipAddress || '').includes(filters.ipAddress);
      const matchPppoe = !filters.pppoeUser || (cpe.pppoeUser || '').toLowerCase().includes(filters.pppoeUser.toLowerCase());
      const matchMac = !filters.wanMac || (cpe.macAddress || '').toLowerCase().includes(filters.wanMac.toLowerCase());
      return matchSerial && matchIp && matchPppoe && matchMac;
    });
  }, [cpes, filters]);

  const clearFilters = () => {
    setFilters({
      serialNumber: '',
      alias: '',
      endpointId: '',
      ipAddress: '',
      connectionIp: '',
      pppoeUser: '',
      wanMac: ''
    });
  };

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <TextInput placeholder="Número de Série" value={filters.serialNumber} onChange={(val) => setFilters(f => ({ ...f, serialNumber: val }))} />
        <TextInput placeholder="Apelido" value={filters.alias} onChange={(val) => setFilters(f => ({ ...f, alias: val }))} />
        <TextInput placeholder="Endpoint ID do Age..." value={filters.endpointId} onChange={(val) => setFilters(f => ({ ...f, endpointId: val }))} />
        <TextInput placeholder="Endereço IP" value={filters.ipAddress} onChange={(val) => setFilters(f => ({ ...f, ipAddress: val }))} />
        <TextInput placeholder="IP de Conexão" value={filters.connectionIp} onChange={(val) => setFilters(f => ({ ...f, connectionIp: val }))} />
        <TextInput placeholder="Usuário PPPoE" value={filters.pppoeUser} onChange={(val) => setFilters(f => ({ ...f, pppoeUser: val }))} />

        <TextInput placeholder="Endereço MAC" value={filters.wanMac} onChange={(val) => setFilters(f => ({ ...f, wanMac: val }))} />
        <TextInput placeholder="Filtro de Etiqueta" />
        <SelectInput placeholder="Fabricante" />
        <SelectInput placeholder="Versão do Firmware" />
        <SelectInput placeholder="Status" />
        <SelectInput placeholder="Modelo" />

        <SelectInput placeholder="Protocolo" />
        <SelectInput placeholder="Tipo" />
        
        <div className="flex items-center gap-3 pl-2 col-span-1 md:col-span-1 xl:col-span-4">
          <button onClick={clearFilters} className="text-gray-400 hover:text-gray-700 transition-colors flex items-center justify-center p-1.5 border border-gray-300 rounded-md">
            <div className="flex items-center relative">
               <Tag size={18} />
               <span className="absolute text-[9px] font-bold -right-0.5 -top-0.5 bg-white rounded-full leading-none">x</span>
            </div>
          </button>
          <button className="text-gray-400 hover:text-gray-700 transition-colors p-1.5">
            <SlidersHorizontal size={20} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-4 text-gray-500">
          <button className="hover:text-gray-800 transition-colors">
            <FileText size={22} strokeWidth={1.5} />
          </button>
          <button className="hover:text-gray-800 transition-colors">
            <Columns size={22} strokeWidth={1.5} />
          </button>
        </div>
        
        <button className={GlobalButton}>
          <Plus size={18} />
          Adicionar dispositivo
        </button>
      </div>

      <div className={tableContainerClassName}>
        <div className={tableWrapperClassName}>
          <table className={tableClassName}>
            <thead>
              <tr className={tableHeaderRowClassName}>
                
                <th className={tableHeaderCellClassName}>Dispositivo / S/N</th>
                <th className={tableHeaderCellClassName}>Contrato / PPPoE</th>
                <th className={tableHeaderCellClassName}>Nível de sinal</th>
                <th className={tableHeaderCellClassName}>Tempo online</th>
                <th className={tableHeaderCellClassName}>Status</th>
                <th className={`${tableHeaderCellClassName} text-right`}>Ações</th>
              </tr>
            </thead>
            <tbody className={tableBodyClassName}>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-gray-500">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="animate-spin text-[#1f3b4d]" size={32} />
                      <span className="text-sm font-medium">Carregando...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCpes.length > 0 ? (
                filteredCpes.map((cpe) => (
                  <tr key={cpe.id} className={tableRowClassName}>
                    
                    <td className={tableCellClassName}>
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-800 text-sm group-hover:text-blue-600 transition-colors">{cpe.serialNumber}</span>
                        <span className="text-xs text-gray-500">{cpe.modelName || "-"}</span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-800">{cpe.pppoeUser || "N/A"}</span>
                        <span className="text-xs text-gray-500 font-mono">{cpe.ipAddress || "-"}</span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getSignalColor(cpe.opticalSignal || 0).replace("text-", "bg-")}`} />
                        <span className={`text-sm font-medium ${getSignalColor(cpe.opticalSignal || 0)}`}>{formatSignal(cpe.opticalSignal)}</span>
                      </div>
                    </td>
                    <td className={`${tableCellClassName} text-sm font-medium text-gray-600`}>{formatUptime(cpe.uptime || 0)}</td>
                    <td className={tableCellClassName}><StatusBadge status={cpe.status as any} /></td>
                    <td className={`${tableCellClassName} text-right`}>
                      <div className="flex items-center justify-end gap-3">
                        <Link to={`/devices/${cpe.id}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-black transition-colors rounded-lg hover:text-[#a76ae1]"><Eye size={14} /> DETALHES</Link>
                        <button className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="Excluir"><Trash2 size={18} strokeWidth={1.5} /></button>
                        <button className="p-1.5 text-gray-400 hover:text-blue-500 transition-colors" title="Editar"><PenLine size={18} strokeWidth={1.5} /></button>
                      </div>
                    </td>
                    
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <SearchX size={40} />
                      <span className="text-sm text-gray-500">Nenhum dispositivo encontrado.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}





