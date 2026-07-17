import { supabase } from '../../../lib/supabase';
import type { AttendanceRecordWithEmployee } from '../../../types/attendance';
import type { EventAttendanceBranchSummary, EventAttendanceSummary } from '../../../types/reports';

export async function getEventAttendanceSummary(eventId: string): Promise<EventAttendanceSummary> {
  const { data, error } = await supabase.rpc('get_event_attendance_summary', { p_event_id: eventId });

  if (error) {
    throw new Error(error.message);
  }

  return data?.[0] ?? {
    event_id: eventId,
    total_employees: 0,
    total_eligible_employees: 0,
    total_present: 0,
    total_late: 0,
    total_excused: 0,
    total_absent: 0,
    attendance_rate: 0,
    attendance_sessions_count: 0,
    attendance_encoders_count: 0,
    last_attendance_recorded: null,
  };
}

export async function getEventAttendanceByBranch(eventId: string): Promise<EventAttendanceBranchSummary[]> {
  const { data, error } = await supabase.rpc('get_event_attendance_by_branch', { p_event_id: eventId });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function listEventAttendanceRecords(eventId: string): Promise<AttendanceRecordWithEmployee[]> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select(
      `
        id,
        event_id,
        attendance_session_id,
        employee_id,
        attendance_status,
        logged_by,
        logged_at,
        source_device,
        remarks,
        created_at,
        updated_at,
        voided_at,
        voided_by,
        void_reason,
        employees(id_number, name, position, bu_branch),
        profiles(full_name),
        attendance_sessions(session_name)
      `,
    )
    .eq('event_id', eventId)
    .order('logged_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as AttendanceRecordWithEmployee[];
}
