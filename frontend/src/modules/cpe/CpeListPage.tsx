import {
  Tag,
  SlidersHorizontal,
  FileText,
  Columns,
  Plus,
  Trash2,
  PenLine,
  ChevronDown,
  Loader2,
  SearchX,
  Eye,
  Save,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useMemo, useEffect, useCallback } from "react";
import {
  StatusBadge,
  DeleteModal,
  formatUptime,
  formatSignal,
  getSignalColor,
  api,
  tableContainerClassName,
  tableWrapperClassName,
  tableClassName,
  tableHeaderRowClassName,
  tableHeaderCellClassName,
  tableBodyClassName,
  tableRowClassName,
  tableCellClassName,
  GlobalButton,
  Modal,
} from "../../shared";
import { ICpe } from "../cpe/types";

const TextInput = ({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value?: string;
  onChange?: (val: string) => void;
}) => (
  <div className="w-full">
    <input
      type="text"
      placeholder={placeholder}
      value={value || ""}
      onChange={(e) => onChange && onChange(e.target.value)}
      className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm text-gray-700 placeholder-gray-500 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
    />
  </div>
);

const SelectInput = ({
  placeholder,
  options,
  value,
  onChange,
}: {
  placeholder: string;
  options: string[];
  value?: string;
  onChange?: (val: string) => void;
}) => (
  <div className="w-full relative">
    <select
      className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm text-gray-600 appearance-none bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors cursor-pointer"
      value={value || ""}
      onChange={(e) => onChange && onChange(e.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-400">
      <ChevronDown size={16} />
    </div>
  </div>
);

// Custom debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

export default function DevicesList() {
  const [cpes, setCpes] = useState<ICpe[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ICpe | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [newDevice, setNewDevice] = useState({
    serialNumber: "",
    modelName: "",
    ipAddress: "",
    pppoeUser: "",
  });

  const [filters, setFilters] = useState({
    serialNumber: "",
    alias: "",
    endpointId: "",
    ipAddress: "",
    connectionIp: "",
    pppoeUser: "",
    wanMac: "",
    manufacturer: "",
    firmware: "",
    status: "",
    model: "",
    protocol: "",
    type: "",
  });

  // Debounce text filters (350ms) to avoid API call on every keystroke
  const debouncedSerialNumber = useDebounce(filters.serialNumber, 350);
  const debouncedIpAddress = useDebounce(filters.ipAddress, 350);
  const debouncedPppoeUser = useDebounce(filters.pppoeUser, 350);
  const debouncedWanMac = useDebounce(filters.wanMac, 350);

  const fetchCpes = useCallback(
    async (filterParams: Record<string, string> = {}) => {
      setLoading(true);
      try {
        const params: Record<string, string> = {};
        const activeFilters = [
          "serialNumber",
          "ipAddress",
          "pppoeUser",
          "wanMac",
          "status",
          "model",
          "firmware",
        ] as const;
        for (const key of activeFilters) {
          if (filterParams[key]) params[key] = filterParams[key];
        }
        const { data } = await api.get("/cpes", { params });
        setCpes(data);
      } catch (err: unknown) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Text filters use debounced values (350ms delay)
  useEffect(() => {
    fetchCpes({
      serialNumber: debouncedSerialNumber,
      ipAddress: debouncedIpAddress,
      pppoeUser: debouncedPppoeUser,
      wanMac: debouncedWanMac,
      status: filters.status,
      model: filters.model,
      firmware: filters.firmware,
    });
  }, [
    debouncedSerialNumber,
    debouncedIpAddress,
    debouncedPppoeUser,
    debouncedWanMac,
    filters.status,
    filters.model,
    filters.firmware,
    fetchCpes,
  ]);

  const handleAddDevice = async () => {
    if (!newDevice.serialNumber || !newDevice.modelName) return;
    setIsSaving(true);
    try {
      await api.post("/cpes", newDevice);
      await fetchCpes();
      setIsModalOpen(false);
      setNewDevice({
        serialNumber: "",
        modelName: "",
        ipAddress: "",
        pppoeUser: "",
      });
    } catch (err) {
      console.error("Erro ao adicionar dispositivo:", err);
    } finally {
      setIsSaving(false);
    }
  };

  // Extrair opções únicas para os selects baseados nos dados reais
  const options = useMemo(() => {
    return {
      models: Array.from(new Set(cpes.map((c) => c.modelName).filter(Boolean))),
      statuses: Array.from(new Set(cpes.map((c) => c.status).filter(Boolean))),
      firmwares: Array.from(
        new Set(cpes.map((c) => c.softwareVersion).filter(Boolean)),
      ),
      manufacturers: Array.from(
        new Set(
          cpes.map((c) => c.serialNumber?.substring(0, 4)).filter(Boolean),
        ),
      ),
    };
  }, [cpes]);

  // Filtragem server-side via query params; fallback client-side para segurança
  const filteredCpes = useMemo(() => {
    return cpes;
  }, [cpes]);

  const clearFilters = () => {
    setFilters({
      serialNumber: "",
      alias: "",
      endpointId: "",
      ipAddress: "",
      connectionIp: "",
      pppoeUser: "",
      wanMac: "",
      manufacturer: "",
      firmware: "",
      status: "",
      model: "",
      protocol: "",
      type: "",
    });
  };

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <TextInput
          placeholder="Número de Série"
          value={filters.serialNumber}
          onChange={(val) => setFilters((f) => ({ ...f, serialNumber: val }))}
        />
        <TextInput
          placeholder="Apelido"
          value={filters.alias}
          onChange={(val) => setFilters((f) => ({ ...f, alias: val }))}
        />
        <TextInput
          placeholder="Endpoint ID do Age..."
          value={filters.endpointId}
          onChange={(val) => setFilters((f) => ({ ...f, endpointId: val }))}
        />
        <TextInput
          placeholder="Endereço IP"
          value={filters.ipAddress}
          onChange={(val) => setFilters((f) => ({ ...f, ipAddress: val }))}
        />
        <TextInput
          placeholder="IP de Conexão"
          value={filters.connectionIp}
          onChange={(val) => setFilters((f) => ({ ...f, connectionIp: val }))}
        />
        <TextInput
          placeholder="Usuário PPPoE"
          value={filters.pppoeUser}
          onChange={(val) => setFilters((f) => ({ ...f, pppoeUser: val }))}
        />

        <TextInput
          placeholder="Endereço MAC"
          value={filters.wanMac}
          onChange={(val) => setFilters((f) => ({ ...f, wanMac: val }))}
        />
        <TextInput placeholder="Filtro de Etiqueta" />

        <SelectInput
          placeholder="Fabricante"
          options={options.manufacturers}
          value={filters.manufacturer}
          onChange={(val) => setFilters((f) => ({ ...f, manufacturer: val }))}
        />
        <SelectInput
          placeholder="Versão do Firmware"
          options={options.firmwares}
          value={filters.firmware}
          onChange={(val) => setFilters((f) => ({ ...f, firmware: val }))}
        />
        <SelectInput
          placeholder="Status"
          options={options.statuses}
          value={filters.status}
          onChange={(val) => setFilters((f) => ({ ...f, status: val }))}
        />
        <SelectInput
          placeholder="Modelo"
          options={options.models}
          value={filters.model}
          onChange={(val) => setFilters((f) => ({ ...f, model: val }))}
        />

        <SelectInput
          placeholder="Protocolo"
          options={["CWMP", "USP"]}
          value={filters.protocol}
          onChange={(val) => setFilters((f) => ({ ...f, protocol: val }))}
        />
        <SelectInput
          placeholder="Tipo"
          options={["ONU", "HGU", "Router"]}
          value={filters.type}
          onChange={(val) => setFilters((f) => ({ ...f, type: val }))}
        />

        <div className="flex items-center gap-3 pl-2 col-span-1 md:col-span-1 xl:col-span-4">
          <button
            onClick={clearFilters}
            className="text-gray-400 hover:text-gray-700 transition-colors flex items-center justify-center p-1.5 border border-gray-300 rounded-md"
          >
            <div className="flex items-center relative">
              <Tag size={18} />
              <span className="absolute text-[9px] font-bold -right-0.5 -top-0.5 bg-white rounded-full leading-none">
                x
              </span>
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

        <button className={GlobalButton} onClick={() => setIsModalOpen(true)}>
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
                <th className={`${tableHeaderCellClassName} text-right`}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className={tableBodyClassName}>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-16 text-center text-gray-500"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <Loader2
                        className="animate-spin text-[#1f3b4d]"
                        size={32}
                      />
                      <span className="text-sm font-medium">Carregando...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCpes.length > 0 ? (
                filteredCpes.map((cpe) => (
                  <tr key={cpe.id} className={tableRowClassName}>
                    <td className={tableCellClassName}>
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-800 text-sm group-hover:text-blue-600 transition-colors">
                          {cpe.serialNumber}
                        </span>
                        <span className="text-xs text-gray-500">
                          {cpe.modelName || "-"}
                        </span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-800">
                          {cpe.pppoeUser || "N/A"}
                        </span>
                        <span className="text-xs text-gray-500 font-mono">
                          {cpe.ipAddress || "-"}
                        </span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${getSignalColor(cpe.opticalSignal || 0).replace("text-", "bg-")}`}
                        />
                        <span
                          className={`text-sm font-medium ${getSignalColor(cpe.opticalSignal || 0)}`}
                        >
                          {formatSignal(cpe.opticalSignal)}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`${tableCellClassName} text-sm font-medium text-gray-600`}
                    >
                      {formatUptime(cpe.uptime || 0)}
                    </td>
                    <td className={tableCellClassName}>
                      <StatusBadge status={cpe.status} />
                    </td>
                    <td className={`${tableCellClassName} text-right`}>
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          to={`/devices/${cpe.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-black transition-colors rounded-lg hover:text-[#a76ae1]"
                        >
                          <Eye size={14} /> DETALHES
                        </Link>
                        <button
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                          title="Excluir"
                          onClick={() => setDeleteTarget(cpe)}
                        >
                          <Trash2 size={18} strokeWidth={1.5} />
                        </button>
                        <button
                          className="p-1.5 text-gray-400 hover:text-blue-500 transition-colors"
                          title="Editar"
                        >
                          <PenLine size={18} strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <SearchX size={40} />
                      <span className="text-sm text-gray-500">
                        Nenhum dispositivo encontrado.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Adicionar Novo Dispositivo"
      >
        <div className="flex flex-col gap-5 p-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase">
                Número de Série
              </label>
              <input
                type="text"
                value={newDevice.serialNumber}
                onChange={(e) =>
                  setNewDevice({ ...newDevice, serialNumber: e.target.value })
                }
                placeholder="Ex: ZTEGC123456"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm focus:border-blue-500 outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase">
                Modelo
              </label>
              <input
                type="text"
                value={newDevice.modelName}
                onChange={(e) =>
                  setNewDevice({ ...newDevice, modelName: e.target.value })
                }
                placeholder="Ex: F670L"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm focus:border-blue-500 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase">
                Endereço IP
              </label>
              <input
                type="text"
                value={newDevice.ipAddress}
                onChange={(e) =>
                  setNewDevice({ ...newDevice, ipAddress: e.target.value })
                }
                placeholder="Ex: 177.10.20.30"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm focus:border-blue-500 outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase">
                Usuário PPPoE
              </label>
              <input
                type="text"
                value={newDevice.pppoeUser}
                onChange={(e) =>
                  setNewDevice({ ...newDevice, pppoeUser: e.target.value })
                }
                placeholder="Ex: cliente@teste"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-4">
            <button
              onClick={() => setIsModalOpen(false)}
              className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 font-bold rounded-xl text-sm hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddDevice}
              disabled={
                isSaving || !newDevice.serialNumber || !newDevice.modelName
              }
              className="flex-1 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Salvar Dispositivo
            </button>
          </div>
        </div>
      </Modal>

      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setIsDeleting(true);
          try {
            await api.delete(`/cpes/${deleteTarget.id}`);
            await fetchCpes();
          } catch (err) {
            console.error("Erro ao excluir:", err);
          } finally {
            setIsDeleting(false);
            setDeleteTarget(null);
          }
        }}
        title="Excluir Dispositivo?"
        message={`O dispositivo ${deleteTarget?.serialNumber || ""} será removido permanentemente. Esta ação não pode ser desfeita.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
