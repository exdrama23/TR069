import { ElementType, useRef, useState, useCallback } from 'react';
import {
  Wifi,
  Smartphone,
  Network,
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
  icon: ElementType;
}
const tabs: TabItem[] = [
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'devices', label: 'Dispositivos Conectados', icon: Smartphone },
  { id: 'topology', label: 'Topologia', icon: Network },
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const dragMoved = useRef(false);
  const startX = useRef(0);
  const scrollStart = useRef(0);

  const [isDown, setIsDown] = useState(false);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    isDragging.current = true;
    dragMoved.current = false;
    startX.current = e.pageX - el.offsetLeft;
    scrollStart.current = el.scrollLeft;
    setIsDown(true);
  }, []);

  const onMouseLeaveOrUp = useCallback(() => {
    isDragging.current = false;
    setIsDown(false);
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!isDragging.current || !el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = x - startX.current;
    if (Math.abs(walk) > 5) dragMoved.current = true;
    el.scrollLeft = scrollStart.current - walk;
  }, []);

  const onTabClick = useCallback((id: string) => {
    if (dragMoved.current) {
      dragMoved.current = false;
      return;
    }
    setActiveTab(id);
  }, [setActiveTab]);

  return (
    <div
      ref={scrollRef}
      onMouseDown={onMouseDown}
      onMouseLeave={onMouseLeaveOrUp}
      onMouseUp={onMouseLeaveOrUp}
      onMouseMove={onMouseMove}
      className={`w-full border-b border-gray-100 bg-white overflow-x-auto no-scrollbar select-none ${
        isDown ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <style>{`
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="flex items-center min-w-max px-2 md:px-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onTabClick(tab.id)}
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