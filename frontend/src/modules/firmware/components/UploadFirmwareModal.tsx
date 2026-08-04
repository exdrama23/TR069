import React, { useState } from 'react';
import { X, Upload, CheckCircle, Loader2 } from 'lucide-react';
import SparkMD5 from 'spark-md5';
import { api } from '../../../shared';
import { useToast } from '../../../hooks/useToast';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const UploadFirmwareModal: React.FC<UploadModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [md5, setMd5] = useState('');
  const [isCalculatingMd5, setIsCalculatingMd5] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const [formData, setFormData] = useState({
    vendor: '',
    productClass: '',
    hardwareVersion: '',
    softwareVersion: '',
  });

  const calculateMd5 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const blobSlice = File.prototype.slice;
      const chunkSize = 2097152; // 2MB
      const chunks = Math.ceil(file.size / chunkSize);
      let currentChunk = 0;
      const spark = new SparkMD5.ArrayBuffer();
      const fileReader = new FileReader();

      fileReader.onload = (e) => {
        spark.append(e.target?.result as ArrayBuffer);
        currentChunk++;
        if (currentChunk < chunks) {
          loadNext();
        } else {
          resolve(spark.end());
        }
      };

      fileReader.onerror = () => reject('MD5 calculation failed');

      const loadNext = () => {
        const start = currentChunk * chunkSize;
        const end = ((start + chunkSize) >= file.size) ? file.size : start + chunkSize;
        fileReader.readAsArrayBuffer(blobSlice.call(file, start, end));
      };

      loadNext();
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setIsCalculatingMd5(true);
      try {
        const hash = await calculateMd5(selectedFile);
        setMd5(hash);
      } catch {
        addToast('error', 'Erro', 'Falha ao calcular checksum MD5');
      } finally {
        setIsCalculatingMd5(false);
      }
    }
  };

  const uploadMutation = useMutation({
    mutationFn: async (data: FormData) => {
      return api.post('/firmwares/upload', data, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setUploadProgress(percentCompleted);
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['firmwares'] });
      addToast('success', 'Sucesso', 'Firmware enviado com sucesso');
      onClose();
      resetForm();
    },
    onError: (error: Error) => {
      const msg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Falha no upload';
      addToast('error', 'Erro', Array.isArray(msg) ? msg[0].message : msg);
      setUploadProgress(0);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !md5) return;

    const data = new FormData();
    data.append('file', file);
    data.append('vendor', formData.vendor);
    data.append('productClass', formData.productClass);
    data.append('hardwareVersion', formData.hardwareVersion);
    data.append('softwareVersion', formData.softwareVersion);
    data.append('md5Checksum', md5);

    uploadMutation.mutate(data);
  };

  const resetForm = () => {
    setFile(null);
    setMd5('');
    setUploadProgress(0);
    setFormData({
      vendor: '',
      productClass: '',
      hardwareVersion: '',
      softwareVersion: '',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Upload className="text-orange-600" size={20} />
            <h3 className="font-bold text-slate-800 text-lg">Upload de Novo Firmware</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Fabricante (Vendor)</label>
              <input 
                type="text" 
                required
                value={formData.vendor}
                onChange={(e) => setFormData({...formData, vendor: e.target.value})}
                placeholder="Ex: ZTE, Huawei"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Modelo (ProductClass)</label>
              <input 
                type="text" 
                required
                value={formData.productClass}
                onChange={(e) => setFormData({...formData, productClass: e.target.value})}
                placeholder="Ex: F670L, HG8245H"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Versão Hardware</label>
              <input 
                type="text" 
                required
                value={formData.hardwareVersion}
                onChange={(e) => setFormData({...formData, hardwareVersion: e.target.value})}
                placeholder="Ex: V1.0, V2.1"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Versão Software</label>
              <input 
                type="text" 
                required
                value={formData.softwareVersion}
                onChange={(e) => setFormData({...formData, softwareVersion: e.target.value})}
                placeholder="Ex: 1.2.4"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Arquivo Binário (.bin, .pkg)</label>
            <div className={`relative border-2 border-dashed rounded-2xl p-8 transition-all flex flex-col items-center justify-center gap-3 ${
              file ? 'border-green-200 bg-green-50/30' : 'border-slate-200 bg-slate-50/50 hover:border-orange-200 hover:bg-orange-50/30'
            }`}>
              <input 
                type="file" 
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleFileChange}
                accept=".bin,.pkg,.cfg"
              />
              {file ? (
                <>
                  <CheckCircle className="text-green-500" size={32} />
                  <div className="text-center">
                    <p className="font-bold text-slate-700 text-sm">{file.name}</p>
                    <p className="text-[10px] text-slate-500 uppercase">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </>
              ) : (
                <>
                  <Upload className="text-slate-300" size={32} />
                  <p className="text-sm text-slate-500 font-medium">Arraste ou clique para selecionar o arquivo</p>
                </>
              )}
            </div>
          </div>

          {(isCalculatingMd5 || md5) && (
            <div className="bg-slate-100/80 p-3 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isCalculatingMd5 ? <Loader2 className="animate-spin text-orange-600" size={16} /> : <CheckCircle className="text-green-600" size={16} />}
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Checksum MD5:</span>
              </div>
              <code className="text-xs font-mono text-slate-700">{isCalculatingMd5 ? 'Calculando...' : md5}</code>
            </div>
          )}

          {uploadProgress > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-bold text-orange-600 uppercase">
                <span>Enviando arquivo...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-orange-600 h-full transition-all duration-300 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-50 transition-colors uppercase tracking-widest"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              disabled={!file || !md5 || isCalculatingMd5 || uploadMutation.isPending}
              className="flex-1 px-4 py-3 bg-orange-600 text-white rounded-xl font-bold text-xs hover:bg-orange-700 transition-all shadow-lg shadow-orange-600/20 disabled:opacity-50 disabled:grayscale uppercase tracking-widest flex items-center justify-center gap-2"
            >
              {uploadMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
              Confirmar Upload
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadFirmwareModal;

