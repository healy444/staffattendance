export type EventStatus =
  | 'draft'
  | 'scheduled'
  | 'attendance_open'
  | 'attendance_closed'
  | 'voting_open'
  | 'voting_closed'
  | 'completed'
  | 'cancelled'
  | 'archived';

export type EventPresenceRule = 'primary_session' | 'any_eligibility_session' | 'all_mandatory_sessions';

export interface EventRecord {
  [key: string]: unknown;
  id: string;
  event_code: string;
  title: string;
  description: string | null;
  event_type: string;
  venue: string;
  event_date: string;
  starts_at: string;
  ends_at: string;
  attendance_opens_at: string | null;
  attendance_closes_at: string | null;
  voting_opens_at: string | null;
  voting_closes_at: string | null;
  status: EventStatus;
  presence_rule: EventPresenceRule;
  created_by: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventFilters {
  search?: string;
  status?: EventStatus | 'all';
  page?: number;
  pageSize?: number;
}

export interface EventListResult {
  data: EventRecord[];
  count: number;
}

export interface EventEligibleBranch {
  [key: string]: unknown;
  id: string;
  event_id: string;
  bu_branch: string;
  created_at: string;
}

export interface EventUserAssignment {
  [key: string]: unknown;
  id: string;
  event_id: string;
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
