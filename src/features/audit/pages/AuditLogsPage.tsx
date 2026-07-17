import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Input, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Navigate } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import { canAccessAdminModule } from '../../../lib/permissions';
import type { AuditLog, AuditLogFilters } from '../../../types/audit';
import { useAuth } from '../../auth/AuthContext';
import { useAuditLogs } from '../hooks/useAuditLogs';
import { useState } from 'react';

const actionOptions = [
  'report_export',
  'system_setting_update',
  'user_creation',
  'user_profile_created',
  'role_change',
  'user_activation',
  'user_deactivation',
  'password_change_flag_update',
  'voting_pin_generation',
  'candidate_added',
  'candidate_removed',
  'candidate_photo_upload',
  'voting_category_created',
  'voting_category_updated',
  'voting_category_cancelled',
  'attendance_marked',
  'attendance_voided',
  'employee_import',
  'employee_update',
].map((value) => ({ value, label: value.replaceAll('_', ' ') }));

const entityOptions = [
  'report',
  'event',
  'employee',
  'employee_import_batch',
  'attendance_record',
  'voting_category',
  'voter_credentials',
  'profile',
  'system_setting',
].map((value) => ({ value, label: value.replaceAll('_', ' ') }));

export function AuditLogsPage() {
  const { profile } = useAuth();
  const [filters, setFilters] = useState<AuditLogFilters>({ page: 1, pageSize: 10 });
  const logsQuery = useAuditLogs(filters);

  if (!canAccessAdminModule(profile?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  const columns: ColumnsType<AuditLog> = [
    {
      title: 'Time',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 190,
      render: (value: string) => formatManilaDateTime(value),
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      render: (value: string) => <Tag color="processing">{value.replaceAll('_', ' ').toUpperCase()}</Tag>,
    },
    {
      title: 'Entity',
      key: 'entity',
      render: (_, record) => (
        <div>
          <Typography.Text>{record.entity_type}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{record.entity_id ?? 'No entity ID'}</Typography.Text>
        </div>
      ),
    },
    {
      title: 'User',
      key: 'user',
      responsive: ['md'],
      render: (_, record) => record.user_name ?? record.user_id ?? 'System',
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      responsive: ['lg'],
      render: (value: string | null) => value ?? '-',
    },
    {
      title: 'User Agent',
      dataIndex: 'user_agent',
      key: 'user_agent',
      responsive: ['xl'],
      ellipsis: true,
      render: (value: string | null) => value ?? '-',
    },
  ];

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Audit Logs</Typography.Title>
          <Typography.Text type="secondary">Sensitive system actions and export activity</Typography.Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => void logsQuery.refetch()}>
          Refresh
        </Button>
      </div>

      <Card>
        <div className="table-toolbar audit-toolbar">
          <Input
            prefix={<SearchOutlined />}
            allowClear
            placeholder="Search action, entity, or user"
            value={filters.search}
            onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            allowClear
            placeholder="Action"
            value={filters.action}
            options={actionOptions}
            onChange={(value) => setFilters((current) => ({ ...current, action: value, page: 1 }))}
          />
          <Select
            allowClear
            placeholder="Entity"
            value={filters.entityType}
            options={entityOptions}
            onChange={(value) => setFilters((current) => ({ ...current, entityType: value, page: 1 }))}
          />
          <Space />
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={logsQuery.data?.data ?? []}
          loading={logsQuery.isLoading || logsQuery.isFetching}
          pagination={{
            current: filters.page,
            pageSize: filters.pageSize,
            total: logsQuery.data?.count ?? 0,
            showSizeChanger: true,
            onChange: (page, pageSize) => setFilters((current) => ({ ...current, page, pageSize })),
          }}
          scroll={{ x: 1000 }}
        />
      </Card>
    </section>
  );
}
