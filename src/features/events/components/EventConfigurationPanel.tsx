import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Popconfirm, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import type { EventEligibleBranch, EventUserAssignment } from '../../../types/event';
import type { ProfileFilters } from '../../../types/auth';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { useEmployeeOptions } from '../../employees/hooks/useEmployees';
import { useProfiles } from '../../users/hooks/useUsers';
import {
  useEventConfigurationMutations,
  useEventEligibleBranches,
  useEventUserAssignments,
} from '../hooks/useEvents';

export function EventConfigurationPanel({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>();
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>();
  const branchQuery = useEventEligibleBranches(eventId);
  const assignmentsQuery = useEventUserAssignments(eventId);
  const optionsQuery = useEmployeeOptions();
  const userFilters = useMemo<ProfileFilters>(
    () => ({ page: 1, pageSize: 30, search: userSearch || undefined, role: 'all', active: 'active' }),
    [userSearch],
  );
  const usersQuery = useProfiles(userFilters);
  const mutations = useEventConfigurationMutations(eventId);

  const configuredBranches = new Set((branchQuery.data ?? []).map((branch) => branch.bu_branch));
  const branchOptions = (optionsQuery.data?.branches ?? [])
    .filter((branch) => !configuredBranches.has(branch))
    .map((branch) => ({ value: branch, label: branch }));
  const assignedUsers = new Set((assignmentsQuery.data ?? []).map((assignment) => assignment.user_id));
  const userOptions = (usersQuery.data?.data ?? [])
    .filter((profile) => !assignedUsers.has(profile.id))
    .map((profile) => ({ value: profile.id, label: `${profile.full_name} (${profile.role.replaceAll('_', ' ')})` }));

  const addBranch = () => {
    if (!selectedBranch) return;
    mutations.addBranch.mutate(selectedBranch, {
      onSuccess: () => {
        void bestEffortAudit({
          action: 'event_branch_restriction_update',
          entityType: 'event',
          entityId: eventId,
          reason: 'Eligible event branch added.',
          newValues: { bu_branch: selectedBranch },
        });
        setSelectedBranch(undefined);
      },
    });
  };

  const removeBranch = (branch: EventEligibleBranch) => {
    mutations.removeBranch.mutate(branch.id, {
      onSuccess: () => {
        void bestEffortAudit({
          action: 'event_branch_restriction_update',
          entityType: 'event',
          entityId: eventId,
          reason: 'Eligible event branch removed.',
          oldValues: { bu_branch: branch.bu_branch },
        });
      },
    });
  };

  const addAssignment = () => {
    if (!selectedUserId || !user?.id) return;
    mutations.addAssignment.mutate(
      { userId: selectedUserId, assignedBy: user.id },
      {
        onSuccess: () => {
          void bestEffortAudit({
            action: 'event_user_assignment_update',
            entityType: 'event',
            entityId: eventId,
            reason: 'User assigned to event.',
            newValues: { user_id: selectedUserId },
          });
          setSelectedUserId(undefined);
        },
      },
    );
  };

  const removeAssignment = (assignment: EventUserAssignment) => {
    mutations.removeAssignment.mutate(assignment.id, {
      onSuccess: () => {
        void bestEffortAudit({
          action: 'event_user_assignment_update',
          entityType: 'event',
          entityId: eventId,
          reason: 'User assignment removed from event.',
          oldValues: { user_id: assignment.user_id },
        });
      },
    });
  };

  const branchColumns: ColumnsType<EventEligibleBranch> = [
    {
      title: 'BU Branch',
      dataIndex: 'bu_branch',
      key: 'bu_branch',
      render: (value: string) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      render: (_, branch) => (
        <Popconfirm title="Remove eligible branch?" onConfirm={() => removeBranch(branch)}>
          <Button size="small" danger>
            Remove
          </Button>
        </Popconfirm>
      ),
    },
  ];

  const assignmentColumns: ColumnsType<EventUserAssignment> = [
    {
      title: 'Assigned User',
      key: 'user',
      render: (_, assignment) => (
        <div>
          <Typography.Text strong>{assignment.profiles?.full_name ?? 'Unknown user'}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{assignment.profiles?.email}</Typography.Text>
        </div>
      ),
    },
    {
      title: 'Role',
      key: 'role',
      responsive: ['md'],
      render: (_, assignment) => assignment.profiles?.role.replaceAll('_', ' ') ?? '-',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      render: (_, assignment) => (
        <Popconfirm title="Remove assignment?" onConfirm={() => removeAssignment(assignment)}>
          <Button size="small" danger>
            Remove
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className="configuration-grid">
      <Card title="Eligible BU Branches">
        <Typography.Paragraph type="secondary">
          Leave empty to allow all active employee branches. When at least one branch is configured, attendance/voting eligibility is limited to listed branches.
        </Typography.Paragraph>
        <div className="inline-editor">
          <Select
            allowClear
            showSearch
            placeholder="Select BU Branch"
            value={selectedBranch}
            options={branchOptions}
            onChange={setSelectedBranch}
          />
          <Button type="primary" icon={<PlusOutlined />} disabled={!selectedBranch} onClick={addBranch}>
            Add
          </Button>
        </div>
        <Table
          rowKey="id"
          columns={branchColumns}
          dataSource={branchQuery.data ?? []}
          loading={branchQuery.isLoading || branchQuery.isFetching}
          pagination={false}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="All branches eligible" /> }}
        />
      </Card>

      <Card title="Assigned Event Users">
        <Typography.Paragraph type="secondary">
          Attendance encoders assigned here can access this event and its attendance sessions.
        </Typography.Paragraph>
        <div className="inline-editor">
          <Select
            allowClear
            showSearch
            placeholder="Search active users"
            value={selectedUserId}
            options={userOptions}
            loading={usersQuery.isLoading}
            filterOption={false}
            onSearch={setUserSearch}
            onChange={setSelectedUserId}
          />
          <Button type="primary" icon={<PlusOutlined />} disabled={!selectedUserId} onClick={addAssignment}>
            Assign
          </Button>
        </div>
        <Table
          rowKey="id"
          columns={assignmentColumns}
          dataSource={assignmentsQuery.data ?? []}
          loading={assignmentsQuery.isLoading || assignmentsQuery.isFetching}
          pagination={false}
        />
      </Card>
    </div>
  );
}
