import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/layout/Layout';
import { ToastProvider } from './hooks/ToastProvider';
import Dashboard from './pages/Dashboard';
import DevicesList from './pages/Devices';
import DeviceDetail from './pages/DeviceDetail';
import Audit from './pages/Audit';
import Settings from './pages/Settings';
import UsersPage from './pages/Users';
import AccessLevelsPage from './pages/AccessLevels';
import Services from './pages/Services';
import DefinicaoServico from './pages/Services/Definicao';
import InstanciasServico from './pages/Services/Instancias';
import AcoesEmMassa from './pages/BulkActions';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/devices" element={<DevicesList />} />
              <Route path="/devices/:id" element={<DeviceDetail />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/Definicao" element={<DefinicaoServico />} />
              <Route path="/services/Instancias" element={<InstanciasServico />} />
              <Route path="/bulk-actions" element={<AcoesEmMassa />} />
              <Route path="/audit" element={<Audit />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/access-levels" element={<AccessLevelsPage />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
