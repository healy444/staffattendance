export type AttendanceSessionStatus = 'draft' | 'scheduled' | 'open' | 'closed' | 'cancelled';
export type AttendanceStatus = 'present' | 'late' | 'excused' | 'absent';

export interface AttendanceSession {
  [key: string]: unknown;
  id: string;
  event_id: string;
  session_name: string;
  session_type: string;
  opens_at: string;
  closes_at: string;
  status: AttendanceSessionStatus;
  allows_multiple_entries: boolean;
  is_primary: boolean;
  is_eligibility_session: boolean;
  is_mandatory_for_presence: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  [key: string]: unknown;
  id: string;
  event_id: string;
  attendance_session_id: string;
  employee_id: string;
  attendance_status: AttendanceStatus;
  logged_by: string;
  logged_at: string;
  source_device: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  voided_at: string | null;
  voided_by: string | null;
  void_reason: string | null;
}

export interface AttendanceRecordWithEmployee extends AttendanceRecord {
  employees: {
    id_number: string;
    name: string;
    position: string;
    bu_branch: string;
  } | null;
  profiles: {
    full_name: string;
  } | null;
  attendance_sessions?: {
    session_name: string;
  } | null;
}

export interface AttendanceSessionUserAssignment {
  [key: string]: unknown;
  id: string;
  attendance_session_id: string;
  user_id: string;
  assigned_by: string;
  created_at: string;
  profiles: {
    full_name: string;
    email: string;
    role: string;
    assigned_branch: string | null;
  } | null;
}
