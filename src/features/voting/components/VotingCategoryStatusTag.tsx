import { Tag } from 'antd';
import type { VotingCategoryStatus } from '../../../types/voting';

const statusColor: Record<VotingCategoryStatus, string> = {
  draft: 'default',
  scheduled: 'processing',
  open: 'success',
  closed: 'warning',
  cancelled: 'error',
};

export function VotingCategoryStatusTag({ status }: { status: VotingCategoryStatus }) {
  return <Tag color={statusColor[status]}>{status.replaceAll('_', ' ').toUpperCase()}</Tag>;
}
