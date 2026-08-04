import React from 'react';
import { Code } from 'lucide-react';
import CategoryFilesView from '../CategoryFilesView';
import type { CategoryData } from '../CategoryFilesView';

const category: CategoryData = {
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
};

const ScriptFilesPage: React.FC = () => (
  <CategoryFilesView category={category} />
);

export default ScriptFilesPage;
