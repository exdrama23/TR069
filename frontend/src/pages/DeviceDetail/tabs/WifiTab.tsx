import React, { useState } from 'react';
import { Globe, Check, ChevronDown, ArrowDown, ArrowUp } from 'lucide-react';

interface SelectFieldProps {
  label: string;
  value: string;
  disabled?: boolean;
}

const SelectField: React.FC<SelectFieldProps> = ({ label, value, disabled = false }) => {
  return (
    <div className={`
      flex flex-col justify-center px-4 py-2 border rounded-lg bg-white
      ${disabled ? 'border-gray-100 opacity-70' : 'border-gray-200'}
    `}>
      <span className="text-[11px] text-gray-500 font-medium mb-1">{label}</span>
      <div className="flex justify-between items-center">
        <span className={`text-[14px] font-medium ${disabled ? 'text-gray-400' : 'text-gray-800'}`}>
          {value}
        </span>
        <ChevronDown size={16} className={disabled ? 'text-gray-300' : 'text-gray-500'} />
      </div>
    </div>
  );
};

interface WifiSettingsCardProps {
  bandName: string;
  defaultChannel: string;
  defaultBandwidth: string;
  defaultStandard: string;
}

const WifiSettingsCard: React.FC<WifiSettingsCardProps> = ({
  bandName,
  defaultChannel,
  defaultBandwidth,
  defaultStandard
}) => {
  const [isWifiEnabled, setIsWifiEnabled] = useState(true);
  const [isAutoChannel, setIsAutoChannel] = useState(true);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 w-full">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Globe className="text-gray-800" size={24} />
          <h2 className="text-lg font-bold text-gray-800">{bandName}</h2>
        </div>

        <button 
          onClick={() => setIsWifiEnabled(!isWifiEnabled)}
          className={`w-11 h-6 rounded-full flex items-center px-1 transition-colors duration-300 ${isWifiEnabled ? 'bg-[#c76236]/30' : 'bg-gray-200'}`}
        >
          <div className={`w-4 h-4 rounded-full transition-transform duration-300 ${isWifiEnabled ? 'bg-[#c76236] translate-x-5' : 'bg-white translate-x-0'}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
        <div className="flex items-center gap-3 sm:pl-2">
          <button 
            onClick={() => setIsAutoChannel(!isAutoChannel)}
            className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${isAutoChannel ? 'bg-[#c76236]' : 'border-2 border-gray-300'}`}
          >
            {isAutoChannel && <Check size={14} className="text-white" strokeWidth={3} />}
          </button>
          <span className="text-[15px] font-semibold text-gray-700">Automatic Channel</span>
        </div>

        <SelectField label="Frequency Band" value={bandName} />
        <SelectField label="Channel" value={defaultChannel} disabled={isAutoChannel} />
        <SelectField label="Bandwidth" value={defaultBandwidth} disabled={isAutoChannel} />
        <SelectField label="Transmit Power" value="100%" />
        <SelectField label="Standards" value={defaultStandard} disabled={isAutoChannel} />
      </div>

      <div className="flex justify-end mt-8">
        <button className="flex items-center gap-2 bg-[#e8e8e8] hover:bg-gray-200 transition-colors text-gray-500 font-medium py-2 px-5 rounded-lg text-sm">
          Apply
          <Check size={16} />
        </button>
      </div>
    </div>
  );
};

interface DataBoxProps {
  label: string;
  value?: string;
  type?: 'text' | 'dropdown' | 'download' | 'upload';
  readOnly?: boolean;
}

const DataBox: React.FC<DataBoxProps> = ({ label, value, type = 'text', readOnly = false }) => {
  return (
    <div className="flex flex-col justify-center px-3 py-2.5 border border-gray-200 rounded-lg bg-white">
      <div className="flex items-center gap-1 mb-1">
        <span className={`text-[12px] font-medium ${readOnly ? 'text-gray-400' : 'text-gray-500'}`}>
          {label}
        </span>
        {type === 'download' && <ArrowDown size={14} className="text-gray-500" />}
        {type === 'upload' && <ArrowUp size={14} className="text-gray-500" />}
      </div>
      
      <div className="flex justify-between items-center h-5">
        <span className={`text-[14px] font-semibold ${readOnly ? 'text-gray-400' : 'text-gray-800'}`}>
          {value || ''}
        </span>
        {type === 'dropdown' && <ChevronDown size={16} className="text-gray-600" />}
      </div>
    </div>
  );
};

