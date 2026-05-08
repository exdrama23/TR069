import React from 'react';
import { 
  Wifi, 
  Smartphone, 
  Radio, 
  Wrench, 
  TerminalSquare, 
  Layers, 
  FileText, 
  MapPin, 
  TrendingUp, 
  Search, 
  Mail 
} from 'lucide-react';

interface TabItem {
  id: string;
  label: string;
  icon: React.ElementType;
}

const tabs: TabItem[] = [
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'devices', label: 'Dispositivos Conectados', icon: Smartphone },
  { id: 'survey', label: 'Análise de Local', icon: Radio },
  { id: 'diagnostic', label: 'Diagnóstico', icon: Wrench },
  { id: 'actions', label: 'Ações', icon: TerminalSquare },
  { id: 'ports', label: 'Portas', icon: Layers },
  { id: 'logs', label: 'Registros', icon: FileText },
  { id: 'location', label: 'Localização', icon: MapPin },
  { id: 'history', label: 'Histórico', icon: TrendingUp },
  { id: 'discovery', label: 'Descoberta', icon: Search },
  { id: 'custom-rpcs', label: 'RPCs Personalizados', icon: Mail },
];

interface NavigationTabsProps {
  activeTab: string;
  setActiveTab: (id: string) => void;
}

export default function NavigationTabs({ activeTab, setActiveTab }: NavigationTabsProps) {
  return (
    <div className="w-full border-b border-gray-100 bg-white overflow-x-auto no-scrollbar">
      <div className="flex items-center min-w-max px-2 md:px-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-1.5 px-3 md:px-4 py-3 mx-0.5 md:mx-1 text-[12px] md:text-[13px] font-medium transition-colors
                border-b-2 mb-[-1px] whitespace-nowrap
                ${isActive 
                  ? 'border-[#a86445] text-[#a86445]' 
                  : 'border-transparent text-gray-500 hover:text-gray-800'
                }
              `}
            >
              <span>{tab.label}</span>
              <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
