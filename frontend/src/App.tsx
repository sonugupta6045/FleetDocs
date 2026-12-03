import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute, ProtectedRoute } from '@/components/auth/RouteGuards';
import { AppShell } from '@/components/layout/AppShell';
import { AuthProvider } from '@/lib/auth';
import { AccountInactivePage } from '@/pages/AccountInactivePage';
import { AlertsPage } from '@/pages/alerts/AlertsPage';
import { CompaniesListPage } from '@/pages/companies/CompaniesListPage';
import { CompanyDetailPage } from '@/pages/companies/CompanyDetailPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { DocumentDetailPage } from '@/pages/documents/DocumentDetailPage';
import { RenewDocumentPage } from '@/pages/documents/RenewDocumentPage';
import { DriverDetailPage } from '@/pages/drivers/DriverDetailPage';
import { DriversListPage } from '@/pages/drivers/DriversListPage';
import { LoginPage } from '@/pages/LoginPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SignupPage } from '@/pages/SignupPage';
import { AcceptInvitePage } from '@/pages/settings/AcceptInvitePage';
import { AlertScheduleSettingsPage } from '@/pages/settings/AlertScheduleSettingsPage';
import { AuditLogSettingsPage } from '@/pages/settings/AuditLogSettingsPage';
import { DocumentTypesSettingsPage } from '@/pages/settings/DocumentTypesSettingsPage';
import { SettingsLayout } from '@/pages/settings/SettingsLayout';
import { UsersSettingsPage } from '@/pages/settings/UsersSettingsPage';
import { NotFoundPage } from '@/pages/system/NotFoundPage';
import { AppErrorBoundary, ServerErrorPage } from '@/pages/system/ServerErrorPage';
import { VehicleDetailPage } from '@/pages/vehicles/VehicleDetailPage';
import { VehiclesListPage } from '@/pages/vehicles/VehiclesListPage';

const queryClient = new QueryClient();

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />
      <Route path="/account-inactive" element={<AccountInactivePage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/vehicles" element={<VehiclesListPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="/drivers" element={<DriversListPage />} />
          <Route path="/drivers/:id" element={<DriverDetailPage />} />
          <Route path="/companies" element={<CompaniesListPage />} />
          <Route path="/companies/:id" element={<CompanyDetailPage />} />
          <Route path="/documents/:id" element={<DocumentDetailPage />} />
          <Route path="/documents/:id/renew" element={<RenewDocumentPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/error" element={<ServerErrorPage />} />

          <Route element={<AdminRoute />}>
            <Route path="/settings" element={<SettingsLayout />}>
              <Route index element={<Navigate to="/settings/document-types" replace />} />
              <Route path="document-types" element={<DocumentTypesSettingsPage />} />
              <Route path="alert-schedule" element={<AlertScheduleSettingsPage />} />
              <Route path="users" element={<UsersSettingsPage />} />
              <Route path="audit-logs" element={<AuditLogSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}

export default App;