interface CheckboxItemProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

const CheckboxItem: React.FC<CheckboxItemProps> = ({ label, checked, onChange }) => {
  return (
    <div className="flex items-center gap-2 cursor-pointer" onClick={onChange}>
      <div className={`w-4 h-4 rounded flex items-center justify-center transition-colors ${checked ? 'bg-[#c76236]' : 'border-2 border-gray-300'}`}>
        {checked && <Check size={12} className="text-white" strokeWidth={4} />}
      </div>
      <span className={`text-[14px] font-medium ${checked ? 'text-gray-800' : 'text-gray-400'}`}>
        {label}
      </span>
    </div>
  );
};

interface WifiAdvancedCardProps {
  bandName: string;
  macAddress: string;
  defaultSSID: string;
  securityType: string;
}

const WifiAdvancedSettingsCard: React.FC<WifiAdvancedCardProps> = ({
  bandName,
  macAddress,
  defaultSSID,
  securityType
}) => {
  const [isWifiEnabled, setIsWifiEnabled] = useState(true);
  const [isSsidAdvEnabled, setIsSsidAdvEnabled] = useState(true);
  const [isMuMimoEnabled, setIsMuMimoEnabled] = useState(false);
  const [isApIsoEnabled, setIsApIsoEnabled] = useState(false);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-50 w-full font-sans">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Globe className="text-[#3b9a84]" size={24} />
          <h2 className="text-lg font-bold text-gray-800">{bandName}</h2>
        </div>

        <button 
          onClick={() => setIsWifiEnabled(!isWifiEnabled)}
          className={`w-11 h-6 rounded-full flex items-center px-1 transition-colors duration-300 ${isWifiEnabled ? 'bg-[#e2b7a4]' : 'bg-gray-200'}`}
        >
          <div className={`w-4 h-4 rounded-full transition-transform duration-300 ${isWifiEnabled ? 'bg-[#c76236] translate-x-5' : 'bg-white translate-x-0'}`} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-6 mb-4 px-1">
        <CheckboxItem 
          label="SSID Advertisement" 
          checked={isSsidAdvEnabled} 
          onChange={() => setIsSsidAdvEnabled(!isSsidAdvEnabled)} 
        />
        <CheckboxItem 
          label="MU-MIMO" 
          checked={isMuMimoEnabled} 
          onChange={() => setIsMuMimoEnabled(!isMuMimoEnabled)} 
        />
        <CheckboxItem 
          label="AP Isolation" 
          checked={isApIsoEnabled} 
          onChange={() => setIsApIsoEnabled(!isApIsoEnabled)} 
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <DataBox label="MAC Address" value={macAddress} readOnly={true} />
        <DataBox label="SSID" value={defaultSSID} type="text" />
        <DataBox label="Download" value="0 Bytes" type="download" />
        <DataBox label="Security" value={securityType} type="dropdown" />
        <DataBox label="Password" value="" type="text" />
        <DataBox label="Upload" value="10.12 MiB" type="upload" />
      </div>

      <div className="flex justify-end mt-8">
        <button className="flex items-center gap-2 bg-[#e2e2e2] text-gray-400 cursor-not-allowed font-medium py-2 px-5 rounded-lg text-sm">
          Apply
          <Check size={16} />
        </button>
      </div>
    </div>
  );
};

export default function WifiTab() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WifiSettingsCard 
          bandName="2.4GHz" 
          defaultChannel="10" 
          defaultBandwidth="20MHz" 
          defaultStandard="ax" 
        />
        <WifiSettingsCard 
          bandName="5GHz" 
          defaultChannel="44" 
          defaultBandwidth="80MHz" 
          defaultStandard="ax" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WifiAdvancedSettingsCard 
          bandName="2.4GHz" 
          macAddress="E6:77:27:DC:C7:64"
          defaultSSID="HUAWEI-2.4G-aVz89"
          securityType="WPA2"
        />
        <WifiAdvancedSettingsCard 
          bandName="5GHz" 
          macAddress="E6:77:27:DC:C7:65"
          defaultSSID="HUAWEI-5G-aVz89"
          securityType="WPA2/WPA3"
        />
      </div>
    </div>
  );
}

