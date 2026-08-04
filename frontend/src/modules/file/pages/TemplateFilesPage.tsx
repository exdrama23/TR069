import React from 'react';
import { Settings } from 'lucide-react';
import CategoryFilesView from '../CategoryFilesView';
import type { CategoryData } from '../CategoryFilesView';

const category: CategoryData = {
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
};

const TemplateFilesPage: React.FC = () => (
  <CategoryFilesView category={category} />
);

export default TemplateFilesPage;
