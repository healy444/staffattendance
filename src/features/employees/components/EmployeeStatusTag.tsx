import { Tag } from 'antd';
import type { EmployeeStatus } from '../../../types/employee';

const statusColor: Record<EmployeeStatus, string> = {
  active: 'success',
  inactive: 'default',
  archived: 'warning',
};

export function EmployeeStatusTag({ status }: { status: EmployeeStatus }) {
  return <Tag color={statusColor[status]}>{status.replaceAll('_', ' ').toUpperCase()}</Tag>;
}
