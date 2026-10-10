import React, { useState, useMemo } from "react";
import {
  Cpu,
  Search,
  Plus,
  ShieldCheck,
  AlertTriangle,
  Zap,
  Clock,
  Loader2,
  Activity,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, getErrorMessage } from "../../shared";
import { Firmware } from "../firmware/types";
import { ICpe } from "../cpe/types";
import UploadFirmwareModal from "./components/UploadFirmwareModal";
import MassUpdateMonitor from "./components/MassUpdateMonitor";
import { useToast } from "../../hooks/useToast";

const FirmwarePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isMonitorOpen, setIsMonitorOpen] = useState(false);
  const [selectedFirmware, setSelectedFirmware] = useState<Firmware | null>(
    null,
  );
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  const [firmwareSearch, setFirmwareSearch] = useState("");
  const [deviceSearch, setDeviceSearch] = useState("");

  const { data: firmwares, isLoading: isLoadingFirmwares } = useQuery<
    Firmware[]
  >({
    queryKey: ["firmwares"],
    queryFn: async () => {
      const response = await api.get("/firmwares");
      return response.data;
    },
  });

  const { data: devices, isLoading: isLoadingDevices } = useQuery<ICpe[]>({
    queryKey: [
      "cpes",
      selectedFirmware?.productClass,
      selectedFirmware?.hardwareVersion,
    ],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (selectedFirmware) {
        params.productClass = selectedFirmware.productClass;
        params.hardwareVersion = selectedFirmware.hardwareVersion;
      }
      const response = await api.get("/cpes", { params });
      return response.data;
    },
    // Mantém os dados anteriores enquanto carrega os novos para evitar flickers
    placeholderData: (prev) => prev,
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async (data: { firmwareId: string; deviceIds: string[] }) => {
      return api.post("/firmwares/bulk-update", data);
    },
    onSuccess: (response) => {
      addToast(
        "success",
        "Sucesso",
        `${response.data.count} atualizações enfileiradas.`,
      );
      setSelectedDevices([]);
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
    onError: (error: Error) => {
      const msg = getErrorMessage(error, "Erro ao disparar atualização.");
      if (msg) addToast("error", "Falha Crítica", msg);
    },
  });

  const filteredFirmwares = useMemo(() => {
    return (
      firmwares?.filter(
        (fw) =>
          fw.vendor.toLowerCase().includes(firmwareSearch.toLowerCase()) ||
          fw.productClass
            .toLowerCase()
            .includes(firmwareSearch.toLowerCase()) ||
          fw.softwareVersion.includes(firmwareSearch),
      ) || []
    );
  }, [firmwares, firmwareSearch]);

  const toggleDeviceSelection = (deviceId: string) => {
    setSelectedDevices((prev) =>
      prev.includes(deviceId)
        ? prev.filter((id) => id !== deviceId)
        : [...prev, deviceId],
    );
  };

  const handleLaunchUpdate = () => {
    if (!selectedFirmware || selectedDevices.length === 0) return;

    if (
      window.confirm(
        `Deseja realmente atualizar ${selectedDevices.length} dispositivos para a versão ${selectedFirmware.softwareVersion}?`,
      )
    ) {
      bulkUpdateMutation.mutate({
        firmwareId: selectedFirmware._id,
        deviceIds: selectedDevices,
      });
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Cpu className="text-orange-600" /> Gestão de Firmwares
          </h1>
          <p className="text-slate-500">
            Repositório central e controle de atualizações em massa (Anti-Brick)
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-orange-700 transition-colors shadow-sm font-bold text-xs uppercase"
        >
          <Plus size={16} /> Novo Firmware
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* COLUNA 1: Repositório de Firmwares */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full max-h-[700px]">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <ShieldCheck size={16} className="text-orange-600" />{" "}
                Repositório (.bin)
              </h2>
              <div className="mt-3 relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={14}
                />
                <input
                  type="text"
                  placeholder="Filtrar firmware..."
                  value={firmwareSearch}
                  onChange={(e) => setFirmwareSearch(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {isLoadingFirmwares ? (
                <div className="p-10 text-center text-slate-400 text-xs">
                  Carregando repositório...
                </div>
              ) : filteredFirmwares.length === 0 ? (
                <div className="p-10 text-center text-slate-400 text-xs">
                  Nenhum firmware encontrado.
                </div>
              ) : (
                filteredFirmwares.map((fw) => (
                  <div
                    key={fw._id}
                    onClick={() => {
                      setSelectedFirmware(fw);
                      setSelectedDevices([]); // Reset selection when changing firmware
                    }}
                    className={`p-4 cursor-pointer transition-all border-l-4 ${
                      selectedFirmware?._id === fw._id
                        ? "bg-orange-50 border-orange-600"
                        : "hover:bg-slate-50 border-transparent"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-slate-800 text-sm">
                        {fw.vendor} {fw.productClass}
                      </span>
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200 uppercase">
                        v{fw.softwareVersion}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
                        <Zap size={10} /> Hardware: {fw.hardwareVersion}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <Clock size={10} />{" "}
                        {new Date(fw.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* COLUNA 2: Seletor de Dispositivos (Gatekeeper) */}
        <div className="lg:col-span-2 space-y-4">
          {!selectedFirmware ? (
            <div className="h-full flex flex-col items-center justify-center bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-200 p-20 text-center">
              <div className="p-6 bg-white rounded-full shadow-sm mb-4">
                <Cpu className="text-slate-300" size={48} />
              </div>
              <h3 className="text-lg font-bold text-slate-600">
                Selecione um Firmware
              </h3>
              <p className="text-slate-400 text-sm max-w-xs mx-auto">
                Selecione um binário do repositório à esquerda para listar as
                CPEs compatíveis e seguras para atualização.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full max-h-[700px] animate-in slide-in-from-right-4 duration-300">
              <div className="p-6 border-b border-slate-100 bg-white sticky top-0 z-10">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <div className="bg-orange-100 text-orange-700 p-2 rounded-xl">
                        <Cpu size={20} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-800">
                          Atualização: {selectedFirmware.vendor}{" "}
                          {selectedFirmware.productClass}
                        </h2>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-xs font-bold text-orange-600">
                            v{selectedFirmware.softwareVersion}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <ShieldCheck size={12} className="text-green-500" />{" "}
                            Somente Hardware {selectedFirmware.hardwareVersion}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={
                      selectedDevices.length === 0 ||
                      bulkUpdateMutation.isPending
                    }
                    onClick={handleLaunchUpdate}
                    className="bg-orange-600 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-orange-700 transition-all shadow-lg shadow-orange-600/20 font-bold text-xs uppercase tracking-widest disabled:opacity-50 disabled:grayscale"
                  >
                    {bulkUpdateMutation.isPending ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <Zap size={16} />
                    )}
                    Disparar Atualização Massiva ({selectedDevices.length})
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex-1 relative">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      size={16}
                    />
                    <input
                      type="text"
                      placeholder="Buscar por serial, IP ou usuário..."
                      value={deviceSearch}
                      onChange={(e) => setDeviceSearch(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setSelectedDevices(devices?.map((d) => d.id) || [])
                      }
                      className="text-[10px] font-bold text-orange-600 hover:underline px-2 uppercase"
                    >
                      Selecionar Todos
                    </button>
                    <button
                      onClick={() => setSelectedDevices([])}
                      className="text-[10px] font-bold text-slate-400 hover:underline px-2 uppercase"
                    >
                      Limpar
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50/50 sticky top-0 z-10">
                    <tr className="border-b border-slate-100">
                      <th className="px-6 py-3 w-10"></th>
                      <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase">
                        Dispositivo
                      </th>
                      <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase">
                        Versão Atual
                      </th>
                      <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase">
                        Status
                      </th>
                      <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase text-right">
                        Risco
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {isLoadingDevices ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-10 text-center text-slate-400 text-sm"
                        >
                          Validando compatibilidade de frota...
                        </td>
                      </tr>
                    ) : devices?.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-20 text-center">
                          <div className="flex flex-col items-center">
                            <AlertTriangle
                              className="text-amber-500 mb-2"
                              size={32}
                            />
                            <p className="font-bold text-slate-700">
                              Nenhum dispositivo compatível online
                            </p>
                            <p className="text-xs text-slate-400">
                              Verifique se existem CPEs{" "}
                              {selectedFirmware.productClass} com Hardware{" "}
                              {selectedFirmware.hardwareVersion} na rede.
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      devices
                        ?.filter(
                          (d) =>
                            d.serialNumber
                              .toLowerCase()
                              .includes(deviceSearch.toLowerCase()) ||
                            d.pppoeUser
                              .toLowerCase()
                              .includes(deviceSearch.toLowerCase()),
                        )
                        .map((device) => (
                          <tr
                            key={device.id}
                            className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                              selectedDevices.includes(device.id)
                                ? "bg-orange-50/30"
                                : ""
                            }`}
                            onClick={() => toggleDeviceSelection(device.id)}
                          >
                            <td className="px-6 py-4">
                              <input
                                type="checkbox"
                                checked={selectedDevices.includes(device.id)}
                                readOnly
                                className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                              />
                            </td>
                            <td className="px-6 py-4">
                              <div>
                                <span className="font-bold text-slate-700 text-sm block">
                                  {device.serialNumber}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono tracking-tighter uppercase">
                                  {device.pppoeUser}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  device.softwareVersion ===
                                  selectedFirmware.softwareVersion
                                    ? "bg-blue-50 text-blue-600 border-blue-100"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                {device.softwareVersion}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full ${device.status === "Online" ? "bg-green-500" : "bg-slate-300"}`}
                                ></span>
                                <span className="text-xs font-semibold text-slate-600">
                                  {device.status}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-md uppercase">
                                Seguro
                              </span>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase">
                  <ShieldCheck size={14} className="text-green-600" />
                  Gatekeeper Ativo: {devices?.length || 0} dispositivos
                  filtrados por compatibilidade técnica.
                </div>
                <span className="text-[10px] font-bold text-slate-400">
                  {selectedDevices.length} selecionados
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <UploadFirmwareModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      <MassUpdateMonitor
        isOpen={isMonitorOpen}
        onClose={() => setIsMonitorOpen(false)}
      />

      {/* Floating Action Button para Monitoramento */}
      <button
        onClick={() => setIsMonitorOpen(true)}
        className="fixed bottom-8 right-8 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl hover:bg-orange-600 transition-all active:scale-95 group z-40"
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <Activity size={24} />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 border-2 border-slate-900 rounded-full animate-pulse"></span>
          </div>
          <span className="font-bold text-xs uppercase tracking-widest pr-2">
            Monitor de Processos
          </span>
        </div>
      </button>
    </div>
  );
};

export default FirmwarePage;
