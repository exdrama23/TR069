import { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { DeleteModal } from '../../components/common/DeleteModal';
import { GlobalSubTitle, GlobalTitle, tableHeaderRowClassName } from '../../types/globalStyles';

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
  { id: 'settings_edit', label: 'Alterar Configurações Globais', category: 'Sistema' },
];

export default function AccessLevelsPage() {
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const [roles, setRoles] = useState([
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
      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setRoles(prev => prev.filter(r => r.id !== deleteTarget.id));
            setDeleteTarget(null);
          }
        }}
        title="Excluir Função?"
        message={`A função "${deleteTarget?.name || ''}" será removida permanentemente. Esta ação não pode ser desfeita.`}
      />
  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div>
      <h1 className={GlobalTitle}>Níveis de Acesso</h1>
      <p className={GlobalSubTitle}>Defina funções e permissões de segurança para os colaboradores.</p>
    </div>
    <button
        onClick={() => { setEditingRole(null); setSelectedPermissions([]); setIsRoleModalOpen(true); }}
        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
      >
        <Plus size={18} />
        Nova Função
      </button>
  </div>

  <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
    <div className={tableHeaderRowClassName}>
      <h2 className="text-lg font-semibold px-4 py-2.5" style={{ color: 'white' }}>Funções e Perfis</h2>
      
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50/50">
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Função</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Permissões</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider w-24">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {roles.map((role) => (
            <tr key={role.id} className="hover:bg-gray-50/50 transition-colors">
              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-800 text-sm">{role.name}</span>
                  <span className="text-xs text-gray-400 mt-0.5">
                    {role.permissions.includes('all') ? 'Acesso Total' : `${role.permissions.length} permissões`}
                  </span>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex flex-wrap gap-1.5">
                  {role.permissions.includes('all') ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700 border border-gray-200">FULL_ACCESS</span>
                  ) : (
                    <>
                      {role.permissions.slice(0, 3).map(p => (
                        <span key={p} className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700 border border-gray-200 uppercase tracking-tighter">
                          {p.replace('_', ' ')}
                        </span>
                      ))}
                      {role.permissions.length > 3 && (
                        <span className="text-[10px] font-bold text-gray-400 px-2 py-0.5">+{role.permissions.length - 3}</span>
                      )}
                    </>
                  )}
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEditRole(role)}
                    className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget({ id: role.id, name: role.name })}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Excluir"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500/20 focus:border-slate-500 transition-all"
        />
      </div>

      <div className="space-y-4">
        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Permissões de Acesso</label>

        {Array.from(new Set(ALL_PERMISSIONS.map(p => p.category))).map(category => (
          <div key={category} className="space-y-2">
            <h4 className="text-[10px] font-extrabold text-slate-600 uppercase tracking-tighter bg-gray-100 w-fit px-2 py-0.5 rounded">
              {category}
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {ALL_PERMISSIONS.filter(p => p.category === category).map(permission => (
                <div
                  key={permission.id}
                  onClick={() => togglePermission(permission.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedPermissions.includes(permission.id)
                      ? 'border-slate-300 bg-gray-100'
                      : 'border-gray-100 bg-gray-50/50 hover:border-gray-200'
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-700">{permission.label}</span>
                  {selectedPermissions.includes(permission.id)
                    ? <CheckCircle2 size={18} className="text-slate-700" />
                    : <Circle size={18} className="text-slate-300" />
                  }
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 rounded-xl mt-4 flex items-center justify-center gap-2 transition-all shadow-sm">
        {editingRole ? 'Salvar Alterações' : 'Criar Função'}
      </button>
    </div>
  </Modal>
</div>
  );
}
