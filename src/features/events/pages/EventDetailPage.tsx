import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Empty, Space, Tabs, Typography } from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import { EventConfigurationPanel } from '../components/EventConfigurationPanel';
import { EventStatusTag } from '../components/EventStatusTag';
import { useEventDetail } from '../hooks/useEvents';

export function EventDetailPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const eventQuery = useEventDetail(eventId);
  const event = eventQuery.data;

  if (eventQuery.isLoading) {
    return <Card loading />;
  }

  if (!event) {
    return (
      <Card>
        <Empty description="Event not found" />
      </Card>
    );
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{event.title}</Typography.Title>
          <Space wrap>
            <Typography.Text type="secondary">{event.event_code}</Typography.Text>
            <EventStatusTag status={event.status} />
          </Space>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />}>
            <Link to="/events">Back</Link>
          </Button>
          <Button type="primary" icon={<EditOutlined />} onClick={() => navigate(`/events/${event.id}/edit`)}>
            Edit Event
          </Button>
        </Space>
      </div>

      <Card>
        <Descriptions bordered column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="Event Code">{event.event_code}</Descriptions.Item>
          <Descriptions.Item label="Event Type">{event.event_type}</Descriptions.Item>
          <Descriptions.Item label="Venue">{event.venue}</Descriptions.Item>
          <Descriptions.Item label="Event Date">{event.event_date}</Descriptions.Item>
          <Descriptions.Item label="Start">{formatManilaDateTime(event.starts_at)}</Descriptions.Item>
          <Descriptions.Item label="End">{formatManilaDateTime(event.ends_at)}</Descriptions.Item>
          <Descriptions.Item label="Attendance Opens">{formatManilaDateTime(event.attendance_opens_at)}</Descriptions.Item>
          <Descriptions.Item label="Attendance Closes">{formatManilaDateTime(event.attendance_closes_at)}</Descriptions.Item>
          <Descriptions.Item label="Voting Opens">{formatManilaDateTime(event.voting_opens_at)}</Descriptions.Item>
          <Descriptions.Item label="Voting Closes">{formatManilaDateTime(event.voting_closes_at)}</Descriptions.Item>
          <Descriptions.Item label="Presence Rule">{event.presence_rule.replaceAll('_', ' ')}</Descriptions.Item>
          <Descriptions.Item label="Status">
            <EventStatusTag status={event.status} />
          </Descriptions.Item>
          <Descriptions.Item label="Description" span={2}>
            {event.description || 'No description'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card className="content-panel">
        <Tabs
          items={[
            {
              key: 'attendance',
              label: 'Attendance',
              children: (
                <Space wrap>
                  <Button type="primary" onClick={() => navigate(`/events/${event.id}/attendance`)}>
                    Manage Attendance Sessions
                  </Button>
                </Space>
              ),
            },
            {
              key: 'voting',
              label: 'Voting',
              children: (
                <Space wrap>
                  <Button type="primary" onClick={() => navigate(`/events/${event.id}/voting/categories`)}>
                    Manage Voting Categories
                  </Button>
                  <Button onClick={() => navigate(`/events/${event.id}/voting/results`)}>View Results</Button>
                </Space>
              ),
            },
            {
              key: 'configuration',
              label: 'Configuration',
              children: <EventConfigurationPanel eventId={event.id} />,
            },
            {
              key: 'reports',
              label: 'Reports',
              children: (
                <Space wrap>
                  <Button type="primary" onClick={() => navigate(`/events/${event.id}/reports`)}>
                    Open Event Reports
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </section>
  );
}
