import React from 'react';
import { ArrowDownUp, Zap, ChevronDown, Play, TrendingUp, FileText } from 'lucide-react';

interface DiagnosticInputProps {
  label: string;
  value: string;
  isDropdown?: boolean;
}

const DiagnosticInput: React.FC<DiagnosticInputProps> = ({ label, value, isDropdown = false }) => {
  return (
    <div className="flex flex-col justify-center px-4 py-2.5 border border-gray-100 rounded-lg bg-white mb-3">
      <span className="text-[12px] font-medium text-gray-500 mb-0.5">
        {label}
      </span>
      <div className="flex justify-between items-center">
        <input 
          type="text" 
          defaultValue={value}
          className="text-[14px] font-semibold text-gray-800 bg-transparent outline-none w-full"
        />
        {isDropdown && <ChevronDown size={16} className="text-gray-600 flex-shrink-0 ml-2" />}
      </div>
    </div>
  );
};

interface DiagnosticCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  showGraphIcon?: boolean;
  showLogIcon?: boolean;
}

const DiagnosticCard: React.FC<DiagnosticCardProps> = ({ 
  title, 
  icon, 
  children, 
  showGraphIcon = false, 
  showLogIcon = false 
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-50 flex flex-col h-full font-sans">
      <div className="flex items-center gap-3 mb-6">
        <div className="text-gray-800">
          {icon}
        </div>
        <h3 className="text-[16px] font-bold text-gray-800">{title}</h3>
      </div>

      <div className="flex-1">
        {children}
      </div>

      <div className="flex justify-end items-center gap-4 mt-6 pt-2">
        {showGraphIcon && (
          <button className="text-[#b46b47] hover:text-[#8f5234] transition-colors">
            <TrendingUp size={20} strokeWidth={2} />
          </button>
        )}
        {showLogIcon && (
          <button className="text-[#b46b47] hover:text-[#8f5234] transition-colors">
            <FileText size={20} strokeWidth={2} />
          </button>
        )}
        <button className="text-[#b46b47] hover:text-[#8f5234] transition-colors">
          <Play size={22} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};

export default function DiagnosticTab() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
        <DiagnosticCard 
          title="Ping" 
          icon={<ArrowDownUp size={20} />} 
          showGraphIcon={true} 
          showLogIcon={true}
        >
          <DiagnosticInput label="Host" value="0" />
          <DiagnosticInput label="Count" value="16" />
          <DiagnosticInput label="Timeout" value="0" />
          <DiagnosticInput label="Data Block Size" value="13" />
        </DiagnosticCard>

        <DiagnosticCard 
          title="Traceroute" 
          icon={<ArrowDownUp size={20} />} 
          showGraphIcon={false} 
          showLogIcon={false}
        >
          <DiagnosticInput label="Host" value="" />
          <DiagnosticInput label="Max Hops" value="30" />
          <DiagnosticInput label="Timeout" value="120" />
          <DiagnosticInput label="Number of Tries per Hop" value="3" />
        </DiagnosticCard>
      </div>

      <div className="w-full">
        <DiagnosticCard 
          title="Speed Test" 
          icon={<Zap size={20} />} 
          showGraphIcon={true} 
          showLogIcon={true}
        >
          <DiagnosticInput 
            label="Download Server" 
            value="https://fsn1-speed.hetzner.com/100MB.bin" 
            isDropdown={true} 
          />
          <DiagnosticInput 
            label="Type" 
            value="Download" 
            isDropdown={true} 
          />
        </DiagnosticCard>
      </div>
    </div>
  );
}
