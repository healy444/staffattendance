import { Tag } from 'antd';
import type { EventStatus } from '../../../types/event';

const colors: Record<EventStatus, string> = {
  draft: 'default',
  scheduled: 'processing',
  attendance_open: 'success',
  attendance_closed: 'warning',
  voting_open: 'success',
  voting_closed: 'warning',
  completed: 'blue',
  cancelled: 'error',
  archived: 'default',
};

export function EventStatusTag({ status }: { status: EventStatus }) {
  return <Tag color={colors[status]}>{status.replaceAll('_', ' ').toUpperCase()}</Tag>;
}
