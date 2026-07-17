import { supabase } from '../../../lib/supabase';
import type { AuditLogFilters, AuditLogListResult } from '../../../types/audit';

export async function listAuditLogs(filters: AuditLogFilters): Promise<AuditLogListResult> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('audit_logs').select('*', { count: 'exact' });

  if (filters.search?.trim()) {
    const search = filters.search.trim().replaceAll('%', '\\%').replaceAll('_', '\\_');
    query = query.or(`action.ilike.%${search}%,entity_type.ilike.%${search}%,user_name.ilike.%${search}%`);
  }

  if (filters.action) {
    query = query.eq('action', filters.action);
  }

  if (filters.entityType) {
    query = query.eq('entity_type', filters.entityType);
  }

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return { data: data ?? [], count: count ?? 0 };
}

export async function logAuditEvent(input: {
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
}) {
  const { error } = await supabase.rpc('log_audit_event', {
    p_action: input.action,
    p_entity_type: input.entityType,
    p_entity_id: input.entityId ?? null,
    p_old_values: input.oldValues ?? null,
    p_new_values: input.newValues ?? null,
    p_reason: input.reason ?? null,
    p_user_agent: window.navigator.userAgent,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function bestEffortAudit(input: Parameters<typeof logAuditEvent>[0]) {
  try {
    await logAuditEvent(input);
  } catch (error) {
    console.warn('Audit logging failed.', error);
  }
}
