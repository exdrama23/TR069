import { BulkActionsManager } from './BulkActionsManager';
import CsvImportCard from './components/CsvImportCard';

const BulkActionsPage: React.FC = () => {
  return (
    <div className="flex flex-col gap-6">
      <CsvImportCard />
      <BulkActionsManager />
    </div>
  );
};

export default BulkActionsPage;
