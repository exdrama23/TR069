import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { 
  Key, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  Shield, 
  Server, 
  Database, 
  Activity,
  AlertCircle
} from 'lucide-react';
import { DeleteModal } from '../../components/common/DeleteModal';
import { useToast } from '../../hooks/useToast';

interface Credential {
  _id: string;
  name: string;
  type: 'IXC' | 'ZABBIX' | 'GENIEACS' | 'SNMP' | 'OTHER';
  url?: string;
  username?: string;
  password?: string;
  token?: string;
  isActive: boolean;
}

const CredentialsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Credential | null>(null);
  const [formData, setFormData] = useState<Partial<Credential>>({
    name: '',
    type: 'OTHER',
    url: '',
    username: '',
    password: '',
    token: '',
    isActive: true
  });

  const { data: credentials, isLoading } = useQuery<Credential[]>({
    queryKey: ['credentials'],
    queryFn: async () => {
      const response = await api.get('/credentials');
      return response.data;
    }
  });

  const createMutation = useMutation({
    mutationFn: (newCred: Partial<Credential>) => api.post('/credentials', newCred),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credentials'] });
      addToast('success', 'Sucesso', 'Credencial criada com sucesso.');
      closeModal();
    }
  });

  const updateMutation = useMutation({
    mutationFn: (update: { id: string, data: Partial<Credential> }) => api.put(`/credentials/${update.id}`, update.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credentials'] });
      addToast('success', 'Sucesso', 'Credencial atualizada com sucesso.');
      closeModal();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/credentials/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credentials'] });
      addToast('success', 'Sucesso', 'Credencial removida.');
    }
  });

  const openModal = (cred?: Credential) => {
    if (cred) {
      setEditingId(cred._id);
      setFormData(cred);
    } else {
      setEditingId(null);
      setFormData({
        name: '',
        type: 'OTHER',
        url: '',
        username: '',
        password: '',
        token: '',
        isActive: true
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const systemServices = [
    { name: 'GenieACS NBI', status: 'Online', type: 'GENIEACS', url: 'http://genieacs:7557' },
    { name: 'IXC Soft API', status: 'Online', type: 'IXC', url: 'https://ixc.exemplo.com.br/webservice/v1' },
    { name: 'Zabbix API', status: 'Warning', type: 'ZABBIX', url: 'http://zabbix.local/api_jsonrpc.php' },
    { name: 'Redis Queue', status: 'Online', type: 'SYSTEM', url: 'redis:6379' },
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'GENIEACS': return <Activity className="text-blue-500" />;
      case 'IXC': return <Database className="text-purple-500" />;
      case 'ZABBIX': return <Server className="text-orange-500" />;
      default: return <Key className="text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Shield className="text-orange-600" /> Gerenciamento de Credenciais
          </h1>
          <p className="text-slate-500">Configure as conexões com serviços externos e containers do sistema</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-orange-700 transition-colors shadow-sm"
        >
          <Plus size={18} /> Nova Credencial
        </button>
      </div>

      {/* Containers do Sistema */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {systemServices.map((service) => (
          <div key={service.name} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-orange-200 transition-colors group">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-slate-50 rounded-lg group-hover:bg-orange-50 transition-colors">
                {getTypeIcon(service.type)}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                service.status === 'Online' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
              }`}>
                {service.status}
              </span>
            </div>
            <h3 className="font-bold text-slate-800 text-sm">{service.name}</h3>
            <p className="text-xs text-slate-500 truncate mt-1">{service.url}</p>
            <div className="mt-3 flex justify-end">
              <button className="text-[10px] font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1">
                <Edit2 size={12} /> CONFIGURAR
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Tabela de Credenciais */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="font-bold text-slate-800 text-sm">Credenciais de Terceiros / Outros</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tipo</th>
                <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">URL / Endpoint</th>
                <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">Carregando credenciais...</td></tr>
              ) : credentials?.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">Nenhuma credencial cadastrada.</td></tr>
              ) : credentials?.map((cred) => (
                <tr key={cred._id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
                        {getTypeIcon(cred.type)}
                      </div>
                      <span className="font-semibold text-slate-700 text-sm">{cred.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                      {cred.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500 font-mono">{cred.url || '---'}</td>
                  <td className="px-6 py-4">
                    <span className={`w-2 h-2 rounded-full inline-block ${cred.isActive ? 'bg-green-500' : 'bg-slate-300'}`}></span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => openModal(cred)}
                        className="p-1.5 text-slate-400 hover:text-orange-600 transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => setDeleteTarget(cred)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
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

      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget._id);
            setDeleteTarget(null);
          }
        }}
        title="Excluir Credencial?"
        message={`A credencial "${deleteTarget?.name || ''}" será removida permanentemente. Esta ação não pode ser desfeita.`}
        isDeleting={deleteMutation.isPending}
      />
      {/* Modal de Cadastro/Edição */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800">{editingId ? 'Editar Credencial' : 'Nova Credencial'}</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Nome da Conexão</label>
                  <input 
                    type="text" 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Ex: API Produção"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Tipo de Serviço</label>
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    <option value="GENIEACS">GenieACS</option>
                    <option value="IXC">IXC Soft</option>
                    <option value="ZABBIX">Zabbix</option>
                    <option value="SNMP">SNMP Community</option>
                    <option value="OTHER">Outro</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Status</label>
                  <div className="flex items-center gap-2 mt-2">
                    <input 
                      type="checkbox" 
                      checked={formData.isActive}
                      onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                      className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                    />
                    <span className="text-xs text-slate-600">Ativo</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">URL / Endpoint</label>
                <input 
                  type="text" 
                  value={formData.url}
                  onChange={(e) => setFormData({...formData, url: e.target.value})}
                  placeholder="https://api.exemplo.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Usuário</label>
                  <input 
                    type="text" 
                    value={formData.username}
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Senha</label>
                  <input 
                    type="password" 
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Token de Autenticação (Opcional)</label>
                <textarea 
                  value={formData.token}
                  onChange={(e) => setFormData({...formData, token: e.target.value})}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none font-mono"
                ></textarea>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  CANCELAR
                </button>
                <button 
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg font-bold text-xs hover:bg-orange-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {editingId ? 'SALVAR ALTERAÇÕES' : 'CRIAR CREDENCIAL'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CredentialsPage;
