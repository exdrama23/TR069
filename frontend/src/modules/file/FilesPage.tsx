import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Folder } from '../../shared';
import {
  FileText,
  Cpu,
  Settings,
  History,
  Code,
  ShieldCheck,
  Plus
} from 'lucide-react';

const categories = [
  { id: 'firmwares', title: 'Gestão de Firmwares', description: 'Arquivos .bin para atualização de ONUs e Roteadores.', color: '#5227FF', target: 'N3 (Engenharia)', icon: <Cpu size={16} /> },
  { id: 'templates', title: 'Templates Base', description: 'Golden Configs - Configurações padrão do provedor.', color: '#FF9500', target: 'N2 e N3', icon: <Settings size={16} /> },
  { id: 'backups', title: 'Backups de Clientes', description: 'Backups individuais de configurações de assinantes.', color: '#34C759', target: 'N1 (Suporte)', icon: <History size={16} /> },
  { id: 'scripts', title: 'Scripts de Provisionamento', description: 'Receitas de bolo (Presets) para automação TR-069.', color: '#FF2D55', target: 'Dev e N3', icon: <Code size={16} /> },
  { id: 'reports', title: 'Relatórios e Logs', description: 'Exportações em massa e auditoria do sistema.', color: '#8E8E93', target: 'Coordenação', icon: <FileText size={16} /> },
];

const FilesPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-8 pb-10">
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col items-center space-y-4"
          >
            <Folder
              color={cat.color}
              size={1.2}
              isOpen={false}
              onClick={() => { navigate(`/files/${cat.id}`); }}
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
    </div>
  );
};

export default FilesPage;
