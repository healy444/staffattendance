export interface AuditLog {
  [key: string]: unknown;
  id: string;
  user_id: string | null;
  user_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface AuditLogFilters {
  search?: string;
  action?: string;
  entityType?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogListResult {
  data: AuditLog[];
  count: number;
}
