import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Edit3,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';

interface Permission {
  id: string;
  label: string;
  category: string;
}

const ALL_PERMISSIONS: Permission[] = [
  { id: 'dash_view', label: 'Visualizar Dashboard', category: 'Geral' },
  { id: 'cpe_view', label: 'Visualizar Dispositivos', category: 'Dispositivos' },
  { id: 'cpe_reboot', label: 'Reiniciar/Provisionar', category: 'Dispositivos' },
  { id: 'services_manage', label: 'Gerenciar Serviços', category: 'Serviços' },
  { id: 'profiles_manage', label: 'Gerenciar Perfis', category: 'Perfis' },
  { id: 'bulk_execute', label: 'Executar Ações em Massa', category: 'Automação' },
  { id: 'auto_manage', label: 'Configurar Automações', category: 'Automação' },
  { id: 'map_view', label: 'Visualizar Mapa Geográfico', category: 'Monitoramento' },
  { id: 'audit_view', label: 'Ver Registro de Auditoria', category: 'Segurança' },
  { id: 'cred_manage', label: 'Gerenciar Credenciais', category: 'Segurança' },
  { id: 'files_manage', label: 'Gerenciador de Arquivos', category: 'Sistema' },
  { id: 'users_manage', label: 'Gerenciar Usuários', category: 'Sistema' },
  { id: 'access_manage', label: 'Gerenciar Níveis de Acesso', category: 'Sistema' },
  { id: 'org_manage', label: 'Gerenciar Organizações', category: 'Sistema' },
  { id: 'billing_view', label: 'Ver Faturamento/Planos', category: 'Financeiro' },
  { id: 'settings_edit', label: 'Alterar Configurações Globais', category: 'Sistema' },
];

export default function AccessLevelsPage() {
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const [roles] = useState([
    { id: '1', name: 'Administrador', permissions: ['all'] },
    { id: '2', name: 'Técnico N1', permissions: ['cpe_view', 'cpe_reboot'] },
  ]);

  const handleEditRole = (role: any) => {
    setEditingRole(role);
    setSelectedPermissions(role.permissions.includes('all') ? ALL_PERMISSIONS.map(p => p.id) : role.permissions);
    setIsRoleModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsRoleModalOpen(false);
    setEditingRole(null);
    setSelectedPermissions([]);
  };

  const togglePermission = (id: string) => {
    setSelectedPermissions(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 m-0">Níveis de Acesso</h1>
          <p className="text-slate-500 text-sm mt-1 font-medium">Defina funções e permissões de segurança para os colaboradores.</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-purple-600" size={20} />
            <h2 className="text-lg font-semibold text-slate-800">Funções e Perfis</h2>
          </div>
          
          <button 
            onClick={() => { setEditingRole(null); setSelectedPermissions([]); setIsRoleModalOpen(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-600/20"
          >
            <Plus size={18} />
            Nova Função
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
          {roles.map((role) => (
            <div key={role.id} className="border border-gray-100 rounded-2xl p-5 hover:border-blue-200 transition-all group relative bg-slate-50/30">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2.5 bg-white rounded-xl shadow-sm border border-gray-100 text-purple-600">
                  <ShieldCheck size={20} />
                </div>
                <div className="flex gap-1">
                  <button 
                    onClick={() => handleEditRole(role)}
                    className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button className="p-2 text-slate-400 hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                </div>
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-1">{role.name}</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">
                {role.permissions.includes('all') ? 'Acesso Total' : `${role.permissions.length} Permissões Ativas`}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.includes('all') ? (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100">FULL_ACCESS</span>
                ) : (
                  role.permissions.slice(0, 3).map(p => (
                    <span key={p} className="text-[9px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100 uppercase tracking-tighter">{p.replace('_', ' ')}</span>
                  ))
                )}
                {role.permissions.length > 3 && <span className="text-[9px] font-bold text-slate-400 px-2 py-0.5">+{role.permissions.length - 3}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={isRoleModalOpen} onClose={handleCloseModal} title={editingRole ? 'Editar Função' : 'Criar Nova Função'}>
        <div className="space-y-5 pt-2 max-h-[70vh] overflow-y-auto pr-2 scrollbar-thin">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nome da Função</label>
            <input 
              type="text" 
              defaultValue={editingRole?.name || ''}
              placeholder="ex: Suporte Avançado"
              className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="space-y-4">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Permissões de Acesso</label>
            
            {Array.from(new Set(ALL_PERMISSIONS.map(p => p.category))).map(category => (
              <div key={category} className="space-y-2">
                <h4 className="text-[10px] font-extrabold text-blue-600 uppercase tracking-tighter bg-blue-50 w-fit px-2 py-0.5 rounded">
                  {category}
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {ALL_PERMISSIONS.filter(p => p.category === category).map(permission => (
                    <div 
                      key={permission.id}
                      onClick={() => togglePermission(permission.id)}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                        selectedPermissions.includes(permission.id) 
                          ? 'border-blue-200 bg-blue-50/50' 
                          : 'border-gray-100 bg-slate-50/50 hover:border-gray-200'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-700">{permission.label}</span>
                      {selectedPermissions.includes(permission.id) 
                        ? <CheckCircle2 size={18} className="text-blue-600" />
                        : <Circle size={18} className="text-slate-300" />
                      }
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl mt-4 flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/20">
            {editingRole ? 'Salvar Alterações' : 'Criar Função'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
