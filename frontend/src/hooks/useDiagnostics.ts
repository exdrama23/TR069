import { useState, useCallback } from 'react';
import api from '../services/api';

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
  RouteHops: Record<string, any>;
}

export function useDiagnostics(deviceId: string) {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, any>>({});
  const [error, setError] = useState<string | null>(null);

  const pollResults = useCallback(async (type: 'ping' | 'traceroute') => {
    const interval = setInterval(async () => {
      try {
        const response = await api.get(`/cpes/${deviceId}/diagnostics/${type}`);
        const data = response.data;
        
        setResults(prev => ({ ...prev, [type]: data }));

        if (data.DiagnosticsState === 'Complete' || data.DiagnosticsState === 'Error') {
          clearInterval(interval);
          setLoading(prev => ({ ...prev, [type]: false }));
        }
      } catch (err) {
        clearInterval(interval);
        setLoading(prev => ({ ...prev, [type]: false }));
        setError('Erro ao consultar resultados');
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [deviceId]);

  const runPing = async (params: { host: string; count: number; timeout: number; dataBlockSize: number }) => {
    setLoading(prev => ({ ...prev, ping: true }));
    setError(null);
    try {
      await api.post(`/cpes/${deviceId}/diagnostics/ping`, params);
      pollResults('ping');
    } catch (err: any) {
      setLoading(prev => ({ ...prev, ping: false }));
      setError(err.response?.data?.error || 'Erro ao iniciar ping');
    }
  };

  const runTraceroute = async (params: { host: string; maxHops: number; timeout: number }) => {
    setLoading(prev => ({ ...prev, traceroute: true }));
    setError(null);
    try {
      await api.post(`/cpes/${deviceId}/diagnostics/traceroute`, params);
      pollResults('traceroute');
    } catch (err: any) {
      setLoading(prev => ({ ...prev, traceroute: false }));
      setError(err.response?.data?.error || 'Erro ao iniciar traceroute');
    }
  };

  const clearResults = (type: 'ping' | 'traceroute') => {
    setResults(prev => {
      const newResults = { ...prev };
      delete newResults[type];
      return newResults;
    });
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
