import { CalendarOutlined, TeamOutlined, TrophyOutlined, UserSwitchOutlined } from '@ant-design/icons';
import { Card, Col, Empty, Row, Statistic, Typography } from 'antd';
import { useAuth } from '../../auth/AuthContext';
import { formatManilaDateTime } from '../../../lib/dateTime';

export function AttendanceDashboardPage() {
  const { profile } = useAuth();

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Dashboard</Typography.Title>
          <Typography.Text type="secondary">
            Signed in as {profile?.full_name} · {profile?.role.replaceAll('_', ' ')}
          </Typography.Text>
        </div>
        <Typography.Text type="secondary">Business time: {formatManilaDateTime(new Date())}</Typography.Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Total Employees" value={0} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Open Events" value={0} prefix={<CalendarOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Attendance Sessions" value={0} prefix={<UserSwitchOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Statistic title="Voting Categories" value={0} prefix={<TrophyOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card className="content-panel">
        <Empty
          description="Apply the Supabase migration and seed data to populate dashboard metrics."
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    </section>
  );
}
