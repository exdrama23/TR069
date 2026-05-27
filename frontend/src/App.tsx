import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/layout/Layout';
import { ToastProvider } from './hooks/ToastProvider';
import { AuthProvider, useAuth } from './hooks/useAuth';

// Pages
import DashboardPage from './pages/Dashboard/DashboardPage';
import LoginPage from './pages/Auth/LoginPage';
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

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<LoginPage />} />

              {/* Protected Core Routes */}
              <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/devices" element={<ProtectedRoute><DevicesPage /></ProtectedRoute>} />
              <Route path="/devices/:id" element={<ProtectedRoute><DeviceDetailPage /></ProtectedRoute>} />
              
              {/* Modules */}
              <Route path="/services" element={<ProtectedRoute><ServicesPage /></ProtectedRoute>} />
              <Route path="/services/Definicao" element={<ProtectedRoute><ServiceDefinitionPage /></ProtectedRoute>} />
              <Route path="/services/Instancias" element={<ProtectedRoute><ServiceInstancesPage /></ProtectedRoute>} />
              <Route path="/bulk-actions" element={<ProtectedRoute><BulkActionsPage /></ProtectedRoute>} />
              <Route path="/automations" element={<ProtectedRoute><AutomationsPage /></ProtectedRoute>} />
              
              {/* Management */}
              <Route path="/audit" element={<ProtectedRoute><AuditPage /></ProtectedRoute>} />
              <Route path="/users" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
              <Route path="/access-levels" element={<ProtectedRoute><AccessLevelsPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
              
              {/* Placeholders */}
              <Route path="/profiles" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
              <Route path="/map" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
              <Route path="/credentials" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
              <Route path="/files" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
              <Route path="/help" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
