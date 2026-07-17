import { CopyOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Input, Popconfirm, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { EventFilters, EventRecord, EventStatus } from '../../../types/event';
import { EventStatusTag } from '../components/EventStatusTag';
import { useEventMutations, useEvents } from '../hooks/useEvents';

const statusOptions: { value: EventStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'attendance_open', label: 'Attendance Open' },
  { value: 'attendance_closed', label: 'Attendance Closed' },
  { value: 'voting_open', label: 'Voting Open' },
  { value: 'voting_closed', label: 'Voting Closed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'archived', label: 'Archived' },
];

export function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<EventFilters>({ page: 1, pageSize: 10, status: 'all' });
  const eventsQuery = useEvents(filters);
  const mutations = useEventMutations();

  const updateFilters = (nextFilters: Partial<EventFilters>) => {
    setFilters((current) => ({ ...current, ...nextFilters, page: nextFilters.page ?? 1 }));
  };

  const columns = useMemo<ColumnsType<EventRecord>>(
    () => [
      {
        title: 'Code',
        dataIndex: 'event_code',
        key: 'event_code',
        width: 150,
      },
      {
        title: 'Event',
        dataIndex: 'title',
        key: 'title',
        render: (title: string, event) => (
          <Link to={`/events/${event.id}`} className="table-record-link">
            {title}
          </Link>
        ),
      },
      {
        title: 'Date',
        dataIndex: 'event_date',
        key: 'event_date',
        render: (value: string) => formatManilaDateTime(value),
      },
      {
        title: 'Venue',
        dataIndex: 'venue',
        key: 'venue',
        responsive: ['md'],
      },
      {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status: EventStatus) => <EventStatusTag status={status} />,
      },
      {
        title: 'Actions',
        key: 'actions',
        width: 240,
        render: (_, event) => (
          <Space>
            <Button size="small" onClick={() => navigate(`/events/${event.id}/edit`)}>
              Edit
            </Button>
            <Button
              size="small"
              icon={<CopyOutlined />}
              onClick={() => {
                if (user?.id) mutations.duplicate.mutate({ id: event.id, userId: user.id });
              }}
            >
              Duplicate
            </Button>
            {event.status !== 'archived' ? (
              <Popconfirm
                title="Archive event?"
                description="Archived events are hidden from active workflows but kept for reports."
                okText="Archive"
                onConfirm={() => mutations.archive.mutate(event.id)}
              >
                <Button size="small" danger>
                  Archive
                </Button>
              </Popconfirm>
            ) : null}
          </Space>
        ),
      },
    ],
    [mutations.archive, mutations.duplicate, navigate, user?.id],
  );

  const pagination: TablePaginationConfig = {
    current: filters.page,
    pageSize: filters.pageSize,
    total: eventsQuery.data?.count ?? 0,
    showSizeChanger: true,
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Events</Typography.Title>
          <Typography.Text type="secondary">Create and manage BMPC meetings, assemblies, seminars, and activities.</Typography.Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/events/create')}>
          Create Event
        </Button>
      </div>

      <Card>
        <div className="table-toolbar event-toolbar">
          <Input.Search
            placeholder="Search event, code, or venue"
            allowClear
            onSearch={(search) => updateFilters({ search })}
            onChange={(event) => {
              if (!event.target.value) updateFilters({ search: undefined });
            }}
          />
          <Select options={statusOptions} value={filters.status} onChange={(status) => updateFilters({ status })} />
          <Button icon={<ReloadOutlined />} onClick={() => void eventsQuery.refetch()}>
            Refresh
          </Button>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={eventsQuery.data?.data ?? []}
          loading={eventsQuery.isLoading || eventsQuery.isFetching}
          pagination={pagination}
          scroll={{ x: 1000 }}
          onChange={(nextPagination) =>
            setFilters((current) => ({
              ...current,
              page: nextPagination.current ?? 1,
              pageSize: nextPagination.pageSize ?? 10,
            }))
          }
        />
      </Card>
    </section>
  );
}
