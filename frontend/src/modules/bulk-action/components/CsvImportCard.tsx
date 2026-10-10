import { useRef } from 'react';
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, XCircle, AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { useCsvImport } from '../hooks/useCsvImport';

const SAMPLE_CSV = `serialNumber,modelName,ipAddress,pppoeUser,city,address,state
GPON0001,F670L,192.168.1.10,cliente1@provedor,Recife,Rua A 123,PE
GPON0002,F670L,,cliente2@provedor,Olinda,,,`;

function downloadTemplate() {
  const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modelo-importacao.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function SummaryBox({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-xl p-4 border border-gray-100 bg-gray-50/50">
      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{label}</p>
      <p className={`text-lg font-bold ${accent ? 'text-[#c76236]' : 'text-gray-800'}`}>{value}</p>
    </div>
  );
}

export default function CsvImportCard() {
  const { preview, isUploading, isConfirming, jobStatus, previewFile, confirmImport, reset } = useCsvImport();
  const inputRef = useRef<HTMLInputElement>(null);

  const running = !!jobStatus && !['completed', 'failed'].includes(jobStatus.state);

  return (
    <div className="bg-white p-4 md:p-6 rounded-2xl border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-gray-800">
          <FileSpreadsheet size={20} className="text-[#c76236]" />
          <h3 className="font-bold text-base">Importar Dispositivos via CSV</h3>
        </div>
        <button onClick={downloadTemplate} className="flex items-center gap-1 text-xs font-bold text-[#c76236] hover:underline">
          <Download size={14} /> Modelo CSV
        </button>
      </div>

      {!preview && !jobStatus && (
        <div
          onClick={() => inputRef.current?.click()}
          className="border border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-[#c76236]/40 hover:bg-[#c76236]/5 transition-colors text-center"
        >
          {isUploading ? (
            <Loader2 size={32} className="text-[#c76236] animate-spin" />
          ) : (
            <Upload size={32} className="text-gray-300" />
          )}
          <p className="text-sm font-bold text-gray-700">
            {isUploading ? 'Lendo e validando...' : 'Clique para selecionar o CSV'}
          </p>
          <p className="text-[11px] text-gray-400">Colunas: serialNumber, modelName, ipAddress, pppoeUser, city, address, state · máx 5MB</p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) previewFile(file);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {preview && !jobStatus && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <SummaryBox label="Linhas" value={preview.total} />
            <SummaryBox label="Válidas" value={preview.valid} accent />
            <SummaryBox label="Inválidas" value={preview.invalid} />
            <SummaryBox label="Já existem" value={preview.alreadyExists} />
            <SummaryBox label="Dup. arquivo" value={preview.skippedDuplicatesInFile} />
          </div>

          {preview.sample.length > 0 && (
            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Serial', 'Modelo', 'IP', 'PPPoE', 'Cidade'].map((h) => (
                      <th key={h} className="py-2 px-3 text-[10px] uppercase font-bold text-gray-400 tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.sample.map((row) => (
                    <tr key={row.serialNumber} className="border-b border-gray-50 last:border-0">
                      <td className="py-2 px-3 text-xs font-mono font-bold text-gray-800">{row.serialNumber}</td>
                      <td className="py-2 px-3 text-xs text-gray-600">{row.modelName}</td>
                      <td className="py-2 px-3 text-xs text-gray-600 font-mono">{row.ipAddress || '—'}</td>
                      <td className="py-2 px-3 text-xs text-gray-600">{row.pppoeUser || '—'}</td>
                      <td className="py-2 px-3 text-xs text-gray-600">{row.city || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {preview.errors.length > 0 && (
            <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
              {preview.errors.slice(0, 10).map((err, i) => (
                <div key={i} className="flex items-start gap-2 p-2 bg-amber-50 rounded-lg border border-amber-100">
                  <AlertTriangle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-amber-800">Linha {err.line}{err.serialNumber ? ` (${err.serialNumber})` : ''}: {err.message}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={reset}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={confirmImport}
              disabled={isConfirming || preview.valid === 0}
              className="flex items-center gap-2 bg-[#c76236] hover:bg-[#c76236]/90 disabled:bg-[#c76236]/30 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-colors"
            >
              {isConfirming ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              {isConfirming ? 'Enfileirando...' : `Confirmar (${preview.valid})`}
            </button>
          </div>
        </div>
      )}

      {jobStatus && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            {jobStatus.state === 'failed' ? (
              <XCircle size={24} className="text-rose-500 shrink-0" />
            ) : jobStatus.state === 'completed' ? (
              <CheckCircle2 size={24} className="text-emerald-500 shrink-0" />
            ) : (
              <Loader2 size={24} className="text-[#c76236] animate-spin shrink-0" />
            )}
            <div className="flex-1">
              <div className="flex justify-between text-xs font-bold text-gray-600 mb-1">
                <span className="uppercase tracking-wider">{jobStatus.state}</span>
                <span>{jobStatus.progress}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${jobStatus.state === 'failed' ? 'bg-rose-500' : 'bg-[#c76236]'}`}
                  style={{ width: `${jobStatus.progress}%` }}
                />
              </div>
            </div>
          </div>
          {jobStatus.state === 'completed' && jobStatus.result && (
            <p className="text-xs text-gray-600">
              <strong className="text-emerald-600">{jobStatus.result.inserted} criados</strong>
              {' · '}{jobStatus.result.skipped} duplicados ignorados, de {jobStatus.result.total} linhas.
            </p>
          )}
          {jobStatus.state === 'failed' && (
            <p className="text-xs text-rose-600">{jobStatus.failedReason || 'Erro no worker.'}</p>
          )}
          {!running && (
            <button
              onClick={reset}
              className="self-start flex items-center gap-1 text-xs font-bold text-[#c76236] hover:underline"
            >
              <RotateCcw size={12} /> Nova importação
            </button>
          )}
        </div>
      )}
    </div>
  );
}
