import React, { useState } from 'react';
import Folder from '../../components/common/Folder';
import { DeleteModal } from '../../components/common/DeleteModal';
import { 
  FileText, 
  Cpu, 
  Settings, 
  History, 
  Code, 
  Download, 
  Trash2, 
  Search, 
  ChevronRight,
  ShieldCheck,
  MoreVertical,
  Plus
} from 'lucide-react';

interface FileItem {
  id: string;
  name: string;
  size: string;
  date: string;
  version?: string;
  author: string;
}

interface Category {
  id: string;
  title: string;
  description: string;
  color: string;
  target: string;
  icon: React.ReactNode;
  files: FileItem[];
}

const FilesPage: React.FC = () => {
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ categoryId: string; fileId: string; fileName: string } | null>(null);

  const [categories, setCategories] = useState([
    {
      id: 'firmwares',
      title: 'Gestão de Firmwares',
      description: 'Arquivos .bin para atualização de ONUs e Roteadores.',
      color: '#5227FF',
      target: 'N3 (Engenharia)',
      icon: <Cpu size={16} />,
      files: [
        { id: 'f1', name: 'ZTE-F670L-V2.0.bin', size: '12.4 MB', date: '2024-05-15', version: '2.0.4', author: 'Eng_Silva' },
        { id: 'f2', name: 'HW-HG8245H-V3.bin', size: '8.9 MB', date: '2024-04-10', version: '3.1.2', author: 'Eng_Santos' },
        { id: 'f3', name: 'Nokia-G-140W-MD.bin', size: '15.2 MB', date: '2024-05-20', version: '1.0.0', author: 'Admin' },
      ]
    },
    {
      id: 'templates',
      title: 'Templates Base',
      description: 'Golden Configs - Configurações padrão do provedor.',
      color: '#FF9500',
      target: 'N2 e N3',
      icon: <Settings size={16} />,
      files: [
        { id: 't1', name: 'ZTE-Padrao-VLAN100.cfg', size: '4 KB', date: '2024-05-12', author: 'Admin' },
        { id: 't2', name: 'Huawei-Bridge-Common.cfg', size: '2 KB', date: '2024-05-10', author: 'NOC_Super' },
        { id: 't3', name: 'Nokia-Config-Voice.cfg', size: '5 KB', date: '2024-04-25', author: 'Eng_Silva' },
      ]
    },
    {
      id: 'backups',
      title: 'Backups de Clientes',
      description: 'Backups individuais de configurações de assinantes.',
      color: '#34C759',
      target: 'N1 (Suporte)',
      icon: <History size={16} />,
      files: [
        { id: 'b1', name: 'BK-ZTE-CLIENTE01.cfg', size: '6 KB', date: '2024-05-28', author: 'Suporte_01' },
        { id: 'b2', name: 'BK-HW-CLIENTE_GOLD.cfg', size: '7 KB', date: '2024-05-27', author: 'Suporte_02' },
        { id: 'b3', name: 'BK-ZTE-RESIDENCIAL.cfg', size: '6 KB', date: '2024-05-26', author: 'Auto_System' },
      ]
    },
    {
      id: 'scripts',
      title: 'Scripts de Provisionamento',
      description: 'Receitas de bolo (Presets) para automação TR-069.',
      color: '#FF2D55',
      target: 'Dev e N3',
      icon: <Code size={16} />,
      files: [
        { id: 's1', name: 'bootstrap_vlan.js', size: '12 KB', date: '2024-05-18', author: 'Dev_Main' },
        { id: 's2', name: 'wifi_channel_fix.js', size: '8 KB', date: '2024-05-15', author: 'Dev_Main' },
        { id: 's3', name: 'auth_pppoe_auto.js', size: '15 KB', date: '2024-05-22', author: 'NOC_Super' },
      ]
    },
    {
      id: 'reports',
      title: 'Relatórios e Logs',
      description: 'Exportações em massa e auditoria do sistema.',
      color: '#8E8E93',
      target: 'Coordenação',
      icon: <FileText size={16} />,
      files: [
        { id: 'r1', name: 'report_offline_20240528.csv', size: '450 KB', date: '2024-05-28', author: 'System' },
        { id: 'r2', name: 'audit_actions_may.xlsx', size: '1.2 MB', date: '2024-05-25', author: 'System' },
        { id: 'r3', name: 'onu_signal_levels.csv', size: '890 KB', date: '2024-05-27', author: 'System' },
      ]
    }
  ]);

  const activeCategory = categories.find(c => c.id === activeCategoryId);

  const filteredFiles = activeCategory?.files.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.author.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-8 pb-10">
      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setCategories(prev =>
              prev.map(cat =>
                cat.id === deleteTarget.categoryId
                  ? { ...cat, files: cat.files.filter(f => f.id !== deleteTarget.fileId) }
                  : cat
              )
            );
            setDeleteTarget(null);
          }
        }}
        title="Excluir Arquivo?"
        message={`O arquivo "${deleteTarget?.fileName || ''}" será removido permanentemente. Esta ação não pode ser desfeita.`}
      />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="text-orange-600" /> Repositório de Arquivos
          </h1>
          <p className="text-slate-500">Gestão centralizada de firmwares, templates e backups</p>
        </div>
        <button className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-orange-700 transition-colors shadow-sm font-bold text-xs uppercase">
          <Plus size={16} /> Novo Upload
        </button>
      </div>

      {/* Grid de Pastas Interativas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {categories.map((cat) => (
          <div 
            key={cat.id} 
            className="flex flex-col items-center space-y-4"
          >
            <Folder 
              color={cat.color} 
              size={1.2} 
              isOpen={activeCategoryId === cat.id}
              onClick={() => setActiveCategoryId(activeCategoryId === cat.id ? null : cat.id)}
              items={[
                <div key="1" className="text-[6px] text-slate-400 font-mono p-1">010101...</div>,
                <div key="2" className="text-[6px] text-slate-400 font-mono p-1">CONFIG_...</div>,
                <div key="3" className="text-[6px] text-slate-400 font-mono p-1">LOG_INF...</div>
              ]}
            />
            <div className="text-center">
              <h3 className="font-bold text-slate-800 text-sm">{cat.title}</h3>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{cat.target}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Visualizador da Pasta Ativa */}
      {activeCategory ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ borderLeft: `6px solid ${activeCategory.color}` }}>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 rounded-lg text-white" style={{ backgroundColor: activeCategory.color }}>
                  {activeCategory.icon}
                </div>
                <h2 className="text-xl font-bold text-slate-800">{activeCategory.title}</h2>
              </div>
              <p className="text-sm text-slate-500">{activeCategory.description}</p>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Buscar nesta pasta..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-64 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nome do Arquivo</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tamanho</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Versão</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Data de Modificação</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Autor</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFiles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      Nenhum arquivo encontrado nesta pasta.
                    </td>
                  </tr>
                ) : (
                  filteredFiles.map((file) => (
                    <tr key={file.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-100 rounded-lg text-slate-600 group-hover:bg-white group-hover:shadow-sm transition-all">
                            {activeCategory.id === 'firmwares' ? <Cpu size={18} /> : 
                             activeCategory.id === 'scripts' ? <Code size={18} /> : <FileText size={18} />}
                          </div>
                          <div>
                            <span className="font-bold text-slate-700 text-sm block">{file.name}</span>
                            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">
                              {file.name.split('.').pop()} file
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-500">{file.size}</td>
                      <td className="px-6 py-4">
                        {file.version ? (
                          <span className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                            v{file.version}
                          </span>
                        ) : (
                          <span className="text-slate-300">---</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-500">{file.date}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 uppercase">
                            {file.author[0]}
                          </div>
                          <span className="text-xs font-semibold text-slate-700">{file.author}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all" title="Baixar Arquivo">
                            <Download size={18} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget({ categoryId: activeCategory.id, fileId: file.id, fileName: file.name })}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Excluir"
                          >
                            <Trash2 size={18} />
                          </button>
                          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all">
                            <MoreVertical size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
            <div>Mostrando {filteredFiles.length} arquivos</div>
            <div className="flex items-center gap-2">
              <ChevronRight className="text-slate-300" size={14} /> 
              Espaço utilizado: {activeCategory.id === 'firmwares' ? '36.5 MB' : '45 KB'}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-200">
          <div className="p-6 bg-white rounded-full shadow-sm mb-4">
            <Search className="text-slate-300" size={40} />
          </div>
          <h3 className="text-lg font-bold text-slate-600">Selecione uma categoria acima</h3>
          <p className="text-slate-400 text-sm">Clique em uma pasta para gerenciar seus respectivos arquivos e configurações.</p>
        </div>
      )}
    </div>
  );
};

export default FilesPage;
