import { useState, useEffect, useRef } from 'react';
import { api, getErrorMessage } from '../../../shared';
import { useToast } from '../../../hooks/useToast';

export interface CsvRowError {
  line: number;
  serialNumber?: string;
  message: string;
}

export interface CsvDeviceRow {
  serialNumber: string;
  modelName: string;
  ipAddress?: string;
  pppoeUser?: string;
  city?: string;
  address?: string;
  state?: string;
}

export interface CsvPreviewResult {
  previewId: string;
  fileName: string;
  total: number;
  valid: number;
  invalid: number;
  skippedDuplicatesInFile: number;
  alreadyExists: number;
  errors: CsvRowError[];
  sample: CsvDeviceRow[];
}

export interface CsvJobStatus {
  state: string;
  progress: number;
  result?: { inserted: number; skipped: number; total: number };
  failedReason?: string;
}

const TERMINAL_STATES = new Set(['completed', 'failed']);

export function useCsvImport() {
  const { addToast } = useToast();
  const [preview, setPreview] = useState<CsvPreviewResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<CsvJobStatus | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => stopPolling, []);

  const previewFile = async (file: File) => {
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post('/csv-import/preview', form);
      setPreview(data);
      setJobId(null);
      setJobStatus(null);
    } catch (error) {
      addToast('error', 'Falha no preview', getErrorMessage(error, 'Não foi possível ler o CSV.'));
      setPreview(null);
    } finally {
      setIsUploading(false);
    }
  };

  const confirmImport = async () => {
    if (!preview) return;
    setIsConfirming(true);
    try {
      const { data } = await api.post('/csv-import/confirm', { previewId: preview.previewId });
      setJobId(data.jobId);
      setJobStatus({ state: 'waiting', progress: 0 });
      addToast('success', 'Importação enfileirada', `${data.queued} dispositivos na fila.`);
      pollRef.current = setInterval(async () => {
        try {
          const { data: status } = await api.get(`/csv-import/status/${data.jobId}`);
          setJobStatus(status);
          if (TERMINAL_STATES.has(status.state)) {
            stopPolling();
            if (status.state === 'completed') {
              const r = status.result;
              addToast('success', 'Importação concluída', `${r?.inserted ?? 0} criados, ${r?.skipped ?? 0} duplicados ignorados.`);
            } else {
              addToast('error', 'Importação falhou', status.failedReason || 'Erro no worker.');
            }
          }
        } catch {
          stopPolling();
        }
      }, 2000);
    } catch (error) {
      addToast('error', 'Falha ao confirmar', getErrorMessage(error, 'Preview expirado — envie novamente.'));
    } finally {
      setIsConfirming(false);
    }
  };

  const reset = () => {
    stopPolling();
    setPreview(null);
    setJobId(null);
    setJobStatus(null);
  };

  return { preview, isUploading, isConfirming, jobId, jobStatus, previewFile, confirmImport, reset };
}
