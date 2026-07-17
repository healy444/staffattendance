import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import {
  getEventAttendanceByBranch,
  getEventAttendanceSummary,
  listEventAttendanceRecords,
} from '../services/reportService';

export function useEventAttendanceSummary(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.attendanceSummary(eventId ?? ''),
    queryFn: () => getEventAttendanceSummary(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useEventAttendanceByBranch(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.attendanceBranches(eventId ?? ''),
    queryFn: () => getEventAttendanceByBranch(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useEventAttendanceReportRecords(eventId: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.reports.attendanceSummary(eventId ?? ''), 'records'],
    queryFn: () => listEventAttendanceRecords(eventId!),
    enabled: Boolean(eventId),
  });
}
