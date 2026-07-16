import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage';
import { AttendanceDashboardPage } from '../features/dashboards/pages/AttendanceDashboardPage';
import { ModulePage } from '../features/shared/ModulePage';
import { VoteVerifyPage } from '../features/voting/pages/VoteVerifyPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },
  {
    path: '/vote/:eventCode',
    element: <VoteVerifyPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <AttendanceDashboardPage /> },
          { path: '/employees', element: <ModulePage moduleName="Employee Masterlist" /> },
          { path: '/employees/import', element: <ModulePage moduleName="Excel Employee Import" /> },
          { path: '/employees/:employeeId', element: <ModulePage moduleName="Employee Profile" /> },
          { path: '/events', element: <ModulePage moduleName="Event Management" /> },
          { path: '/events/create', element: <ModulePage moduleName="Create Event" /> },
          { path: '/events/:eventId', element: <ModulePage moduleName="Event Details" /> },
          { path: '/events/:eventId/edit', element: <ModulePage moduleName="Edit Event" /> },
          { path: '/events/:eventId/attendance', element: <ModulePage moduleName="Attendance Sessions" /> },
          { path: '/events/:eventId/attendance/:sessionId', element: <ModulePage moduleName="Attendance Logging" /> },
          { path: '/events/:eventId/voting', element: <ModulePage moduleName="Event Voting" /> },
          { path: '/events/:eventId/voting/categories', element: <ModulePage moduleName="Voting Categories" /> },
          { path: '/events/:eventId/voting/results', element: <ModulePage moduleName="Voting Results" /> },
          { path: '/events/:eventId/reports', element: <ModulePage moduleName="Event Reports" /> },
          { path: '/users', element: <ModulePage moduleName="User Management" requiredRole="super_admin" /> },
          { path: '/audit-logs', element: <ModulePage moduleName="Audit Logs" /> },
          { path: '/settings', element: <ModulePage moduleName="System Settings" requiredRole="super_admin" /> },
        ],
      },
    ],
  },
]);
