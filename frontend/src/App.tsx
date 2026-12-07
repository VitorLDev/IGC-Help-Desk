import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { TicketList } from './pages/TicketList';
import { TicketDetail } from './pages/TicketDetail';
import { NewTicket } from './pages/NewTicket';
import { AdminUsers } from './pages/admin/Users';
import { AdminCategories } from './pages/admin/Categories';
import { AdminDepartments } from './pages/admin/Departments';
import { AdminRbac } from './pages/admin/Rbac';
import { AdminSettings } from './pages/admin/Settings';
import { AdminAudit } from './pages/admin/Audit';
import { Loading } from './components/ui';
import type { RoleName } from './types';

const ExecutiveDashboard = React.lazy(() =>
  import('./pages/ExecutiveDashboard').then(module => ({ default: module.ExecutiveDashboard }))
);

function PrivateRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: RoleName[] }) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();

  if (isLoading) {
    return <Loading text="Verificando acesso..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.some(role => hasRole(role))) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loading text="Carregando..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      
      <Route element={<MainLayout />}>
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/tickets" element={<PrivateRoute><TicketList /></PrivateRoute>} />
        <Route path="/tickets/new" element={<PrivateRoute><NewTicket /></PrivateRoute>} />
        <Route path="/tickets/all" element={<PrivateRoute allowedRoles={['SUPORTE', 'ADMINISTRADOR']}><TicketList /></PrivateRoute>} />
        <Route path="/tickets/:id" element={<PrivateRoute><TicketDetail /></PrivateRoute>} />
        <Route path="/reports" element={
          <PrivateRoute allowedRoles={['SUPORTE', 'ADMINISTRADOR']}>
            <React.Suspense fallback={<Loading text="Carregando dashboard..." />}>
              <ExecutiveDashboard />
            </React.Suspense>
          </PrivateRoute>
        } />

        <Route path="/admin" element={<PrivateRoute allowedRoles={['ADMINISTRADOR']}><Outlet /></PrivateRoute>}>
          <Route path="users" element={<AdminUsers />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="departments" element={<AdminDepartments />} />
          <Route path="rbac" element={<AdminRbac />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="audit" element={<AdminAudit />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}