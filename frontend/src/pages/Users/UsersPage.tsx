import { useState } from 'react';
import { 
  Plus, 
  Mail, 
  Lock, 
  UserPlus, 
  Trash2, 
  Edit3
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { DeleteModal } from '../../components/common/DeleteModal';
import { tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName } from '../../types/globalStyles';

interface User {
  id: string;
  email: string;
  role: string;
  roleName: string;
  status: string;
}

interface Role {
  id: string;
  name: string;
}

export default function UsersPage() {
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const [users, setUsers] = useState<User[]>([
    { id: '1', email: 'admin@acesso.com.br', role: '1', roleName: 'Administrador', status: 'Ativo' },
    { id: '2', email: 'suporte@acesso.com.br', role: '2', roleName: 'Técnico N1', status: 'Ativo' },
  ]);

  const [roles] = useState<Role[]>([
    { id: '1', name: 'Administrador' },
    { id: '2', name: 'Técnico N1' },
  ]);

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const handleEditUser = (user: any) => {
    setEditingUser(user);
    setIsUserModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsUserModalOpen(false);
    setEditingUser(null);
  };

  return (
    <div className="space-y-6">
      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setUsers(prev => prev.filter(u => u.id !== deleteTarget.id));
            setDeleteTarget(null);
          }
        }}
        title="Excluir Usuário?"
        message={`O usuário "${deleteTarget?.email || ''}" será removido permanentemente. Esta ação não pode ser desfeita.`}
      />

      <Modal isOpen={isUserModalOpen} onClose={handleCloseModal} title={editingUser ? 'Editar Usuário' : 'Adicionar Novo Usuário'}>
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="email" 
                defaultValue={editingUser?.email || ''}
                placeholder="ex: nome@acesso.com.br"
                className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nível de Acesso</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select 
                defaultValue={editingUser?.role || ''}
                className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
              >
                <option value="" disabled>Selecione um nível de acesso</option>
                {roles.map(role => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button 
              onClick={handleCloseModal}
              className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 font-bold rounded-xl text-sm hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button className="flex-1 px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors">
              Salvar
            </button>
          </div>
        </div>
      </Modal>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 m-0">Gestão de Usuários</h1>
          <p className="text-slate-500 text-sm mt-1 font-medium">Cadastre e gerencie os usuários que possuem acesso ao sistema.</p>
        </div>
        <div className="p-6 flex items-center justify-between bg-white">
          
          
          <button 
            onClick={() => { setEditingUser(null); setIsUserModalOpen(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-600/20"
          >
            <UserPlus size={18} />
            Novo Usuário
          </button>
        </div>
      </div>

      <div className={tableContainerClassName}>
        <div className={tableWrapperClassName}>
          <table className={tableClassName}>
            <thead>
              <tr className={tableHeaderRowClassName}>
                <th className={tableHeaderCellClassName}>E-mail</th>
                <th className={tableHeaderCellClassName}>Nível de Acesso</th>
                <th className={tableHeaderCellClassName}>Status</th>
                <th className={`${tableHeaderCellClassName} text-right`}>Ações</th>
              </tr>
            </thead>
            <tbody className={tableBodyClassName}>
              {users.map((user) => (
                <tr key={user.id} className={tableRowClassName}>
                  <td className={`${tableCellClassName}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                        {user.email[0].toUpperCase()}
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{user.email}</span>
                    </div>
                  </td>
                  <td className={tableCellClassName}>
                    <span className="px-3 py-1 text-[11px] font-bold bg-blue-50 text-blue-600 rounded-full">{user.roleName}</span>
                  </td>
                  <td className={tableCellClassName}>
                    <span className="text-sm font-medium text-emerald-600 flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full inline-block" />
                      {user.status}
                    </span>
                  </td>
                  <td className={tableCellClassName}>
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEditUser(user)}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button 
                        onClick={() => setDeleteTarget(user)}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}