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
  Lock,
  LogOut,
  User as UserIcon,
  Database,
  FileText,
  Settings2
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../../hooks/useToast';
import { useAuth } from '../../../modules/auth';
import type { FormEvent } from 'react';
import type { NavItem, SidebarProps } from '../../types/global';

const mainNavItems: NavItem[] = [
  { title: 'Geral', path: '/', icon: BarChart2 }, 
  { title: 'Dispositivos', path: '/devices', icon: HardDrive },
  { title: 'Serviços', path: '/services', icon: Zap },
  { title: 'Perfis', path: '/profiles', icon: Book },
  { title: 'Ações em Massa', path: '/bulk-actions', icon: LayoutGrid },
  { title: 'Automações', path: '/automations', icon: TerminalSquare },
  { title: 'Backups', path: '/backups', icon: Database },
  { title: 'Templates', path: '/templates', icon: FileText },
  { title: 'Presets de Provisionamento', path: '/provisioning-presets', icon: Settings2 },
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
  const { user, logout } = useAuth();
  const [searchValue, setSearchValue] = useState('');
  const [isAccessOpen, setIsAccessOpen] = useState(location.pathname === '/users' || location.pathname === '/access-levels');

  const handleLogout = () => {
    logout();
    addToast('success', 'Sucesso', 'Sessão encerrada.');
    navigate('/login');
  };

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
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors
          ${isSubItem ? 'pl-10 py-1.5' : ''} 
          ${isActive 
            ? 'bg-black text-white' 
            : 'text-black hover:bg-[#ff5757]/70 hover:text-white'
          }`}
      >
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
        fixed inset-y-0 left-0 z-50 w-72 h-screen bg-white text-white font-sans flex flex-col transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:h-screen lg:shrink-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        
        <div className="p-4 flex items-center justify-between">
          {/* Logo Placeholder */}
        </div>

        <form onSubmit={handleGlobalSearch} className="px-4 mb-4 shrink-0">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-400 transition-colors" size={14} />
            <input 
              type="text" 
              placeholder="S/N ou PPPoE..." 
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all placeholder:text-slate-400"
            />
          </div>
        </form>

        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
          {mainNavItems.map(item => renderLink(item))}

          <div className="space-y-0.5">
            <button
              onClick={() => setIsAccessOpen(!isAccessOpen)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer
                ${isAccessOpen ? 'bg-slate-50 text-black' : 'text-black hover:bg-[#ff5757]/70 hover:text-white'}`}
            >
              <div className="flex items-center gap-3">
                <Lock size={18} className={isAccessOpen ? 'text-orange-600' : 'text-black'} />
                <span>Controle de Acesso</span>
              </div>
              <ChevronDown 
                size={14} 
                className={`transition-transform duration-200 ${isAccessOpen ? 'rotate-180 text-orange-600' : 'text-black'}`} 
              />
            </button>
            
            <div className={`space-y-0.5 overflow-hidden transition-all duration-300 ${isAccessOpen ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
              {accessItems.map(item => renderLink(item, true))}
            </div>
          </div>

          {secondaryNavItems.map(item => renderLink(item))}
        </nav>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-orange-600">
              <UserIcon size={24} strokeWidth={2.5} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-bold text-slate-900 truncate leading-tight">
                {user?.name || 'Operador'}
              </p>
              <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest mt-0.5">
                {user?.accessLevel?.name || 'NOC Agent'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all active:scale-[0.98] group cursor-pointer"
          >
            <LogOut size={18} className="text-slate-400 group-hover:text-red-500 transition-colors" />
            <span>Sair do Sistema</span>
          </button>
        </div>
      </aside>
    </>
  );
}


