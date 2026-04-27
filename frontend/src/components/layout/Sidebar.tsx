import React, { useState } from 'react';
import { 
  BarChart2, 
  HardDrive, 
  Settings, 
  Book, 
  LayoutGrid, 
  TerminalSquare, 
  Map as MapIcon, 
  Key, 
  Folder, 
  Users, 
  ShieldCheck, 
  Building, 
  FileSearch,
  CreditCard,
  HelpCircle,
  Search,
  X,
  ChevronDown,
  Lock
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import type { FormEvent } from 'react';

interface NavItem {
  title: string;
  path: string;
  icon: React.ElementType;
}

const mainNavItems: NavItem[] = [
  { title: 'Geral', path: '/', icon: BarChart2 }, 
  { title: 'Dispositivos', path: '/devices', icon: HardDrive },
  { title: 'Serviços', path: '/services', icon: Settings },
  { title: 'Perfis', path: '/profiles', icon: Book },
  { title: 'Ações em Massa', path: '/bulk-actions', icon: LayoutGrid },
  { title: 'Automações', path: '/automations', icon: TerminalSquare },
  { title: 'Mapa', path: '/map', icon: MapIcon },
  { title: 'Credenciais', path: '/credentials', icon: Key },
  { title: 'Arquivos', path: '/files', icon: Folder },
  { title: 'Organizações', path: '/organizations', icon: Building },
  { title: 'Registro de Auditoria', path: '/audit', icon: FileSearch },
];

const secondaryNavItems: NavItem[] = [
  { title: 'Configurações', path: '/settings', icon: Settings },
  { title: 'Faturamento', path: '/billing', icon: CreditCard },
  { title: 'Ajuda', path: '/help', icon: HelpCircle },
];

const accessItems: NavItem[] = [
  { title: 'Usuários', path: '/users', icon: Users },
  { title: 'Níveis de Acesso', path: '/access-levels', icon: ShieldCheck },
];

const mockSearchCpes = [
  { id: '1', sn: 'ZTEGC123456', pppoe: 'cliente_01' },
  { id: '2', sn: 'HWTC9876543', pppoe: 'cliente_02' },
  { id: '3', sn: 'ZTEGC998877', pppoe: 'cliente_03' },
  { id: '4', sn: 'ZTEGC445566', pppoe: 'cliente_premium' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [searchValue, setSearchValue] = useState('');
  const [isAccessOpen, setIsAccessOpen] = useState(location.pathname === '/users' || location.pathname === '/access-levels');

  const handleGlobalSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!searchValue.trim()) return;

    const term = searchValue.toLowerCase();
    const found = mockSearchCpes.find(c => 
      c.sn.toLowerCase().includes(term) || 
      c.pppoe.toLowerCase().includes(term)
    );

    if (found) {
      navigate(`/devices/${found.id}`);
      setSearchValue('');
      onClose();
      addToast('success', 'Dispositivo Encontrado', `Navegando para o detalhe de ${found.sn}`);
    } else {
      addToast('error', 'Não encontrado', 'Nenhuma CPE localizada com este Serial ou PPPoE.');
    }
  };

  const renderLink = (item: NavItem, isSubItem = false) => {
    const Icon = item.icon;
    const isActive = location.pathname === item.path;
    
    return (
      <Link
        key={item.title}
        to={item.path}
        onClick={() => onClose()}
        className={`w-full flex items-center gap-4 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors
          ${isSubItem ? 'pl-11 py-2' : ''}
          ${isActive 
            ? 'bg-[#38546b] text-white' 
            : 'text-gray-300 hover:bg-[#38546b]/50 hover:text-white'
          }`}
      >
        {!isSubItem && <Icon size={20} className={isActive ? 'text-blue-400' : 'text-gray-400'} />}
        {isSubItem && <div className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-blue-400' : 'bg-gray-500'}`} />}
        <span>{item.title}</span>
      </Link>
    );
  };

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 h-screen bg-[#273e51] text-white font-sans flex flex-col transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:h-screen lg:shrink-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/20">
              A
            </div>
            <span className="text-xl font-bold text-white tracking-wide">ACESSO</span>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 hover:bg-[#38546b] rounded-lg text-gray-300">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleGlobalSearch} className="px-6 mb-6 shrink-0">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-400 transition-colors" size={16} />
            <input 
              type="text" 
              placeholder="S/N ou PPPoE..." 
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="w-full bg-[#38546b]/30 border border-[#38546b] rounded-lg pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all placeholder:text-slate-500"
            />
          </div>
        </form>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-[#38546b]">
          {mainNavItems.map(item => renderLink(item))}

          {}
          <div className="space-y-1">
            <button
              onClick={() => setIsAccessOpen(!isAccessOpen)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors
                ${isAccessOpen ? 'text-white' : 'text-gray-300 hover:bg-[#38546b]/50 hover:text-white'}`}
            >
              <div className="flex items-center gap-4">
                <Lock size={20} className={isAccessOpen ? 'text-blue-400' : 'text-gray-400'} />
                <span>Controle de Acesso</span>
              </div>
              <ChevronDown 
                size={16} 
                className={`transition-transform duration-200 ${isAccessOpen ? 'rotate-180 text-blue-400' : 'text-gray-500'}`} 
              />
            </button>
            
            <div className={`space-y-1 overflow-hidden transition-all duration-300 ${isAccessOpen ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
              {accessItems.map(item => renderLink(item, true))}
            </div>
          </div>

          {secondaryNavItems.map(item => renderLink(item))}
        </nav>
      </aside>
    </>
  );
}
