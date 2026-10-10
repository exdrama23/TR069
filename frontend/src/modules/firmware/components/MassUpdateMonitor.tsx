import React from "react";
import {
  X,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Loader2,
  ChevronRight,
  Monitor,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface JobStatus {
  id: string;
  deviceId: string;
  serialNumber: string;
  status: "PENDING" | "WAITING_WINDOW" | "DOWNLOADING" | "COMPLETED" | "FAILED";
  progress: number;
  error?: string;
  timestamp: string;
}

interface MassUpdateMonitorProps {
  isOpen: boolean;
  onClose: () => void;
}

const MassUpdateMonitor: React.FC<MassUpdateMonitorProps> = ({
  isOpen,
  onClose,
}) => {
  const { data: jobs, isLoading } = useQuery<JobStatus[]>({
    queryKey: ["active-firmware-jobs"],
    queryFn: async () => {
      // Simulação de dados para visualização do UX solicitado
      return [
        {
          id: "1",
          deviceId: "dev1",
          serialNumber: "ZTEGC123456",
          status: "DOWNLOADING",
          progress: 45,
          timestamp: new Date().toISOString(),
        },
        {
          id: "2",
          deviceId: "dev2",
          serialNumber: "ZTEGC998877",
          status: "WAITING_WINDOW",
          progress: 0,
          timestamp: new Date().toISOString(),
        },
        {
          id: "3",
          deviceId: "dev3",
          serialNumber: "ZTEGC445566",
          status: "COMPLETED",
          progress: 100,
          timestamp: new Date().toISOString(),
        },
        {
          id: "4",
          deviceId: "dev4",
          serialNumber: "ZTEGC776655",
          status: "FAILED",
          progress: 12,
          error: "CPE Offline",
          timestamp: new Date().toISOString(),
        },
      ] as JobStatus[];
    },
    refetchInterval: 3000,
    enabled: isOpen,
  });

  if (!isOpen) return null;

  const getStatusIcon = (status: JobStatus["status"]) => {
    switch (status) {
      case "COMPLETED":
        return <CheckCircle2 className="text-green-500" size={18} />;
      case "FAILED":
        return <XCircle className="text-red-500" size={18} />;
      case "DOWNLOADING":
        return <Loader2 className="animate-spin text-blue-500" size={18} />;
      case "WAITING_WINDOW":
        return <Clock className="text-amber-500" size={18} />;
      default:
        return <Activity className="text-slate-400" size={18} />;
    }
  };

  const getStatusLabel = (status: JobStatus["status"]) => {
    switch (status) {
      case "COMPLETED":
        return "Sucesso";
      case "FAILED":
        return "Falha";
      case "DOWNLOADING":
        return "Em Download";
      case "WAITING_WINDOW":
        return "Aguardando Janela (02h-05h)";
      default:
        return "Enfileirado";
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-end">
      <div className="bg-white h-full w-full max-w-lg shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
              <Monitor size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">
                Monitor de Atualização
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Processos Ativos em Tempo Real
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 rounded-full transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-3">
              <Loader2 className="animate-spin" size={32} />
              <span className="text-sm font-medium">
                Sincronizando com a fila...
              </span>
            </div>
          ) : jobs?.length === 0 ? (
            <div className="text-center py-20">
              <Activity className="mx-auto text-slate-200 mb-4" size={48} />
              <p className="text-slate-500 font-bold">Nenhum processo ativo</p>
              <p className="text-xs text-slate-400 mt-1">
                As atualizações disparadas aparecerão aqui.
              </p>
            </div>
          ) : (
            jobs?.map((job) => (
              <div
                key={job.id}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-4 hover:border-orange-200 transition-colors group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700 text-sm">
                      {job.serialNumber}
                    </span>
                    <ChevronRight size={12} className="text-slate-300" />
                    <div className="flex items-center gap-1.5">
                      {getStatusIcon(job.status)}
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          job.status === "COMPLETED"
                            ? "text-green-600"
                            : job.status === "FAILED"
                              ? "text-red-600"
                              : job.status === "DOWNLOADING"
                                ? "text-blue-600"
                                : "text-amber-600"
                        }`}
                      >
                        {getStatusLabel(job.status)}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {new Date(job.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                {job.status === "DOWNLOADING" && (
                  <div className="space-y-2">
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-blue-500 h-full transition-all duration-500"
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                    <div className="flex justify-end">
                      <span className="text-[10px] font-mono font-bold text-blue-600">
                        {job.progress}%
                      </span>
                    </div>
                  </div>
                )}

                {job.status === "FAILED" && (
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-red-500 bg-red-50 p-2 rounded-lg border border-red-100">
                    <AlertCircle size={12} />
                    ERRO: {job.error}
                  </div>
                )}

                {job.status === "WAITING_WINDOW" && (
                  <div className="mt-2 text-[10px] text-slate-500 bg-amber-50 p-2 rounded-lg border border-amber-100 leading-tight">
                    O firmware foi aceito. O download iniciará automaticamente
                    na próxima janela de manutenção.
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
            <span>Total de Processos: {jobs?.length || 0}</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500" />{" "}
                {jobs?.filter((j) => j.status === "COMPLETED").length} OK
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500" />{" "}
                {jobs?.filter((j) => j.status === "FAILED").length} Falhas
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MassUpdateMonitor;
