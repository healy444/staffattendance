import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Empty, Space, Table, Tabs, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { EmployeeAttendanceHistory, EmployeeVotingHistory } from '../../../types/employee';
import { EmployeeFormDrawer } from '../components/EmployeeFormDrawer';
import { EmployeeStatusTag } from '../components/EmployeeStatusTag';
import {
  useEmployeeAttendanceHistory,
  useEmployeeDetail,
  useEmployeeMutations,
  useEmployeeVotingHistory,
} from '../hooks/useEmployees';
import type { EmployeeFormValues } from '../validation/employeeSchemas';

export function EmployeeDetailPage() {
  const { employeeId } = useParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const employeeQuery = useEmployeeDetail(employeeId);
  const attendanceQuery = useEmployeeAttendanceHistory(employeeId);
  const votingQuery = useEmployeeVotingHistory(employeeId);
  const mutations = useEmployeeMutations();
  const employee = employeeQuery.data ?? null;

  const submitEmployee = (values: EmployeeFormValues) => {
    if (!employee) return;
    mutations.update.mutate(
      { id: employee.id, values },
      {
        onSuccess: () => setDrawerOpen(false),
      },
    );
  };

  const attendanceColumns: ColumnsType<EmployeeAttendanceHistory> = [
    {
      title: 'Event',
      key: 'event',
      render: (_, row) => row.events?.title ?? 'Unknown event',
    },
    {
      title: 'Session',
      key: 'session',
      render: (_, row) => row.attendance_sessions?.session_name ?? 'General Attendance',
    },
    {
      title: 'Status',
      dataIndex: 'attendance_status',
      key: 'attendance_status',
      render: (status: string, row) => (
        <Space>
          <Tag color={status === 'present' || status === 'late' ? 'success' : 'default'}>{status.toUpperCase()}</Tag>
          {row.voided_at ? <Tag color="error">VOIDED</Tag> : null}
        </Space>
      ),
    },
    {
      title: 'Logged At',
      dataIndex: 'logged_at',
      key: 'logged_at',
      render: (value: string) => formatManilaDateTime(value),
    },
    {
      title: 'Remarks',
      dataIndex: 'remarks',
      key: 'remarks',
      responsive: ['lg'],
    },
  ];

  const votingColumns: ColumnsType<EmployeeVotingHistory> = [
    {
      title: 'Event',
      key: 'event',
      render: (_, row) => row.events?.title ?? 'Unknown event',
    },
    {
      title: 'Category',
      key: 'category',
      render: (_, row) => row.voting_categories?.category_name ?? 'Unknown category',
    },
    {
      title: 'Completed At',
      dataIndex: 'completed_at',
      key: 'completed_at',
      render: (value: string) => formatManilaDateTime(value),
    },
  ];

  if (employeeQuery.isLoading) {
    return <Card loading />;
  }

  if (!employee) {
    return (
      <Card>
        <Empty description="Employee not found" />
      </Card>
    );
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{employee.name}</Typography.Title>
          <Space wrap>
            <Typography.Text type="secondary">{employee.id_number}</Typography.Text>
            <EmployeeStatusTag status={employee.status} />
          </Space>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />}>
            <Link to="/employees">Back</Link>
          </Button>
          <Button type="primary" icon={<EditOutlined />} onClick={() => setDrawerOpen(true)}>
            Edit Employee
          </Button>
        </Space>
      </div>

      <Card>
        <Descriptions bordered column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="ID Number">{employee.id_number}</Descriptions.Item>
          <Descriptions.Item label="Name">{employee.name}</Descriptions.Item>
          <Descriptions.Item label="Position">{employee.position}</Descriptions.Item>
          <Descriptions.Item label="BU Branch">{employee.bu_branch}</Descriptions.Item>
          <Descriptions.Item label="Employment Status">{employee.employment_status}</Descriptions.Item>
          <Descriptions.Item label="Record Status">
            <EmployeeStatusTag status={employee.status} />
          </Descriptions.Item>
          <Descriptions.Item label="Created">{formatManilaDateTime(employee.created_at)}</Descriptions.Item>
          <Descriptions.Item label="Updated">{formatManilaDateTime(employee.updated_at)}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card className="content-panel">
        <Tabs
          items={[
            {
              key: 'attendance',
              label: 'Attendance History',
              children: (
                <Table
                  rowKey="id"
                  columns={attendanceColumns}
                  dataSource={attendanceQuery.data ?? []}
                  loading={attendanceQuery.isLoading || attendanceQuery.isFetching}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 900 }}
                />
              ),
            },
            {
              key: 'voting',
              label: 'Voting Participation',
              children: (
                <Table
                  rowKey="id"
                  columns={votingColumns}
                  dataSource={votingQuery.data ?? []}
                  loading={votingQuery.isLoading || votingQuery.isFetching}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 720 }}
                />
              ),
            },
          ]}
        />
      </Card>

      <EmployeeFormDrawer
        open={drawerOpen}
        employee={employee}
        submitting={mutations.update.isPending}
        onClose={() => setDrawerOpen(false)}
        onSubmit={submitEmployee}
      />
    </section>
  );
}
