import type { EmployeeFilters } from '../types/employee';
import type { EventFilters } from '../types/event';
import type { AuditLogFilters } from '../types/audit';
import type { ProfileFilters } from '../types/auth';

export const queryKeys = {
  employees: {
    all: ['employees'] as const,
    lists: () => [...queryKeys.employees.all, 'list'] as const,
    list: (filters: EmployeeFilters) => [...queryKeys.employees.lists(), filters] as const,
    detail: (id: string) => [...queryKeys.employees.all, 'detail', id] as const,
    attendanceHistory: (id: string) => [...queryKeys.employees.detail(id), 'attendance-history'] as const,
    votingHistory: (id: string) => [...queryKeys.employees.detail(id), 'voting-history'] as const,
    options: () => [...queryKeys.employees.all, 'options'] as const,
  },
  imports: {
    all: ['imports'] as const,
    batches: () => [...queryKeys.imports.all, 'batches'] as const,
  },
  events: {
    all: ['events'] as const,
    lists: () => [...queryKeys.events.all, 'list'] as const,
    list: (filters: EventFilters) => [...queryKeys.events.lists(), filters] as const,
    detail: (id: string) => [...queryKeys.events.all, 'detail', id] as const,
    eligibleBranches: (id: string) => [...queryKeys.events.detail(id), 'eligible-branches'] as const,
    assignments: (id: string) => [...queryKeys.events.detail(id), 'assignments'] as const,
  },
  attendance: {
    all: ['attendance'] as const,
    sessions: (eventId: string) => [...queryKeys.attendance.all, 'sessions', eventId] as const,
    session: (sessionId: string) => [...queryKeys.attendance.all, 'session', sessionId] as const,
    records: (sessionId: string) => [...queryKeys.attendance.session(sessionId), 'records'] as const,
    assignments: (sessionId: string) => [...queryKeys.attendance.session(sessionId), 'assignments'] as const,
    employeeSearch: (sessionId: string, search: string) =>
      [...queryKeys.attendance.session(sessionId), 'employee-search', search] as const,
  },
  reports: {
    all: ['reports'] as const,
    attendanceSummary: (eventId: string) => [...queryKeys.reports.all, 'attendance-summary', eventId] as const,
    attendanceBranches: (eventId: string) => [...queryKeys.reports.all, 'attendance-branches', eventId] as const,
  },
  voting: {
    all: ['voting'] as const,
    categories: (eventId: string) => [...queryKeys.voting.all, 'categories', eventId] as const,
    candidates: (categoryId: string) => [...queryKeys.voting.all, 'candidates', categoryId] as const,
    presentEmployees: (eventId: string, search: string) =>
      [...queryKeys.voting.all, 'present-employees', eventId, search] as const,
    results: (eventId: string) => [...queryKeys.voting.all, 'results', eventId] as const,
  },
  audit: {
    all: ['audit'] as const,
    list: (filters: AuditLogFilters) => [...queryKeys.audit.all, 'list', filters] as const,
  },
  users: {
    all: ['users'] as const,
    list: (filters: ProfileFilters) => [...queryKeys.users.all, 'list', filters] as const,
  },
  settings: {
    all: ['settings'] as const,
  },
};
