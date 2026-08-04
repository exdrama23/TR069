import { useState, useCallback, useRef, useEffect } from 'react';
import { api } from '../../../shared';

const POLL_MAX_RETRIES = 20;

const DIAGNOSTIC_NAMES: Record<string, string> = {
  ping: 'ping',
  traceroute: 'traceroute',
};

export interface PingResult {
  DiagnosticsState: string;
  SuccessCount: number;
  FailureCount: number;
  AverageResponseTime: number;
  MinimumResponseTime: number;
  MaximumResponseTime: number;
}

export interface TracerouteResult {
  DiagnosticsState: string;
  ResponseTime: number;
  RouteHopsNumberOfEntries: number;
  RouteHops: Record<string, unknown>;
}

export function useDiagnostics(deviceId: string) {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, PingResult | TracerouteResult>>({});
  const [error, setError] = useState<string | null>(null);
  
  const intervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  const retriesRef = useRef<Record<string, number>>({});

  useEffect(() => {
    return () => {
      Object.values(intervalsRef.current).forEach(clearInterval);
    };
  }, []);

  const pollResults = useCallback((type: 'ping' | 'traceroute') => {
    if (intervalsRef.current[type]) clearInterval(intervalsRef.current[type]);
    retriesRef.current[type] = 0;

    intervalsRef.current[type] = setInterval(async () => {
      retriesRef.current[type] = (retriesRef.current[type] || 0) + 1;

      if (retriesRef.current[type] > POLL_MAX_RETRIES) {
        clearInterval(intervalsRef.current[type]);
        setLoading(prev => ({ ...prev, [type]: false }));
        setError(`Diagnóstico ${DIAGNOSTIC_NAMES[type]} excedeu o tempo limite (60s)`);
        return;
      }

      try {
        const response = await api.get(`/cpes/${deviceId}/diagnostics/${type}`);
        const data = response.data;
        
        setResults(prev => ({ ...prev, [type]: data as PingResult | TracerouteResult }));

        if ((data as PingResult | TracerouteResult).DiagnosticsState === 'Complete' || (data as PingResult | TracerouteResult)?.DiagnosticsState?.startsWith('Error')) {
          clearInterval(intervalsRef.current[type]);
          setLoading(prev => ({ ...prev, [type]: false }));
        }
      } catch {
        clearInterval(intervalsRef.current[type]);
        setLoading(prev => ({ ...prev, [type]: false }));
        setError('Erro ao consultar resultados');
      }
    }, 3000);
  }, [deviceId]);

  const runPing = async (params: { host: string; count: number; timeout: number; dataBlockSize: number }) => {
    setLoading(prev => ({ ...prev, ping: true }));
    setError(null);
    try {
      await api.post(`/cpes/${deviceId}/diagnostics/ping`, params);
      pollResults('ping');
    } catch (err: unknown) {
      setLoading(prev => ({ ...prev, ping: false }));
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao iniciar ping');
    }
  };

  const runTraceroute = async (params: { host: string; maxHops: number; timeout: number }) => {
    setLoading(prev => ({ ...prev, traceroute: true }));
    setError(null);
    try {
      await api.post(`/cpes/${deviceId}/diagnostics/traceroute`, params);
      pollResults('traceroute');
    } catch (err: unknown) {
      setLoading(prev => ({ ...prev, traceroute: false }));
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao iniciar traceroute');
    }
  };

  const clearResults = (type: 'ping' | 'traceroute') => {
    if (intervalsRef.current[type]) {
      clearInterval(intervalsRef.current[type]);
      delete intervalsRef.current[type];
    }
    delete retriesRef.current[type];
    setResults(prev => {
      const newResults = { ...prev };
      delete newResults[type];
      return newResults;
    });
    setLoading(prev => ({ ...prev, [type]: false }));
  };

  return {
    loading,
    results,
    error,
    runPing,
    runTraceroute,
    clearResults
  };
}

