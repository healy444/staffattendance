import { PlusOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Card, Input, Popconfirm, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { Employee, EmployeeFilters, EmployeeStatus } from '../../../types/employee';
import { EmployeeFormDrawer } from '../components/EmployeeFormDrawer';
import { EmployeeStatusTag } from '../components/EmployeeStatusTag';
import { useEmployeeMutations, useEmployeeOptions, useEmployees } from '../hooks/useEmployees';
import type { EmployeeFormValues } from '../validation/employeeSchemas';

const statusOptions: { value: EmployeeStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'archived', label: 'Archived' },
];

export function EmployeesPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EmployeeFilters>({ page: 1, pageSize: 10, status: 'active' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  const employeesQuery = useEmployees(filters);
  const optionsQuery = useEmployeeOptions();
  const mutations = useEmployeeMutations();

  const branchOptions = (optionsQuery.data?.branches ?? []).map((branch) => ({ value: branch, label: branch }));
  const positionOptions = (optionsQuery.data?.positions ?? []).map((position) => ({ value: position, label: position }));

  const openCreate = () => {
    setSelectedEmployee(null);
    setDrawerOpen(true);
  };

  const openEdit = (employee: Employee) => {
    setSelectedEmployee(employee);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedEmployee(null);
  };

  const submitEmployee = (values: EmployeeFormValues) => {
    if (selectedEmployee) {
      mutations.update.mutate(
        { id: selectedEmployee.id, values },
        {
          onSuccess: closeDrawer,
        },
      );
      return;
    }

    mutations.create.mutate(values, {
      onSuccess: closeDrawer,
    });
  };

  const updateFilters = (nextFilters: Partial<EmployeeFilters>) => {
    setFilters((current) => ({ ...current, ...nextFilters, page: nextFilters.page ?? 1 }));
  };

  const columns = useMemo<ColumnsType<Employee>>(
    () => [
      {
        title: 'ID Number',
        dataIndex: 'id_number',
        key: 'id_number',
        sorter: (a, b) => a.id_number.localeCompare(b.id_number),
        fixed: 'left',
        width: 140,
      },
      {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        sorter: (a, b) => a.name.localeCompare(b.name),
        render: (name: string, employee) => (
          <Link to={`/employees/${employee.id}`} className="table-record-link">
            {name}
          </Link>
        ),
      },
      {
        title: 'Position',
        dataIndex: 'position',
        key: 'position',
        responsive: ['md'],
      },
      {
        title: 'BU Branch',
        dataIndex: 'bu_branch',
        key: 'bu_branch',
      },
      {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status: EmployeeStatus) => <EmployeeStatusTag status={status} />,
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
        width: 180,
        render: (_, employee) => (
          <Space>
            <Button size="small" onClick={() => openEdit(employee)}>
              Edit
            </Button>
            {employee.status === 'archived' ? (
              <Button size="small" onClick={() => mutations.restore.mutate(employee.id)}>
                Restore
              </Button>
            ) : (
              <Popconfirm
                title="Archive employee?"
                description="Archived employees stay in history but are hidden from active workflows."
                okText="Archive"
                onConfirm={() => {
                  if (user?.id) mutations.archive.mutate({ id: employee.id, userId: user.id });
                }}
              >
                <Button size="small" danger>
                  Archive
                </Button>
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ],
    [mutations.archive, mutations.restore, user?.id],
  );

  const pagination: TablePaginationConfig = {
    current: filters.page,
    pageSize: filters.pageSize,
    total: employeesQuery.data?.count ?? 0,
    showSizeChanger: true,
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Employee Masterlist</Typography.Title>
          <Typography.Text type="secondary">Search, filter, add, edit, archive, and restore employee records.</Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<UploadOutlined />}>
            <Link to="/employees/import">Import Excel</Link>
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Employee
          </Button>
        </Space>
      </div>

      <Card>
        <div className="table-toolbar">
          <Input.Search
            placeholder="Search name or ID Number"
            allowClear
            onSearch={(search) => updateFilters({ search })}
            onChange={(event) => {
              if (!event.target.value) updateFilters({ search: undefined });
            }}
          />
          <Select
            placeholder="BU Branch"
            allowClear
            options={branchOptions}
            value={filters.buBranch}
            onChange={(buBranch) => updateFilters({ buBranch })}
          />
          <Select
            placeholder="Position"
            allowClear
            options={positionOptions}
            value={filters.position}
            onChange={(position) => updateFilters({ position })}
          />
          <Select
            options={statusOptions}
            value={filters.status}
            onChange={(status) => updateFilters({ status })}
          />
          <Button icon={<ReloadOutlined />} onClick={() => void employeesQuery.refetch()}>
            Refresh
          </Button>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={employeesQuery.data?.data ?? []}
          loading={employeesQuery.isLoading || employeesQuery.isFetching}
          pagination={pagination}
          scroll={{ x: 980 }}
          onChange={(nextPagination) =>
            setFilters((current) => ({
              ...current,
              page: nextPagination.current ?? 1,
              pageSize: nextPagination.pageSize ?? 10,
            }))
          }
        />
      </Card>

      <EmployeeFormDrawer
        open={drawerOpen}
        employee={selectedEmployee}
        submitting={mutations.create.isPending || mutations.update.isPending}
        onClose={closeDrawer}
        onSubmit={submitEmployee}
      />
    </section>
  );
}
