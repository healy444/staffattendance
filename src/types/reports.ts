export interface EventAttendanceSummary {
  [key: string]: unknown;
  event_id: string;
  total_employees: number;
  total_eligible_employees: number;
  total_present: number;
  total_late: number;
  total_excused: number;
  total_absent: number;
  attendance_rate: number;
  attendance_sessions_count: number;
  attendance_encoders_count: number;
  last_attendance_recorded: string | null;
}

export interface EventAttendanceBranchSummary {
  [key: string]: unknown;
  bu_branch: string;
  total_eligible: number;
  present_count: number;
  late_count: number;
  excused_count: number;
  absent_count: number;
  attendance_rate: number;
}
