import { ArrowLeftOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Popconfirm, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { useEventDetail } from '../../events/hooks/useEvents';
import { useProfiles } from '../../users/hooks/useUsers';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { ProfileFilters } from '../../../types/auth';
import type { AttendanceSession, AttendanceSessionUserAssignment } from '../../../types/attendance';
import { AttendanceSessionDrawer } from '../components/AttendanceSessionDrawer';
import { AttendanceSessionStatusTag } from '../components/AttendanceSessionStatusTag';
import {
  useAttendanceSessionAssignmentMutations,
  useAttendanceSessionAssignments,
  useAttendanceSessionMutations,
  useAttendanceSessions,
} from '../hooks/useAttendance';
import type { AttendanceSessionFormValues } from '../validation/attendanceSchemas';

export function AttendanceSessionsPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const eventQuery = useEventDetail(eventId);
  const sessionsQuery = useAttendanceSessions(eventId);
  const mutations = useAttendanceSessionMutations(eventId);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [assignmentSessionId, setAssignmentSessionId] = useState<string | undefined>();
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>();
  const effectiveAssignmentSessionId = assignmentSessionId ?? sessionsQuery.data?.[0]?.id;
  const sessionAssignmentsQuery = useAttendanceSessionAssignments(effectiveAssignmentSessionId);
  const assignmentMutations = useAttendanceSessionAssignmentMutations(effectiveAssignmentSessionId);
  const userFilters = useMemo<ProfileFilters>(
    () => ({ page: 1, pageSize: 30, search: userSearch || undefined, role: 'all', active: 'active' }),
    [userSearch],
  );
  const usersQuery = useProfiles(userFilters);

  const openCreate = () => {
    setSelectedSession(null);
    setDrawerOpen(true);
  };

  const openEdit = (session: AttendanceSession) => {
    setSelectedSession(session);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedSession(null);
  };

  const submitSession = (values: AttendanceSessionFormValues) => {
    if (selectedSession) {
      mutations.update.mutate(
        { sessionId: selectedSession.id, values },
        {
          onSuccess: closeDrawer,
        },
      );
      return;
    }

    if (!user?.id) return;
    mutations.create.mutate(
      { userId: user.id, values },
      {
        onSuccess: closeDrawer,
      },
    );
  };

  const assignedUsers = new Set((sessionAssignmentsQuery.data ?? []).map((assignment) => assignment.user_id));
  const userOptions = (usersQuery.data?.data ?? [])
    .filter((profile) => !assignedUsers.has(profile.id))
    .map((profile) => ({ value: profile.id, label: `${profile.full_name} (${profile.role.replaceAll('_', ' ')})` }));

  const addAssignment = () => {
    if (!selectedUserId || !user?.id || !effectiveAssignmentSessionId) return;
    assignmentMutations.add.mutate(
      { userId: selectedUserId, assignedBy: user.id },
      {
        onSuccess: () => {
          void bestEffortAudit({
            action: 'attendance_session_assignment_update',
            entityType: 'attendance_session',
            entityId: effectiveAssignmentSessionId,
            reason: 'User assigned to attendance session.',
            newValues: { user_id: selectedUserId },
          });
          setSelectedUserId(undefined);
        },
      },
    );
  };

  const removeAssignment = (assignment: AttendanceSessionUserAssignment) => {
    assignmentMutations.remove.mutate(assignment.id, {
      onSuccess: () => {
        void bestEffortAudit({
          action: 'attendance_session_assignment_update',
          entityType: 'attendance_session',
          entityId: effectiveAssignmentSessionId ?? null,
          reason: 'User removed from attendance session.',
          oldValues: { user_id: assignment.user_id },
        });
      },
    });
  };

  const columns: ColumnsType<AttendanceSession> = [
    {
      title: 'Session',
      dataIndex: 'session_name',
      key: 'session_name',
      render: (name: string, session) => (
        <Link to={`/events/${eventId}/attendance/${session.id}`} className="table-record-link">
          {name}
        </Link>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'session_type',
      key: 'session_type',
      responsive: ['md'],
      render: (value: string) => value.replaceAll('_', ' '),
    },
    {
      title: 'Opens',
      dataIndex: 'opens_at',
      key: 'opens_at',
      render: (value: string) => formatManilaDateTime(value),
    },
    {
      title: 'Closes',
      dataIndex: 'closes_at',
      key: 'closes_at',
      responsive: ['lg'],
      render: (value: string) => formatManilaDateTime(value),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: AttendanceSession['status']) => <AttendanceSessionStatusTag status={status} />,
    },
    {
      title: 'Flags',
      key: 'flags',
      responsive: ['lg'],
      render: (_, session) => (
        <Space size={[4, 4]} wrap>
          {session.is_primary ? <Typography.Text type="secondary">Primary</Typography.Text> : null}
          {session.is_eligibility_session ? <Typography.Text type="secondary">Eligibility</Typography.Text> : null}
          {session.is_mandatory_for_presence ? <Typography.Text type="secondary">Mandatory</Typography.Text> : null}
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_, session) => (
        <Space>
          <Button size="small" onClick={() => navigate(`/events/${eventId}/attendance/${session.id}`)}>
            Log
          </Button>
          <Button size="small" onClick={() => openEdit(session)}>
            Edit
          </Button>
          {session.status !== 'cancelled' ? (
            <Popconfirm
              title="Cancel attendance session?"
              okText="Cancel session"
              onConfirm={() => mutations.cancel.mutate(session.id)}
            >
              <Button size="small" danger>
                Cancel
              </Button>
            </Popconfirm>
          ) : null}
        </Space>
      ),
    },
  ];

  const assignmentColumns: ColumnsType<AttendanceSessionUserAssignment> = [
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
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Attendance Sessions</Typography.Title>
          <Typography.Text type="secondary">{eventQuery.data?.title ?? 'Event attendance setup'}</Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />}>
            <Link to={`/events/${eventId}`}>Back to Event</Link>
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => void sessionsQuery.refetch()}>
            Refresh
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Session
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={sessionsQuery.data ?? []}
          loading={sessionsQuery.isLoading || sessionsQuery.isFetching}
          pagination={false}
          locale={{ emptyText: <Empty description="No attendance sessions configured" /> }}
          scroll={{ x: 1000 }}
        />
      </Card>

      <Card className="content-panel" title="Attendance Encoder Assignments">
        <div className="inline-editor">
          <Select
            placeholder="Select attendance session"
            value={effectiveAssignmentSessionId}
            options={(sessionsQuery.data ?? []).map((session) => ({ value: session.id, label: session.session_name }))}
            onChange={setAssignmentSessionId}
          />
          <Space />
        </div>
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
          <Button type="primary" disabled={!selectedUserId || !effectiveAssignmentSessionId} onClick={addAssignment}>
            Assign
          </Button>
        </div>
        <Table
          rowKey="id"
          columns={assignmentColumns}
          dataSource={sessionAssignmentsQuery.data ?? []}
          loading={sessionAssignmentsQuery.isLoading || sessionAssignmentsQuery.isFetching}
          pagination={false}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No session-specific users assigned" /> }}
          scroll={{ x: 720 }}
        />
      </Card>

      <AttendanceSessionDrawer
        open={drawerOpen}
        session={selectedSession}
        submitting={mutations.create.isPending || mutations.update.isPending}
        onClose={closeDrawer}
        onSubmit={submitSession}
      />
    </section>
  );
}
