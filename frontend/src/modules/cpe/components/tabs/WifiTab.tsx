import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Globe, Check, ChevronDown, Loader2, AlertCircle } from 'lucide-react';
import { wifiService } from '../../../wifi/services/wifiService';
import { useDeviceSocket } from '../../../../hooks/useDeviceSocket';
import { SOCKET_EVENTS } from '../../../../types/socket-events';

interface WifiBandData {
  radioSettings: {
    enable: boolean;
    autoChannel: boolean;
    channel?: number;
    bandwidth: string;
    transmitPower: number;
  };
  accessPointSettings: {
    ssid: string;
    ssidAdvertisementEnabled: boolean;
    securityMode: string;
    password?: string;
    muMimoEnabled?: boolean;
    apIsolationEnabled?: boolean;
  };
}

interface SelectOption { label: string; value: string | number; }

const SelectField = ({ label, value, options, onChange, disabled = false }: { label: string; value: string | number | undefined; options: SelectOption[]; onChange: (v: string) => void; disabled?: boolean }) => {
  return (
    <div className={`flex flex-col justify-center px-4 py-2 border rounded-lg bg-white ${disabled ? 'border-gray-100 opacity-70' : 'border-gray-200'}`}>
      <span className="text-[11px] text-gray-500 font-medium mb-1">{label}</span>
      <div className="flex justify-between items-center relative">
        <select 
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="appearance-none bg-transparent w-full text-[14px] font-medium text-gray-800 focus:outline-none cursor-pointer disabled:cursor-not-allowed"
        >
          {options.map((opt: SelectOption) => (
            <option key={String(opt.value)} value={String(opt.value)}>{opt.label}</option>
          ))}
        </select>
        <ChevronDown size={16} className="text-gray-500 pointer-events-none absolute right-0" />
      </div>
    </div>
  );
};

const InputField = ({ label, value, onChange, type = "text", disabled = false }: { label: string; value: string | undefined; onChange: (v: string) => void; type?: string; disabled?: boolean }) => {
  return (
    <div className={`flex flex-col justify-center px-4 py-2 border rounded-lg bg-white ${disabled ? 'border-gray-100 opacity-70' : 'border-gray-200'}`}>
      <span className="text-[11px] text-gray-500 font-medium mb-1">{label}</span>
      <input 
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="bg-transparent w-full text-[14px] font-medium text-gray-800 focus:outline-none disabled:cursor-not-allowed"
      />
    </div>
  );
};

