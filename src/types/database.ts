import type { AppRole } from './auth';
import type { AuditLog } from './audit';
import type { AttendanceRecord, AttendanceSession, AttendanceSessionUserAssignment } from './attendance';
import type { EventEligibleBranch, EventRecord, EventUserAssignment } from './event';
import type { EventAttendanceBranchSummary, EventAttendanceSummary } from './reports';
import type { SystemSetting } from './settings';
import type {
  Employee,
  EmployeeImportBatch,
  EmployeeImportError,
  EmployeeVotingHistory,
} from './employee';
import type { VoteRecord, VotingCategory, VotingCategoryCandidate, VotingParticipation } from './voting';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          employee_id: string | null;
          full_name: string;
          email: string;
          role: AppRole;
          assigned_branch: string | null;
          is_active: boolean;
          must_change_password: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          employee_id?: string | null;
          full_name: string;
          email: string;
          role?: AppRole;
          assigned_branch?: string | null;
          is_active?: boolean;
          must_change_password?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      employees: {
        Row: Employee;
        Insert: {
          id?: string;
          id_number: string;
          name: string;
          position: string;
          bu_branch: string;
          employment_status?: string;
          status?: Employee['status'];
          imported_at?: string | null;
          import_batch_id?: string | null;
          archived_at?: string | null;
          archived_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['employees']['Insert']>;
        Relationships: [];
      };
      employee_import_batches: {
        Row: EmployeeImportBatch;
        Insert: {
          id?: string;
          file_name: string;
          file_size_bytes?: number;
          imported_by: string;
          total_rows?: number;
          imported_rows?: number;
          updated_rows?: number;
          skipped_rows?: number;
          invalid_rows?: number;
          failed_rows?: number;
          import_mode: EmployeeImportBatch['import_mode'];
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['employee_import_batches']['Insert']>;
        Relationships: [];
      };
      employee_import_errors: {
        Row: EmployeeImportError;
        Insert: {
          id?: string;
          batch_id: string;
          row_number: number;
          raw_data?: Record<string, unknown>;
          errors?: string[];
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['employee_import_errors']['Insert']>;
        Relationships: [];
      };
      attendance_records: {
        Row: AttendanceRecord;
        Insert: {
          id?: string;
          event_id: string;
          attendance_session_id: string;
          employee_id: string;
          attendance_status?: AttendanceRecord['attendance_status'];
          logged_by: string;
          logged_at?: string;
          source_device?: string | null;
          remarks?: string | null;
          created_at?: string;
          updated_at?: string;
          voided_at?: string | null;
          voided_by?: string | null;
          void_reason?: string | null;
        };
        Update: Partial<Database['public']['Tables']['attendance_records']['Insert']>;
        Relationships: [];
      };
      attendance_sessions: {
        Row: AttendanceSession;
        Insert: {
          id?: string;
          event_id: string;
          session_name: string;
          session_type?: string;
          opens_at: string;
          closes_at: string;
          status?: AttendanceSession['status'];
          allows_multiple_entries?: boolean;
          is_primary?: boolean;
          is_eligibility_session?: boolean;
          is_mandatory_for_presence?: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['attendance_sessions']['Insert']>;
        Relationships: [];
      };
      attendance_session_user_assignments: {
        Row: Omit<AttendanceSessionUserAssignment, 'profiles'>;
        Insert: {
          id?: string;
          attendance_session_id: string;
          user_id: string;
          assigned_by: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['attendance_session_user_assignments']['Insert']>;
        Relationships: [];
      };
      voting_participation: {
        Row: VotingParticipation & Partial<EmployeeVotingHistory>;
        Insert: {
          id?: string;
          event_id: string;
          voting_category_id: string;
          employee_id: string;
          voting_token?: string;
          completed_at?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['voting_participation']['Insert']>;
        Relationships: [];
      };
      voting_categories: {
        Row: VotingCategory;
        Insert: {
          id?: string;
          event_id: string;
          category_name: string;
          description?: string | null;
          category_type?: VotingCategory['category_type'];
          min_selections?: number;
          max_selections?: number;
          allow_self_voting?: boolean;
          results_visible_while_open?: boolean;
          opens_at: string;
          closes_at: string;
          status?: VotingCategory['status'];
          tie_breaking_rule?: VotingCategory['tie_breaking_rule'];
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['voting_categories']['Insert']>;
        Relationships: [];
      };
      voting_category_candidates: {
        Row: VotingCategoryCandidate;
        Insert: {
          id?: string;
          voting_category_id: string;
          employee_id: string;
          display_name?: string | null;
          candidate_number?: string | null;
          description?: string | null;
          photo_path?: string | null;
          sort_order?: number;
          is_active?: boolean;
          excluded_reason?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['voting_category_candidates']['Insert']>;
        Relationships: [];
      };
      votes: {
        Row: VoteRecord;
        Insert: {
          id?: string;
          voting_category_id: string;
          voting_participation_id: string;
          voting_token: string;
          candidate_id: string;
          is_valid?: boolean;
          invalidated_at?: string | null;
          invalidated_by?: string | null;
          invalidation_reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['votes']['Insert']>;
        Relationships: [];
      };
      audit_logs: {
        Row: AuditLog;
        Insert: {
          id?: string;
          user_id?: string | null;
          user_name?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          old_values?: Record<string, unknown> | null;
          new_values?: Record<string, unknown> | null;
          reason?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['audit_logs']['Insert']>;
        Relationships: [];
      };
      system_settings: {
        Row: SystemSetting;
        Insert: {
          key: string;
          value: unknown;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['system_settings']['Insert']>;
        Relationships: [];
      };
      events: {
        Row: EventRecord;
        Insert: {
          id?: string;
          event_code: string;
          title: string;
          description?: string | null;
          event_type: string;
          venue: string;
          event_date: string;
          starts_at: string;
          ends_at: string;
          attendance_opens_at?: string | null;
          attendance_closes_at?: string | null;
          voting_opens_at?: string | null;
          voting_closes_at?: string | null;
          status?: EventRecord['status'];
          presence_rule?: EventRecord['presence_rule'];
          created_by: string;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['events']['Insert']>;
        Relationships: [];
      };
      event_eligible_branches: {
        Row: EventEligibleBranch;
        Insert: {
          id?: string;
          event_id: string;
          bu_branch: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['event_eligible_branches']['Insert']>;
        Relationships: [];
      };
      event_user_assignments: {
        Row: Omit<EventUserAssignment, 'profiles'>;
        Insert: {
          id?: string;
          event_id: string;
          user_id: string;
          assigned_by: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['event_user_assignments']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      mark_employee_attendance: {
        Args: {
          p_attendance_session_id: string;
          p_employee_id: string;
          p_status?: AttendanceRecord['attendance_status'];
          p_remarks?: string | null;
          p_source_device?: string | null;
        };
        Returns: AttendanceRecord;
      };
      void_attendance_record: {
        Args: {
          p_attendance_record_id: string;
          p_reason: string;
        };
        Returns: AttendanceRecord;
      };
      get_event_attendance_summary: {
        Args: {
          p_event_id: string;
        };
        Returns: EventAttendanceSummary[];
      };
      get_event_attendance_by_branch: {
        Args: {
          p_event_id: string;
        };
        Returns: EventAttendanceBranchSummary[];
      };
      generate_event_voting_pins: {
        Args: {
          p_event_id: string;
          p_one_time?: boolean;
        };
        Returns: {
          employee_id: string;
          id_number: string;
          employee_name: string;
          voting_pin: string;
        }[];
      };
      verify_voter_access: {
        Args: {
          p_event_code: string;
          p_id_number: string;
          p_pin: string;
        };
        Returns: unknown;
      };
      submit_public_vote: {
        Args: {
          p_event_code: string;
          p_id_number: string;
          p_pin: string;
          p_voting_category_id: string;
          p_candidate_ids: string[];
        };
        Returns: unknown;
      };
      log_audit_event: {
        Args: {
          p_action: string;
          p_entity_type: string;
          p_entity_id?: string | null;
          p_old_values?: Record<string, unknown> | null;
          p_new_values?: Record<string, unknown> | null;
          p_reason?: string | null;
          p_user_agent?: string | null;
        };
        Returns: string;
      };
    };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: Record<string, never>;
  };
}
