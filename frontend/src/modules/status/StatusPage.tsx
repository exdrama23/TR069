import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CheckCircle2, AlertTriangle, RefreshCw, ArrowRight } from 'lucide-react';
import { api } from '../../shared';

interface DependencyCheck {
  name: string;
  status: 'Conectado' | 'Desconectado';
  latencyMs: number | null;
}

interface StatusResponse {
  status: 'operational' | 'degraded';
  timestamp: string;
  checks: DependencyCheck[];
}

const REFRESH_MS = 30000;

export default function StatusPage() {
  const [data, setData] = useState<StatusResponse | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    try {
      const { data: result } = await api.get('/status');
      setData(result);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const timer = setInterval(fetchStatus, REFRESH_MS);
    return () => clearInterval(timer);
  }, [fetchStatus]);

  const operational = !error && data?.status === 'operational';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-gray-100 p-6 md:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">TR-069 · NOC</p>
            <h1 className="text-xl font-bold text-gray-900">Status da Plataforma</h1>
          </div>
          <button
            onClick={() => { setLoading(true); fetchStatus(); }}
            className="flex items-center gap-1 text-xs font-bold text-[#c76236] hover:underline"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Atualizar
          </button>
        </div>

        {loading && !data ? (
          <div className="flex flex-col items-center py-12 gap-3">
            <Loader2 size={36} className="text-[#c76236] animate-spin" />
            <p className="text-sm text-gray-500">Verificando serviços...</p>
          </div>
        ) : error || !data ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center">
            <div className="w-14 h-14 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center">
              <AlertTriangle size={28} />
            </div>
            <p className="font-bold text-gray-900">API inalcançável</p>
            <p className="text-xs text-gray-500">Não foi possível contatar o backend. Tente novamente.</p>
          </div>
        ) : (
          <>
            <div className={`flex items-center gap-3 p-4 rounded-xl border mb-6 ${operational ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
              {operational ? (
                <CheckCircle2 size={28} className="text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle size={28} className="text-amber-500 shrink-0" />
              )}
              <div>
                <p className={`font-bold ${operational ? 'text-emerald-900' : 'text-amber-900'}`}>
                  {operational ? 'Todos os sistemas operacionais' : 'Degradação parcial'}
                </p>
                <p className={`text-[11px] ${operational ? 'text-emerald-700' : 'text-amber-700'}`}>
                  Atualizado em {new Date(data.timestamp).toLocaleString()} · auto-refresh 30s
                </p>
              </div>
            </div>

            <div className="divide-y divide-gray-50">
              {data.checks.map((check) => {
                const up = check.status === 'Conectado';
                return (
                  <div key={check.name} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`w-2 h-2 rounded-full ${up ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span className="text-sm font-bold text-gray-800">{check.name}</span>
                    </div>
                    <span className="text-xs text-gray-500 font-mono">
                      {up && check.latencyMs !== null ? `${check.latencyMs}ms` : check.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
          <Link to="/login" className="flex items-center gap-1 text-xs font-bold text-[#c76236] hover:underline">
            Acessar painel <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
