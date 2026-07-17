import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Input, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { AppRole, Profile, ProfileFilters } from '../../../types/auth';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { UserProfileDrawer } from '../components/UserProfileDrawer';
import { useProfileMutations, useProfiles } from '../hooks/useUsers';
import type { ProfileFormValues } from '../validation/userSchemas';

const roleOptions: { value: AppRole | 'all'; label: string }[] = [
  { value: 'all', label: 'All roles' },
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'attendance_encoder', label: 'Attendance Encoder' },
];

const activeOptions: { value: ProfileFilters['active']; label: string }[] = [
  { value: 'all', label: 'All accounts' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

function roleLabel(role: AppRole) {
  return role.replaceAll('_', ' ').toUpperCase();
}

export function UsersPage() {
  const { profile: currentProfile, refreshProfile } = useAuth();
  const [filters, setFilters] = useState<ProfileFilters>({ page: 1, pageSize: 10, role: 'all', active: 'all' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const profilesQuery = useProfiles(filters);
  const mutations = useProfileMutations();

  const updateFilters = (nextFilters: Partial<ProfileFilters>) => {
    setFilters((current) => ({ ...current, ...nextFilters, page: nextFilters.page ?? 1 }));
  };

  const openCreate = () => {
    setSelectedProfile(null);
    setDrawerOpen(true);
  };

  const openEdit = (profile: Profile) => {
    setSelectedProfile(profile);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setSelectedProfile(null);
    setDrawerOpen(false);
  };

  const auditProfileChange = (before: Profile | null, values: ProfileFormValues) => {
    if (!before) {
      void bestEffortAudit({
        action: 'user_profile_created',
        entityType: 'profile',
        entityId: values.id,
        reason: 'User profile created from user management.',
        newValues: {
          email: values.email,
          role: values.role,
          is_active: values.is_active,
          must_change_password: values.must_change_password,
        },
      });
      return;
    }

    if (before.role !== values.role) {
      void bestEffortAudit({
        action: 'role_change',
        entityType: 'profile',
        entityId: before.id,
        reason: 'User role changed.',
        oldValues: { role: before.role },
        newValues: { role: values.role },
      });
    }

    if (before.is_active !== values.is_active) {
      void bestEffortAudit({
        action: values.is_active ? 'user_activation' : 'user_deactivation',
        entityType: 'profile',
        entityId: before.id,
        reason: values.is_active ? 'User account activated.' : 'User account deactivated.',
        oldValues: { is_active: before.is_active },
        newValues: { is_active: values.is_active },
      });
    }

    if (before.must_change_password !== values.must_change_password) {
      void bestEffortAudit({
        action: 'password_change_flag_update',
        entityType: 'profile',
        entityId: before.id,
        reason: 'Password change requirement updated.',
        oldValues: { must_change_password: before.must_change_password },
        newValues: { must_change_password: values.must_change_password },
      });
    }
  };

  const submitProfile = (values: ProfileFormValues) => {
    if (selectedProfile) {
      mutations.update.mutate(
        { id: selectedProfile.id, values },
        {
          onSuccess: () => {
            auditProfileChange(selectedProfile, values);
            if (selectedProfile.id === currentProfile?.id) void refreshProfile();
            closeDrawer();
          },
        },
      );
      return;
    }

    mutations.create.mutate(values, {
      onSuccess: () => {
        auditProfileChange(null, values);
        closeDrawer();
      },
    });
  };

  const columns = useMemo<ColumnsType<Profile>>(
    () => [
      {
        title: 'User',
        key: 'user',
        render: (_, profile) => (
          <div>
            <Typography.Text strong>{profile.full_name}</Typography.Text>
            <br />
            <Typography.Text type="secondary">{profile.email}</Typography.Text>
          </div>
        ),
      },
      {
        title: 'Role',
        dataIndex: 'role',
        key: 'role',
        render: (role: AppRole) => <Tag color={role === 'super_admin' ? 'red' : role === 'admin' ? 'blue' : 'green'}>{roleLabel(role)}</Tag>,
      },
      {
        title: 'Branch',
        dataIndex: 'assigned_branch',
        key: 'assigned_branch',
        responsive: ['md'],
        render: (value: string | null) => value ?? '-',
      },
      {
        title: 'Status',
        key: 'status',
        render: (_, profile) => (
          <Space size={[4, 4]} wrap>
            <Tag color={profile.is_active ? 'success' : 'error'}>{profile.is_active ? 'ACTIVE' : 'INACTIVE'}</Tag>
            {profile.must_change_password ? <Tag color="warning">PASSWORD RESET</Tag> : null}
          </Space>
        ),
      },
      {
        title: 'Updated',
        dataIndex: 'updated_at',
        key: 'updated_at',
        responsive: ['lg'],
        render: (value: string) => formatManilaDateTime(value),
      },
      {
        title: 'Actions',
        key: 'actions',
        width: 110,
        render: (_, profile) => (
          <Button size="small" onClick={() => openEdit(profile)}>
            Edit
          </Button>
        ),
      },
    ],
    [],
  );

  const pagination: TablePaginationConfig = {
    current: filters.page,
    pageSize: filters.pageSize,
    total: profilesQuery.data?.count ?? 0,
    showSizeChanger: true,
  };

  if (currentProfile?.role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>User Management</Typography.Title>
          <Typography.Text type="secondary">Manage roles, account activation, assigned branch, and password reset flags.</Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => void profilesQuery.refetch()}>
            Refresh
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Profile
          </Button>
        </Space>
      </div>

      <Card>
        <div className="table-toolbar user-toolbar">
          <Input
            prefix={<SearchOutlined />}
            allowClear
            placeholder="Search name, email, or branch"
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value || undefined })}
          />
          <Select options={roleOptions} value={filters.role} onChange={(role) => updateFilters({ role })} />
          <Select options={activeOptions} value={filters.active} onChange={(active) => updateFilters({ active })} />
          <Space />
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={profilesQuery.data?.data ?? []}
          loading={profilesQuery.isLoading || profilesQuery.isFetching}
          pagination={pagination}
          scroll={{ x: 900 }}
          onChange={(nextPagination) =>
            setFilters((current) => ({
              ...current,
              page: nextPagination.current ?? 1,
              pageSize: nextPagination.pageSize ?? 10,
            }))
          }
        />
      </Card>

      <UserProfileDrawer
        open={drawerOpen}
        profile={selectedProfile}
        submitting={mutations.create.isPending || mutations.update.isPending}
        onClose={closeDrawer}
        onSubmit={submitProfile}
      />
    </section>
  );
}
