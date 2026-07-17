import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { AuditLogsPage } from '../features/audit/pages/AuditLogsPage';
import { AttendanceLoggingPage } from '../features/attendance/pages/AttendanceLoggingPage';
import { AttendanceSessionsPage } from '../features/attendance/pages/AttendanceSessionsPage';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage';
import { AttendanceDashboardPage } from '../features/dashboards/pages/AttendanceDashboardPage';
import { EmployeeDetailPage } from '../features/employees/pages/EmployeeDetailPage';
import { EmployeeImportPage } from '../features/employees/pages/EmployeeImportPage';
import { EmployeesPage } from '../features/employees/pages/EmployeesPage';
import { EventCreatePage } from '../features/events/pages/EventCreatePage';
import { EventDetailPage } from '../features/events/pages/EventDetailPage';
import { EventEditPage } from '../features/events/pages/EventEditPage';
import { EventsPage } from '../features/events/pages/EventsPage';
import { EventReportsPage } from '../features/reports/pages/EventReportsPage';
import { SettingsPage } from '../features/settings/pages/SettingsPage';
import { UsersPage } from '../features/users/pages/UsersPage';
import { VoteVerifyPage } from '../features/voting/pages/VoteVerifyPage';
import { VotingCategoriesPage } from '../features/voting/pages/VotingCategoriesPage';
import { VotingResultsPage } from '../features/voting/pages/VotingResultsPage';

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
          { path: '/employees', element: <EmployeesPage /> },
          { path: '/employees/import', element: <EmployeeImportPage /> },
          { path: '/employees/:employeeId', element: <EmployeeDetailPage /> },
          { path: '/events', element: <EventsPage /> },
          { path: '/events/create', element: <EventCreatePage /> },
          { path: '/events/:eventId', element: <EventDetailPage /> },
          { path: '/events/:eventId/edit', element: <EventEditPage /> },
          { path: '/events/:eventId/attendance', element: <AttendanceSessionsPage /> },
          { path: '/events/:eventId/attendance/:sessionId', element: <AttendanceLoggingPage /> },
          { path: '/events/:eventId/voting', element: <VotingCategoriesPage /> },
          { path: '/events/:eventId/voting/categories', element: <VotingCategoriesPage /> },
          { path: '/events/:eventId/voting/results', element: <VotingResultsPage /> },
          { path: '/events/:eventId/reports', element: <EventReportsPage /> },
          { path: '/users', element: <UsersPage /> },
          { path: '/audit-logs', element: <AuditLogsPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
]);
