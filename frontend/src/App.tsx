import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/layout/Layout';
import { ToastProvider } from './hooks/ToastProvider';

// Pages
import DashboardPage from './pages/Dashboard/DashboardPage';
import DevicesPage from './pages/Devices/DevicesPage';
import DeviceDetailPage from './pages/DeviceDetail/DeviceDetailPage';
import AuditPage from './pages/Audit/AuditPage';
import SettingsPage from './pages/Settings/SettingsPage';
import UsersPage from './pages/Users/UsersPage';
import AccessLevelsPage from './pages/AccessLevels/AccessLevelsPage';
import ServicesPage from './pages/Services/ServicesPage';
import ServiceDefinitionPage from './pages/Services/ServiceDefinitionPage';
import ServiceInstancesPage from './pages/Services/ServiceInstancesPage';
import BulkActionsPage from './pages/BulkActions/BulkActionsPage';
import AutomationsPage from './pages/Automations/AutomationsPage';
import ComingSoon from './components/common/ComingSoon';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              {/* Core Routes */}
              <Route path="/" element={<DashboardPage />} />
              <Route path="/devices" element={<DevicesPage />} />
              <Route path="/devices/:id" element={<DeviceDetailPage />} />
              
              {/* Modules */}
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/Definicao" element={<ServiceDefinitionPage />} />
              <Route path="/services/Instancias" element={<ServiceInstancesPage />} />
              <Route path="/bulk-actions" element={<BulkActionsPage />} />
              <Route path="/automations" element={<AutomationsPage />} />
              
              {/* Management */}
              <Route path="/audit" element={<AuditPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/access-levels" element={<AccessLevelsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              
              {/* Development / Placeholders */}
              <Route path="/profiles" element={<ComingSoon />} />
              <Route path="/map" element={<ComingSoon />} />
              <Route path="/credentials" element={<ComingSoon />} />
              <Route path="/files" element={<ComingSoon />} />
              <Route path="/help" element={<ComingSoon />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
