import React from 'react';
import { History } from 'lucide-react';
import CategoryFilesView from '../CategoryFilesView';
import type { CategoryData } from '../CategoryFilesView';

const category: CategoryData = {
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
};

const BackupFilesPage: React.FC = () => (
  <CategoryFilesView category={category} />
);

export default BackupFilesPage;
