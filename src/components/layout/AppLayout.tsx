import {
  AuditOutlined,
  CalendarOutlined,
  DashboardOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  SettingOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Avatar, Breadcrumb, Button, Dropdown, Layout, Menu, Space, Typography, theme } from 'antd';
import type { MenuProps } from 'antd';
import { useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { canAccessAdminModule } from '../../lib/permissions';

const { Header, Sider, Content } = Layout;

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const items = useMemo<MenuProps['items']>(() => {
    const baseItems: MenuProps['items'] = [
      { key: '/dashboard', icon: <DashboardOutlined />, label: <Link to="/dashboard">Dashboard</Link> },
      { key: '/employees', icon: <TeamOutlined />, label: <Link to="/employees">Employees</Link> },
      { key: '/employees/import', icon: <FileExcelOutlined />, label: <Link to="/employees/import">Employee Import</Link> },
      { key: '/events', icon: <CalendarOutlined />, label: <Link to="/events">Events</Link> },
      { key: '/events/attendance', icon: <FileTextOutlined />, label: <Link to="/events">Attendance</Link> },
      { key: '/events/voting', icon: <TrophyOutlined />, label: <Link to="/events">Voting</Link> },
      { key: '/events/reports', icon: <FileTextOutlined />, label: <Link to="/events">Reports</Link> },
    ];

    if (canAccessAdminModule(profile?.role)) {
      baseItems.push({ key: '/users', icon: <UserOutlined />, label: <Link to="/users">User Management</Link> });
      baseItems.push({ key: '/audit-logs', icon: <AuditOutlined />, label: <Link to="/audit-logs">Audit Logs</Link> });
    }

    if (profile?.role === 'super_admin') {
      baseItems.push({ key: '/settings', icon: <SettingOutlined />, label: <Link to="/settings">Settings</Link> });
    }

    return baseItems;
  }, [profile?.role]);

  const accountItems: MenuProps['items'] = [
    {
      key: 'sign-out',
      label: 'Sign out',
      onClick: () => void signOut().then(() => navigate('/login')),
    },
  ];

  const pathParts = location.pathname.split('/').filter(Boolean);

  return (
    <Layout className="app-frame">
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} breakpoint="lg">
        <div className="brand-lockup">
          <span className="brand-mark">B</span>
          {!collapsed ? <span>BMPC</span> : null}
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={[location.pathname]} items={items} />
      </Sider>
      <Layout>
        <Header style={{ background: colorBgContainer }} className="app-header">
          <div>
            <Typography.Text strong>Employee Attendance and Event Voting System</Typography.Text>
            <Breadcrumb
              items={pathParts.map((part, index) => ({
                title: part.replaceAll('-', ' '),
                href: `/${pathParts.slice(0, index + 1).join('/')}`,
              }))}
            />
          </div>
          <Dropdown menu={{ items: accountItems }} trigger={['click']}>
            <Button type="text">
              <Space>
                <Avatar size="small" icon={<UserOutlined />} />
                <span className="account-name">{profile?.full_name ?? 'Account'}</span>
              </Space>
            </Button>
          </Dropdown>
        </Header>
        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
