import { supabase } from '../../../lib/supabase';
import type { AttendanceRecordWithEmployee, AttendanceSessionUserAssignment, AttendanceStatus } from '../../../types/attendance';
import type { Employee } from '../../../types/employee';
import type { AttendanceSessionFormValues } from '../validation/attendanceSchemas';

function sessionPayload(values: AttendanceSessionFormValues) {
  return {
    session_name: values.session_name,
    session_type: values.session_type,
    opens_at: values.opens_at.toISOString(),
    closes_at: values.closes_at.toISOString(),
    status: values.status,
    allows_multiple_entries: values.allows_multiple_entries,
    is_primary: values.is_primary,
    is_eligibility_session: values.is_eligibility_session,
    is_mandatory_for_presence: values.is_mandatory_for_presence,
  };
}

export async function listAttendanceSessions(eventId: string) {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('event_id', eventId)
    .order('opens_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function getAttendanceSession(sessionId: string) {
  const { data, error } = await supabase.from('attendance_sessions').select('*').eq('id', sessionId).single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function createAttendanceSession(eventId: string, userId: string, values: AttendanceSessionFormValues) {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .insert({ ...sessionPayload(values), event_id: eventId, created_by: userId })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateAttendanceSession(sessionId: string, values: AttendanceSessionFormValues) {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .update(sessionPayload(values))
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function cancelAttendanceSession(sessionId: string) {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .update({ status: 'cancelled' })
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function listAttendanceRecords(sessionId: string): Promise<AttendanceRecordWithEmployee[]> {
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
        profiles(full_name)
      `,
    )
    .eq('attendance_session_id', sessionId)
    .order('logged_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as AttendanceRecordWithEmployee[];
}

export async function searchActiveEmployees(search: string): Promise<Employee[]> {
  let query = supabase.from('employees').select('*').eq('status', 'active').order('name', { ascending: true }).limit(20);

  if (search.trim()) {
    const cleanSearch = search.trim().replaceAll('%', '\\%').replaceAll('_', '\\_');
    query = query.or(`name.ilike.%${cleanSearch}%,id_number.ilike.%${cleanSearch}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function markEmployeeAttendance(input: {
  sessionId: string;
  employeeId: string;
  status: AttendanceStatus;
  remarks?: string | null;
}) {
  const { data, error } = await supabase.rpc('mark_employee_attendance', {
    p_attendance_session_id: input.sessionId,
    p_employee_id: input.employeeId,
    p_status: input.status,
    p_remarks: input.remarks ?? null,
    p_source_device: window.navigator.userAgent,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function voidAttendanceRecord(recordId: string, reason: string) {
  const { data, error } = await supabase.rpc('void_attendance_record', {
    p_attendance_record_id: recordId,
    p_reason: reason,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function listAttendanceSessionAssignments(sessionId: string): Promise<AttendanceSessionUserAssignment[]> {
  const { data, error } = await supabase
    .from('attendance_session_user_assignments')
    .select(
      `
        *,
        profiles(full_name, email, role, assigned_branch)
      `,
    )
    .eq('attendance_session_id', sessionId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as AttendanceSessionUserAssignment[];
}

export async function addAttendanceSessionAssignment(input: { sessionId: string; userId: string; assignedBy: string }) {
  const { data, error } = await supabase
    .from('attendance_session_user_assignments')
    .insert({ attendance_session_id: input.sessionId, user_id: input.userId, assigned_by: input.assignedBy })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function removeAttendanceSessionAssignment(id: string) {
  const { error } = await supabase.from('attendance_session_user_assignments').delete().eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
