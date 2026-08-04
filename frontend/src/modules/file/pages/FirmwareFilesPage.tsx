import React from 'react';
import { Cpu } from 'lucide-react';
import CategoryFilesView from '../CategoryFilesView';
import type { CategoryData } from '../CategoryFilesView';

const category: CategoryData = {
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
};

const FirmwareFilesPage: React.FC = () => (
  <CategoryFilesView category={category} />
);

export default FirmwareFilesPage;
