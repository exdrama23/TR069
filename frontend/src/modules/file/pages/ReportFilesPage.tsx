import React from 'react';
import { FileText } from 'lucide-react';
import CategoryFilesView from '../CategoryFilesView';
import type { CategoryData } from '../CategoryFilesView';

const category: CategoryData = {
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
};

const ReportFilesPage: React.FC = () => (
  <CategoryFilesView category={category} />
);

export default ReportFilesPage;
