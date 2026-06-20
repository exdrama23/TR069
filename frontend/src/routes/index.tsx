import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

// Pages
import DashboardPage from '../pages/Dashboard';
import { LoginPage } from '../pages/Auth';
import DevicesPage from '../pages/Devices';
import DeviceDetailPage from '../pages/DeviceDetail';
import AuditPage from '../pages/Audit';
import SettingsPage from '../pages/Settings';
import UsersPage from '../pages/Users';
import AccessLevelsPage from '../pages/AccessLevels';
import { 
  ServicesPage, 
  ServiceDefinitionPage, 
  ServiceInstancesPage 
} from '../pages/Services';
import BulkActionsPage from '../pages/BulkActions';
import AutomationsPage from '../pages/Automations';
import MapPage from '../pages/Map';
import CredentialsPage from '../pages/Credentials';
import FilesPage from '../pages/Files';
import FirmwarePage from '../pages/Firmware';
import ComingSoon from '../components/common/ComingSoon';

export const AppRoutes = () => {
  return (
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
      <Route path="/services/Instancias/:id" element={<ProtectedRoute><ServiceInstancesPage /></ProtectedRoute>} />
      <Route path="/bulk-actions" element={<ProtectedRoute><BulkActionsPage /></ProtectedRoute>} />
      <Route path="/automations" element={<ProtectedRoute><AutomationsPage /></ProtectedRoute>} />
      
      {/* Management */}
      <Route path="/audit" element={<ProtectedRoute><AuditPage /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
      <Route path="/access-levels" element={<ProtectedRoute><AccessLevelsPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      
      {/* Placeholders */}
      <Route path="/profiles" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
      <Route path="/map" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
      <Route path="/credentials" element={<ProtectedRoute><CredentialsPage /></ProtectedRoute>} />
      <Route path="/files" element={<ProtectedRoute><FilesPage /></ProtectedRoute>} />
      <Route path="/firmware" element={<ProtectedRoute><FirmwarePage /></ProtectedRoute>} />
      <Route path="/help" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
    </Routes>
  );
};
