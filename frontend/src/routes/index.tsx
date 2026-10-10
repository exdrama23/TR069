import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { Layout } from '../shared/components/layout';

const DashboardPage = React.lazy(() => import('../modules/dashboard').then(m => ({ default: m.DashboardPage })));
const LoginPage = React.lazy(() => import('../modules/auth').then(m => ({ default: m.LoginPage })));
const StatusPage = React.lazy(() => import('../modules/status').then(m => ({ default: m.StatusPage })));
const AccessLevelsPage = React.lazy(() => import('../modules/auth').then(m => ({ default: m.AccessLevelsPage })));
const DevicesPage = React.lazy(() => import('../modules/cpe').then(m => ({ default: m.CpeListPage })));
const DeviceDetailPage = React.lazy(() => import('../modules/cpe').then(m => ({ default: m.CpeDetailPage })));
const AuditPage = React.lazy(() => import('../modules/audit').then(m => ({ default: m.AuditPage })));
const SettingsPage = React.lazy(() => import('../modules/settings').then(m => ({ default: m.SettingsPage })));
const UsersPage = React.lazy(() => import('../modules/user').then(m => ({ default: m.UsersPage })));
const ServicesPage = React.lazy(() => import('../modules/service').then(m => ({ default: m.ServicesPage })));
const ServiceDefinitionPage = React.lazy(() => import('../modules/service').then(m => ({ default: m.ServiceDefinitionPage })));
const ServiceInstancesPage = React.lazy(() => import('../modules/service').then(m => ({ default: m.ServiceInstancesPage })));
const BulkActionsPage = React.lazy(() => import('../modules/bulk-action').then(m => ({ default: m.BulkActionsPage })));
const AutomationsPage = React.lazy(() => import('../modules/automations').then(m => ({ default: m.AutomationsPage })));
const MapPage = React.lazy(() => import('../modules/map').then(m => ({ default: m.MapPage })));
const CredentialsPage = React.lazy(() => import('../modules/credential').then(m => ({ default: m.CredentialsPage })));
const FilesPage = React.lazy(() => import('../modules/file').then(m => ({ default: m.FilesPage })));
const FirmwarePage = React.lazy(() => import('../modules/firmware').then(m => ({ default: m.FirmwarePage })));
const BackupPage = React.lazy(() => import('../modules/backup').then(m => ({ default: m.BackupPage })));
const TemplatePage = React.lazy(() => import('../modules/template').then(m => ({ default: m.TemplatePage })));
const ProvisioningPage = React.lazy(() => import('../modules/provisioning').then(m => ({ default: m.ProvisioningPage })));
const FirmwareFilesPage = React.lazy(() => import('../modules/file').then(m => ({ default: m.FirmwareFilesPage })));
const TemplateFilesPage = React.lazy(() => import('../modules/file').then(m => ({ default: m.TemplateFilesPage })));
const BackupFilesPage = React.lazy(() => import('../modules/file').then(m => ({ default: m.BackupFilesPage })));
const ScriptFilesPage = React.lazy(() => import('../modules/file').then(m => ({ default: m.ScriptFilesPage })));
const ReportFilesPage = React.lazy(() => import('../modules/file').then(m => ({ default: m.ReportFilesPage })));
const ComingSoon = React.lazy(() => import('../shared/components/common').then(m => ({ default: m.ComingSoon })));

export const AppRoutes = () => {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="w-12 h-12 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div></div>}>
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/status" element={<StatusPage />} />

      {/* Protected Routes with Shared Layout (mounts ONCE) */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        {/* Core */}
        <Route index element={<DashboardPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="devices" element={<DevicesPage />} />
        <Route path="devices/:id" element={<DeviceDetailPage />} />
        
        {/* Modules */}
        <Route path="services" element={<ServicesPage />} />
        <Route path="services/Definicao" element={<ServiceDefinitionPage />} />
        <Route path="services/Instancias" element={<ServiceInstancesPage />} />
        <Route path="services/Instancias/:id" element={<ServiceInstancesPage />} />
        <Route path="bulk-actions" element={<BulkActionsPage />} />
        <Route path="automations" element={<AutomationsPage />} />
        
        {/* Management */}
        <Route path="audit" element={<AuditPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="access-levels" element={<AccessLevelsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        
        {/* Features */}
        <Route path="profiles" element={<ComingSoon />} />
        <Route path="map" element={<MapPage />} />
        <Route path="credentials" element={<CredentialsPage />} />
        <Route path="files" element={<FilesPage />} />
        <Route path="files/firmwares" element={<FirmwareFilesPage />} />
        <Route path="files/templates" element={<TemplateFilesPage />} />
        <Route path="files/backups" element={<BackupFilesPage />} />
        <Route path="files/scripts" element={<ScriptFilesPage />} />
        <Route path="files/reports" element={<ReportFilesPage />} />
        <Route path="firmware" element={<FirmwarePage />} />
        <Route path="backups" element={<BackupPage />} />
        <Route path="templates" element={<TemplatePage />} />
        <Route path="provisioning-presets" element={<ProvisioningPage />} />
        <Route path="help" element={<ComingSoon />} />
      </Route>
    </Routes>
    </Suspense>
  );
};
