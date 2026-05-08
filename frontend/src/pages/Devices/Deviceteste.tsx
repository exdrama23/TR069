import {

  Eye as EyeIcon,

  RefreshCw as RefreshCwIcon,

  Router as RouterIcon,

  Loader2 as Loader2Icon,

  SearchX as SearchXIcon,

  Delete,

  Sliders

} from 'lucide-react';

import { Link } from 'react-router-dom';

import { useState, useMemo, useEffect } from 'react';

import { StatusBadge } from '../../components/common/StatusBadge';

import { formatUptime, formatSignal, getSignalColor } from '../../utils/formatters';

import type { ICpe } from '../../types/cpe.types';

import api from '../../services/api';



interface FilterInputProps {

  placeholder: string;

  value: string;

  onChange: (val: string) => void;

}



// 1. Inputs redesenhados para o formato pílula e flat

const FilterInput: React.FC<FilterInputProps> = ({ placeholder, value, onChange }) => {

  return (

    <div className="flex items-center px-4 py-2 border border-neutral-200 rounded-full bg-white hover:bg-neutral-50 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all w-full">

      <input

        type="text"

        placeholder={placeholder}

        value={value}

        onChange={(e) => onChange(e.target.value)}

        className="w-full text-sm text-[#0f0f0f] placeholder-neutral-500 bg-transparent outline-none"

      />

    </div>

  );

};



