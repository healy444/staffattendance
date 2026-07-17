import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import type { AuditLogFilters } from '../../../types/audit';
import { listAuditLogs } from '../services/auditService';

export function useAuditLogs(filters: AuditLogFilters) {
  return useQuery({
    queryKey: queryKeys.audit.list(filters),
    queryFn: () => listAuditLogs(filters),
  });
}
