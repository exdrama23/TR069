import { useState } from 'react';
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
  Zap,
  FileSearch,
  HelpCircle,
  Search,
  ChevronDown,
  Lock
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import type { FormEvent } from 'react';
import type { NavItem, SidebarProps } from '../../types/global';

const mainNavItems: NavItem[] = [
  { title: 'Geral', path: '/', icon: BarChart2 }, 
  { title: 'Dispositivos', path: '/devices', icon: HardDrive },
  { title: 'Serviços', path: '/services', icon: Zap },
  { title: 'Perfis', path: '/profiles', icon: Book },
  { title: 'Ações em Massa', path: '/bulk-actions', icon: LayoutGrid },
  { title: 'Automações', path: '/automations', icon: TerminalSquare },
  { title: 'Mapa', path: '/map', icon: MapIcon },
  { title: 'Credenciais', path: '/credentials', icon: Key },
  { title: 'Arquivos', path: '/files', icon: Folder },
  { title: 'Registro de Auditoria', path: '/audit', icon: FileSearch },
];

const secondaryNavItems: NavItem[] = [
  { title: 'Configurações', path: '/settings', icon: Settings },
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
        /* AJUSTE: gap-3 (era 4), py-2 (era 2.5), text-xs (era sm) */
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors
          ${isSubItem ? 'pl-10 py-1.5' : ''} 
          ${isActive 
            ? 'bg-black text-white' 
            : 'text-black hover:bg-[#ff5757]/70 hover:text-white'
          }`}
      >
        {/* AJUSTE: size={18} (era 20) */}
        {!isSubItem && <Icon size={18} className={isActive ? 'text-[#ff5757]' : 'text-black'} />}
        {isSubItem && <div className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-blue-400' : 'bg-gray-500 '}`} />}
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
        fixed inset-y-0 left-0 z-50 w-72 h-screen bg-white/20 text-white font-sans flex flex-col transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:h-screen lg:shrink-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        
        {/* AJUSTE: p-4 (era p-6) */}
        <div className="p-4 flex items-center justify-between">
          {/* Logo comentada mantida conforme o original */}
        </div>

        {/* AJUSTE: px-4 mb-4 (era px-6 mb-6) */}
        <form onSubmit={handleGlobalSearch} className="px-4 mb-4 shrink-0">
          <div className="relative group">
            {/* AJUSTE: size={14} (era 16) */}
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-400 transition-colors" size={14} />
            <input 
              type="text" 
              placeholder="S/N ou PPPoE..." 
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              /* AJUSTE: pl-9 py-1.5 text-xs (era pl-10 py-2) */
              className="w-full bg-white border border-[#38546b] rounded-lg pl-9 pr-4 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all placeholder:text-slate-500"
            />
          </div>
        </form>

        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto scrollbar-thin scrollbar-thumb-[#38546b]">
          {mainNavItems.map(item => renderLink(item))}

          <div className="space-y-0.5">
            <button
              onClick={() => setIsAccessOpen(!isAccessOpen)}
              /* AJUSTE: py-2 text-xs (era py-2.5 text-sm) */
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer
                ${isAccessOpen ? 'text-[#38546b]' : 'text-black hover:bg-[#ff5757]/70 hover:text-white'}`}
            >
              {/* AJUSTE: gap-3 (era 4) */}
              <div className="flex items-center gap-3">
                {/* AJUSTE: size={18} (era 20) */}
                <Lock size={18} className={isAccessOpen ? 'text-[#38546b]' : 'text-black'} />
                <span>Controle de Acesso</span>
              </div>
              {/* AJUSTE: size={14} (era 16) */}
              <ChevronDown 
                size={14} 
                className={`transition-transform duration-200 ${isAccessOpen ? 'rotate-180 text-[#a76ae1]' : 'text-black'}`} 
              />
            </button>
            
            <div className={`space-y-0.5 overflow-hidden transition-all duration-300 ${isAccessOpen ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
              {accessItems.map(item => renderLink(item, true))}
            </div>
          </div>

          {secondaryNavItems.map(item => renderLink(item))}
        </nav>
      </aside>
    </>
  );
}