export default function DevicesList() {

  const [cpes, setCpes] = useState<ICpe[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

 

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

      setError(null);

    } catch (err: any) {

      console.error('Erro ao buscar CPEs:', err);

      setError('Não foi possível carregar a lista de dispositivos.');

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

    <div className="flex flex-col gap-6 font-sans">

      {/* HEADER DA PÁGINA */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

        <div>

          <h2 className="text-2xl font-semibold text-[#0f0f0f] tracking-tight leading-snug">Dispositivos gerenciados</h2>

          <p className="text-neutral-600 text-sm mt-1">

            Exibindo <span className="font-semibold text-[#0f0f0f]">{filteredCpes.length}</span> de {cpes.length} unidades na rede

          </p>

        </div>

        {/* Botão primário com azul sólido estilo YT e arredondamento total */}

        <button

          onClick={fetchCpes}

          disabled={loading}

          className="flex items-center justify-center gap-2 bg-[#065fd4] hover:bg-[#0056b3] disabled:bg-neutral-300 text-white px-5 py-2.5 rounded-full font-medium text-sm transition-colors w-full md:w-auto"

        >

          {loading ? <Loader2Icon className="animate-spin" size={18} /> : <RefreshCwIcon size={18} />}

          Sincronizar rede

        </button>

      </div>



      {error && (

        <div className="bg-red-50 border border-red-200 text-[#cc0000] px-4 py-3 rounded-lg text-sm font-medium">

          {error}

        </div>

      )}



      {/* ÁREA DE FILTROS */}

      <div className="w-full bg-white border border-neutral-200 rounded-3xl p-5">

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">

          <FilterInput

            placeholder="Serial Number"

            value={filters.serialNumber}

            onChange={(val) => setFilters(f => ({ ...f, serialNumber: val }))}

          />

          <FilterInput

            placeholder="Alias"

            value={filters.alias}

            onChange={(val) => setFilters(f => ({ ...f, alias: val }))}

          />

          <FilterInput

            placeholder="Agent Endpoint ID"

            value={filters.endpointId}

            onChange={(val) => setFilters(f => ({ ...f, endpointId: val }))}

          />

          <FilterInput

            placeholder="IP Address"

            value={filters.ipAddress}

            onChange={(val) => setFilters(f => ({ ...f, ipAddress: val }))}

          />

          <FilterInput

            placeholder="Connection IP"

            value={filters.connectionIp}

            onChange={(val) => setFilters(f => ({ ...f, connectionIp: val }))}

          />

          <FilterInput

            placeholder="PPPoE User"

            value={filters.pppoeUser}

            onChange={(val) => setFilters(f => ({ ...f, pppoeUser: val }))}

          />

          <FilterInput

            placeholder="WAN MAC Address"

            value={filters.wanMac}

            onChange={(val) => setFilters(f => ({ ...f, wanMac: val }))}

          />

         

          <div className="flex items-center gap-2 pl-2">

            <button

              onClick={clearFilters}

              title="Limpar Filtros"

              className="p-2 text-neutral-500 hover:text-[#0f0f0f] hover:bg-neutral-100 rounded-full transition-colors"

            >

              <Delete size={20} strokeWidth={1.5} />

            </button>

           

            <button

              title="Filtros Avançados"

              className="p-2 text-neutral-500 hover:text-[#0f0f0f] hover:bg-neutral-100 rounded-full transition-colors"

            >

              <Sliders size={20} strokeWidth={1.5} />

            </button>

          </div>

        </div>

      </div>



      {/* TABELA DE DADOS */}

      {/* Removida a sombra pesada, mantida apenas a borda fina */}

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">

        <div className="overflow-x-auto">

          <table className="w-full text-left border-collapse min-w-[1000px]">

            <thead>

              {/* Fundo branco e texto utilitário para o cabeçalho */}

              <tr className="bg-white border-b border-neutral-200">

                <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Status</th>

                <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Dispositivo / S/N</th>

                <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Contrato / PPPoE</th>

                <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Nível de sinal</th>

                <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Tempo online</th>

                <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider text-right">Ações</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-neutral-100">

              {loading ? (

                <tr>

                  <td colSpan={6} className="px-6 py-20 text-center text-neutral-500">

                    <div className="flex flex-col items-center gap-4">

                      <div className="relative">

                        <Loader2Icon className="animate-spin text-[#065fd4]" size={40} />

                        <div className="absolute inset-0 flex items-center justify-center">

                          <RouterIcon size={16} className="text-[#065fd4] opacity-50" />

                        </div>

                      </div>

                      <span className="text-sm font-medium animate-pulse">Mapeando rede...</span>

                    </div>

                  </td>

                </tr>

              ) : filteredCpes.length > 0 ? (

                filteredCpes.map((cpe) => (

                  // Hover neutro em vez de azulado

                  <tr key={cpe.id} className="hover:bg-neutral-50 transition-colors group">

                    <td className="px-6 py-4">

                      <StatusBadge status={cpe.status} />

                    </td>

                    <td className="px-6 py-4">

                      <div className="flex flex-col">

                        <span className="font-semibold text-[#0f0f0f] text-sm group-hover:text-[#065fd4] transition-colors">{cpe.serialNumber}</span>

                        <span className="text-xs text-neutral-500">{cpe.modelName}</span>

                      </div>

                    </td>

                    <td className="px-6 py-4">

                      <div className="flex flex-col">

                        <span className="text-sm font-medium text-[#0f0f0f]">{cpe.pppoeUser || 'N/A'}</span>

                        <span className="text-xs text-neutral-500 font-mono">{cpe.ipAddress}</span>

                      </div>

                    </td>

                    <td className="px-6 py-4">

                      <div className="flex items-center gap-2">

                        <div className={`w-2 h-2 rounded-full ${getSignalColor(cpe.opticalSignal).replace('text-', 'bg-')}`} />

                        <span className={`text-sm font-medium ${getSignalColor(cpe.opticalSignal)}`}>

                          {formatSignal(cpe.opticalSignal)}

                        </span>

                      </div>

                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-neutral-600">

                      {formatUptime(cpe.uptime)}

                    </td>

                    <td className="px-6 py-4 text-right">

                      {/* Botão de ação estilo Ghost Button (sem fundo, ganha cor no hover) */}

                      <Link

                        to={`/devices/${cpe.id}`}

                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#065fd4] hover:bg-[#e5f0fa] transition-colors rounded-full"

                      >

                        <EyeIcon size={16} /> Detalhes

                      </Link>

                    </td>

                  </tr>

                ))

              ) : (

                <tr>

                  <td colSpan={6} className="px-6 py-24 text-center">

                    <div className="flex flex-col items-center gap-3">

                      <SearchXIcon size={48} className="text-neutral-300" />

                      <div className="flex flex-col">

                        <span className="text-base font-semibold text-[#0f0f0f]">Nenhum dispositivo encontrado</span>

                        <p className="text-sm text-neutral-500 mt-1">Refine seus termos de busca ou filtros.</p>

                      </div>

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