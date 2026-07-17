import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { queryKeys } from '../../../lib/queryKeys';
import type { AttendanceStatus } from '../../../types/attendance';
import { bestEffortAudit } from '../../audit/services/auditService';
import {
  cancelAttendanceSession,
  addAttendanceSessionAssignment,
  createAttendanceSession,
  getAttendanceSession,
  listAttendanceSessionAssignments,
  listAttendanceRecords,
  listAttendanceSessions,
  markEmployeeAttendance,
  removeAttendanceSessionAssignment,
  searchActiveEmployees,
  updateAttendanceSession,
  voidAttendanceRecord,
} from '../services/attendanceService';
import type { AttendanceSessionFormValues } from '../validation/attendanceSchemas';

export function useAttendanceSessions(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.attendance.sessions(eventId ?? ''),
    queryFn: () => listAttendanceSessions(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useAttendanceSession(sessionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.attendance.session(sessionId ?? ''),
    queryFn: () => getAttendanceSession(sessionId!),
    enabled: Boolean(sessionId),
  });
}

export function useAttendanceRecords(sessionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.attendance.records(sessionId ?? ''),
    queryFn: () => listAttendanceRecords(sessionId!),
    enabled: Boolean(sessionId),
  });
}

export function useAttendanceSessionAssignments(sessionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.attendance.assignments(sessionId ?? ''),
    queryFn: () => listAttendanceSessionAssignments(sessionId!),
    enabled: Boolean(sessionId),
  });
}

export function useEmployeeAttendanceSearch(sessionId: string | undefined, search: string) {
  return useQuery({
    queryKey: queryKeys.attendance.employeeSearch(sessionId ?? '', search),
    queryFn: () => searchActiveEmployees(search),
    enabled: Boolean(sessionId),
  });
}

export function useAttendanceSessionAssignmentMutations(sessionId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateAssignments = async () => {
    if (sessionId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.attendance.assignments(sessionId) });
    }
  };

  return {
    add: useMutation({
      mutationFn: ({ userId, assignedBy }: { userId: string; assignedBy: string }) =>
        addAttendanceSessionAssignment({ sessionId: sessionId!, userId, assignedBy }),
      onSuccess: async () => {
        message.success('User assigned to attendance session.');
        await invalidateAssignments();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to assign user.'),
    }),
    remove: useMutation({
      mutationFn: removeAttendanceSessionAssignment,
      onSuccess: async () => {
        message.success('Attendance session assignment removed.');
        await invalidateAssignments();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to remove assignment.'),
    }),
  };
}

export function useAttendanceSessionMutations(eventId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateSessions = async () => {
    if (eventId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.attendance.sessions(eventId) });
    }
  };

  return {
    create: useMutation({
      mutationFn: ({ userId, values }: { userId: string; values: AttendanceSessionFormValues }) =>
        createAttendanceSession(eventId!, userId, values),
      onSuccess: async () => {
        message.success('Attendance session created.');
        await invalidateSessions();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to create session.'),
    }),
    update: useMutation({
      mutationFn: ({ sessionId, values }: { sessionId: string; values: AttendanceSessionFormValues }) =>
        updateAttendanceSession(sessionId, values),
      onSuccess: async () => {
        message.success('Attendance session updated.');
        await invalidateSessions();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to update session.'),
    }),
    cancel: useMutation({
      mutationFn: cancelAttendanceSession,
      onSuccess: async () => {
        message.success('Attendance session cancelled.');
        await invalidateSessions();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to cancel session.'),
    }),
  };
}

export function useAttendanceRecordMutations(sessionId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateRecords = async () => {
    if (sessionId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.attendance.records(sessionId) });
    }
  };

  return {
    mark: useMutation({
      mutationFn: (input: { employeeId: string; status: AttendanceStatus; remarks?: string | null }) =>
        markEmployeeAttendance({ sessionId: sessionId!, ...input }),
      onSuccess: async (record) => {
        message.success('Attendance recorded.');
        void bestEffortAudit({
          action: 'attendance_marking',
          entityType: 'attendance_record',
          entityId: record.id,
          reason: 'Attendance marked.',
          newValues: {
            event_id: record.event_id,
            attendance_session_id: record.attendance_session_id,
            employee_id: record.employee_id,
            attendance_status: record.attendance_status,
          },
        });
        await invalidateRecords();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to record attendance.'),
    }),
    voidRecord: useMutation({
      mutationFn: ({ recordId, reason }: { recordId: string; reason: string }) => voidAttendanceRecord(recordId, reason),
      onSuccess: async (record, variables) => {
        message.success('Attendance record voided.');
        void bestEffortAudit({
          action: 'attendance_voiding',
          entityType: 'attendance_record',
          entityId: record.id,
          reason: variables.reason,
          newValues: {
            event_id: record.event_id,
            attendance_session_id: record.attendance_session_id,
            employee_id: record.employee_id,
            voided_at: record.voided_at,
          },
        });
        await invalidateRecords();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to void attendance record.'),
    }),
  };
}