const WifiBandForm = ({ band, deviceId, initialData }: { band: string, deviceId: string, initialData: WifiBandData }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<WifiBandData>(initialData);
  const [jobId, setJobId] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // ── Socket real-time events ──
  const { on, off } = useDeviceSocket(deviceId);

  useEffect(() => {
    if (!jobId || !isPolling) return;

    const handleCompleted = () => {
      setIsPolling(false);
      setJobId(null);
      queryClient.invalidateQueries({ queryKey: ['wifiSettings', deviceId] });
      alert(`Wi-Fi ${band} updated successfully!`);
    };

    const handleFailed = (payload: unknown) => {
      setIsPolling(false);
      setJobId(null);
      const error = payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: string }).error)
        : 'Unknown error';
      alert(`Failed to update Wi-Fi ${band}: ${error}`);
    };

    on(SOCKET_EVENTS.WIFI_CONFIG_COMPLETED, handleCompleted);
    on(SOCKET_EVENTS.WIFI_CONFIG_FAILED, handleFailed);

    return () => {
      off(SOCKET_EVENTS.WIFI_CONFIG_COMPLETED, handleCompleted);
      off(SOCKET_EVENTS.WIFI_CONFIG_FAILED, handleFailed);
    };
  }, [jobId, isPolling, on, off, band, deviceId, queryClient]);

  // Sync state with initialData if it changes externally
  useEffect(() => {
    setFormData(initialData);
  }, [initialData]);

  const mutation = useMutation({
    mutationFn: (data: WifiBandData) => wifiService.updateWifiSettings(deviceId, band.toLowerCase(), data),
    onSuccess: (data) => {
      setJobId(data.jobId);
      setIsPolling(true);
    }
  });

  // Fallback polling (longer interval — socket is primary)
  const { data: jobStatus } = useQuery({
    queryKey: ['wifiJob', deviceId, jobId],
    queryFn: () => wifiService.getJobStatus(deviceId, jobId!),
    enabled: !!jobId && isPolling,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === 'completed' || data?.status === 'failed') {
        return false;
      }
      return 10000; // 10s fallback — socket should handle this in real-time
    }
  });

  useEffect(() => {
    if (jobStatus?.status === 'completed') {
      setIsPolling(false);
      setJobId(null);
      queryClient.invalidateQueries({ queryKey: ['wifiSettings', deviceId] });
      alert(`Wi-Fi ${band} updated successfully!`);
    } else if (jobStatus?.status === 'failed') {
      setIsPolling(false);
      setJobId(null);
      alert(`Failed to update Wi-Fi ${band}: ${jobStatus.error}`);
    }
  }, [jobStatus, band, deviceId, queryClient]);

  const handleApply = () => {
    // Clone and sanitize payload before sending
    const payload = JSON.parse(JSON.stringify(formData));
    
    // Requirement: Only send password if changed (not equal to masked value)
    if (payload.accessPointSettings.password === '********' || payload.accessPointSettings.password === '••••••••') {
      delete payload.accessPointSettings.password;
    }
    
    // Requirement: If autoChannel is true, channel field should be ignored or nullified
    if (payload.radioSettings.autoChannel) {
      payload.radioSettings.channel = null;
    }

    mutation.mutate(payload);
  };

  const updateRadio = (field: string, value: string | number | boolean | null) => {
    setFormData(prev => ({
      ...prev,
      radioSettings: { ...prev.radioSettings, [field]: value }
    }));
  };

  const updateAP = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      accessPointSettings: { ...prev.accessPointSettings, [field]: value }
    }));
  };

  const isPending = mutation.isPending || isPolling;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 w-full relative">
      {isPending && (
        <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-2xl">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="animate-spin text-[#c76236]" size={32} />
            <span className="text-sm font-semibold text-gray-600">
              {isPolling ? 'Communicating with Router...' : 'Enqueuing Task...'}
            </span>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Globe className={band === '2.4GHz' ? 'text-gray-800' : 'text-[#3b9a84]'} size={24} />
          <h2 className="text-lg font-bold text-gray-800">{band} Configuration</h2>
        </div>

        <button 
          onClick={() => updateRadio('enable', !formData.radioSettings.enable)}
          className={`w-11 h-6 rounded-full flex items-center px-1 transition-colors duration-300 ${formData.radioSettings.enable ? 'bg-[#c76236]/30' : 'bg-gray-200'}`}
        >
          <div className={`w-4 h-4 rounded-full transition-transform duration-300 ${formData.radioSettings.enable ? 'bg-[#c76236] translate-x-5' : 'bg-white translate-x-0'}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex items-center gap-3 sm:col-span-2 mb-2">
          <button 
            onClick={() => updateRadio('autoChannel', !formData.radioSettings.autoChannel)}
            className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${formData.radioSettings.autoChannel ? 'bg-[#c76236]' : 'border-2 border-gray-300'}`}
          >
            {formData.radioSettings.autoChannel && <Check size={14} className="text-white" strokeWidth={3} />}
          </button>
          <span className="text-[15px] font-semibold text-gray-700">Automatic Channel Selection</span>
        </div>

        <SelectField 
          label="Channel" 
          value={formData.radioSettings.channel} 
          disabled={formData.radioSettings.autoChannel}
          onChange={(v: string) => updateRadio('channel', parseInt(v))}
          options={band === '2.4GHz' 
            ? Array.from({length: 13}, (_, i) => ({ label: `Channel ${i+1}`, value: i+1 }))
            : [36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144, 149, 153, 157, 161].map(c => ({ label: `Channel ${c}`, value: c }))
          }
        />

        <SelectField 
          label="Bandwidth" 
          value={formData.radioSettings.bandwidth}
          onChange={(v: string) => updateRadio('bandwidth', v)}
          options={band === '2.4GHz' 
            ? [{ label: '20MHz', value: '20MHz' }, { label: '40MHz', value: '40MHz' }]
            : [{ label: '20MHz', value: '20MHz' }, { label: '40MHz', value: '40MHz' }, { label: '80MHz', value: '80MHz' }, { label: '160MHz', value: '160MHz' }]
          }
        />

        <InputField 
          label="SSID Name" 
          value={formData.accessPointSettings.ssid}
          onChange={(v: string) => updateAP('ssid', v)}
        />

        <InputField 
          label="Password (WPA Key)" 
          type="password"
          value={formData.accessPointSettings.password}
          onChange={(v: string) => updateAP('password', v)}
        />

        <SelectField 
          label="Security Mode" 
          value={formData.accessPointSettings.securityMode}
          onChange={(v: string) => updateAP('securityMode', v)}
          options={[
            { label: 'Open', value: 'None' },
            { label: 'WPA2-Personal', value: 'WPA2-Personal' },
            { label: 'WPA2/WPA3-Personal', value: 'WPA2/WPA3-Personal' },
          ]}
        />

        <SelectField 
          label="SSID Broadcast" 
          value={formData.accessPointSettings.ssidAdvertisementEnabled.toString()}
          onChange={(v: string) => updateAP('ssidAdvertisementEnabled', v === 'true')}
          options={[
            { label: 'Enabled', value: 'true' },
            { label: 'Disabled', value: 'false' },
          ]}
        />
      </div>

      <div className="flex justify-end mt-8">
        <button 
          onClick={handleApply}
          disabled={isPending}
          className="flex items-center gap-2 bg-[#c76236] hover:bg-[#b0562e] transition-colors text-white font-bold py-2.5 px-6 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
        >
          Apply Changes
          <Check size={18} />
        </button>
      </div>
    </div>
  );
};

export default function WifiTab() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['wifiSettings', id],
    queryFn: () => wifiService.getWifiSettings(id!),
    enabled: !!id,
    refetchOnWindowFocus: false
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
        <Loader2 className="animate-spin text-[#c76236] mb-4" size={40} />
        <span className="text-gray-500 font-medium">Fetching Wi-Fi settings from device...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-rose-100 shadow-sm text-center">
        <AlertCircle className="text-rose-500 mb-4" size={40} />
        <h3 className="text-lg font-bold text-gray-800 mb-2">Error Loading Wi-Fi Settings</h3>
        <p className="text-gray-500 max-w-md">{(error as Error)?.message || 'Failed to communicate with GenieACS.'}</p>
      </div>
    );
  }

  const hasBands = Object.keys(data || {}).length > 0;

  if (!hasBands) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm text-center">
        <Globe className="text-gray-300 mb-4" size={48} />
        <h3 className="text-lg font-bold text-gray-800 mb-2">No Wi-Fi Interfaces Detected</h3>
        <p className="text-gray-500 max-w-md">This device may not support Wi-Fi management via TR-069 or the parameters are not yet mapped.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-10">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {data?.['2.4GHz'] && (
          <WifiBandForm band="2.4GHz" deviceId={id!} initialData={data['2.4GHz']} />
        )}
        {data?.['5GHz'] && (
          <WifiBandForm band="5GHz" deviceId={id!} initialData={data['5GHz']} />
        )}
      </div>
    </div>
  );
}

