export type EmployeeStatus = 'active' | 'inactive' | 'archived';
export type EmployeeImportMode = 'skip_duplicates' | 'update_existing' | 'new_only';

export interface Employee {
  [key: string]: unknown;
  id: string;
  id_number: string;
  name: string;
  position: string;
  bu_branch: string;
  employment_status: string;
  status: EmployeeStatus;
  imported_at: string | null;
  import_batch_id: string | null;
  archived_at: string | null;
  archived_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmployeeFilters {
  search?: string;
  buBranch?: string;
  position?: string;
  status?: EmployeeStatus | 'all';
  page?: number;
  pageSize?: number;
}

export interface EmployeeListResult {
  data: Employee[];
  count: number;
}

export interface EmployeeImportBatch {
  [key: string]: unknown;
  id: string;
  file_name: string;
  file_size_bytes: number;
  imported_by: string;
  total_rows: number;
  imported_rows: number;
  updated_rows: number;
  skipped_rows: number;
  invalid_rows: number;
  failed_rows: number;
  import_mode: EmployeeImportMode;
  created_at: string;
}

export interface EmployeeImportError {
  [key: string]: unknown;
  id: string;
  batch_id: string;
  row_number: number;
  raw_data: Record<string, unknown>;
  errors: string[];
  created_at: string;
}

export interface ParsedEmployeeRow {
  rowNumber: number;
  raw: Record<string, unknown>;
  idNumber: string;
  name: string;
  position: string;
  buBranch: string;
  errors: string[];
  warnings: string[];
  duplicateInFile: boolean;
  duplicateInDatabase: boolean;
}

export interface EmployeeImportSummary {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateInFile: number;
  duplicateInDatabase: number;
}

export interface EmployeeAttendanceHistory {
  [key: string]: unknown;
  id: string;
  event_id: string;
  attendance_session_id: string;
  employee_id: string;
  attendance_status: 'present' | 'late' | 'excused' | 'absent';
  logged_at: string;
  remarks: string | null;
  voided_at: string | null;
  events: {
    title: string;
    event_date: string;
    venue: string;
  } | null;
  attendance_sessions: {
    session_name: string;
  } | null;
}

export interface EmployeeVotingHistory {
  [key: string]: unknown;
  id: string;
  event_id: string;
  voting_category_id: string;
  employee_id: string;
  completed_at: string;
  events: {
    title: string;
    event_date: string;
  } | null;
  voting_categories: {
    category_name: string;
  } | null;
}
