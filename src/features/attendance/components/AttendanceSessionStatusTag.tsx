import { Tag } from 'antd';
import type { AttendanceSessionStatus } from '../../../types/attendance';

const colors: Record<AttendanceSessionStatus, string> = {
  draft: 'default',
  scheduled: 'processing',
  open: 'success',
  closed: 'warning',
  cancelled: 'error',
};

export function AttendanceSessionStatusTag({ status }: { status: AttendanceSessionStatus }) {
  return <Tag color={colors[status]}>{status.toUpperCase()}</Tag>;
}
