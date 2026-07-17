import { ArrowLeftOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Empty,
  Input,
  Modal,
  Radio,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useEventDetail } from '../../events/hooks/useEvents';
import { BUSINESS_TIMEZONE, formatManilaDateTime, nowInBusinessTimezone } from '../../../lib/dateTime';
import type { AttendanceRecordWithEmployee, AttendanceStatus } from '../../../types/attendance';
import type { Employee } from '../../../types/employee';
import { AttendanceSessionStatusTag } from '../components/AttendanceSessionStatusTag';
import {
  useAttendanceRecordMutations,
  useAttendanceRecords,
  useAttendanceSession,
  useEmployeeAttendanceSearch,
} from '../hooks/useAttendance';

const attendanceStatusOptions: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Present' },
  { value: 'late', label: 'Late' },
  { value: 'excused', label: 'Excused' },
  { value: 'absent', label: 'Absent' },
];

export function AttendanceLoggingPage() {
  const { eventId, sessionId } = useParams();
  const eventQuery = useEventDetail(eventId);
  const sessionQuery = useAttendanceSession(sessionId);
  const recordsQuery = useAttendanceRecords(sessionId);
  const mutations = useAttendanceRecordMutations(sessionId);
  const [search, setSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [remarks, setRemarks] = useState('');
  const [voidingRecord, setVoidingRecord] = useState<AttendanceRecordWithEmployee | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const employeesQuery = useEmployeeAttendanceSearch(sessionId, search);

  const activeRecords = useMemo(
    () => (recordsQuery.data ?? []).filter((record) => !record.voided_at),
    [recordsQuery.data],
  );

  const selectedExistingRecord = selectedEmployee
    ? activeRecords.find((record) => record.employee_id === selectedEmployee.id)
    : null;

  const session = sessionQuery.data;
  const isWithinWindow =
    session &&
    nowInBusinessTimezone().isAfter(dayjs(session.opens_at).tz(BUSINESS_TIMEZONE)) &&
    nowInBusinessTimezone().isBefore(dayjs(session.closes_at).tz(BUSINESS_TIMEZONE));
  const canSubmit = Boolean(session?.status === 'open' && isWithinWindow && selectedEmployee && !selectedExistingRecord);

  const markAttendance = () => {
    if (!selectedEmployee) return;
    mutations.mark.mutate(
      { employeeId: selectedEmployee.id, status, remarks: remarks || null },
      {
        onSuccess: () => {
          setSelectedEmployee(null);
          setRemarks('');
          setSearch('');
        },
      },
    );
  };

  const confirmVoid = () => {
    if (!voidingRecord || !voidReason.trim()) {
      message.error('Void reason is required.');
      return;
    }

    mutations.voidRecord.mutate(
      { recordId: voidingRecord.id, reason: voidReason },
      {
        onSuccess: () => {
          setVoidingRecord(null);
          setVoidReason('');
        },
      },
    );
  };

  const recordColumns: ColumnsType<AttendanceRecordWithEmployee> = [
    {
      title: 'Employee',
      key: 'employee',
      render: (_, record) => (
        <div>
          <Typography.Text strong>{record.employees?.name ?? 'Unknown employee'}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{record.employees?.id_number}</Typography.Text>
        </div>
      ),
    },
    {
      title: 'Branch',
      key: 'branch',
      responsive: ['md'],
      render: (_, record) => record.employees?.bu_branch,
    },
    {
      title: 'Status',
      dataIndex: 'attendance_status',
      key: 'attendance_status',
      render: (value: AttendanceStatus, record) => (
        <Space>
          <Tag color={value === 'present' || value === 'late' ? 'success' : 'default'}>{value.toUpperCase()}</Tag>
          {record.voided_at ? <Tag color="error">VOIDED</Tag> : null}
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
      title: 'Logged By',
      key: 'logged_by',
      responsive: ['lg'],
      render: (_, record) => record.profiles?.full_name ?? 'Unknown',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_, record) =>
        record.voided_at ? null : (
          <Button size="small" danger onClick={() => setVoidingRecord(record)}>
            Void
          </Button>
        ),
    },
  ];

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Attendance Logging</Typography.Title>
          <Space wrap>
            <Typography.Text type="secondary">{eventQuery.data?.title ?? 'Event'}</Typography.Text>
            {session ? <AttendanceSessionStatusTag status={session.status} /> : null}
          </Space>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />}>
            <Link to={`/events/${eventId}/attendance`}>Back to Sessions</Link>
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => void recordsQuery.refetch()}>
            Refresh
          </Button>
        </Space>
      </div>

      {session ? (
        <Alert
          className="form-alert"
          type={canSubmit ? 'success' : 'warning'}
          showIcon
          message={`${session.session_name} is ${session.status}`}
          description={`Open from ${formatManilaDateTime(session.opens_at)} to ${formatManilaDateTime(session.closes_at)}.`}
        />
      ) : null}

      <div className="attendance-log-grid">
        <Card title="Find Employee">
          <Input
            prefix={<SearchOutlined />}
            placeholder="Search by ID Number or name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            allowClear
          />

          <div className="employee-search-results">
            {(employeesQuery.data ?? []).map((employee) => (
              <button
                className={`employee-result ${selectedEmployee?.id === employee.id ? 'selected' : ''}`}
                key={employee.id}
                type="button"
                onClick={() => setSelectedEmployee(employee)}
              >
                <span>
                  <strong>{employee.name}</strong>
                  <small>{employee.id_number}</small>
                </span>
                <small>{employee.bu_branch}</small>
              </button>
            ))}
            {!employeesQuery.isLoading && (employeesQuery.data ?? []).length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No employees found" />
            ) : null}
          </div>
        </Card>

        <Card title="Record Attendance">
          {selectedEmployee ? (
            <Space direction="vertical" size="middle" className="full-width">
              <div>
                <Typography.Title level={4}>{selectedEmployee.name}</Typography.Title>
                <Typography.Text type="secondary">
                  {selectedEmployee.id_number} · {selectedEmployee.position} · {selectedEmployee.bu_branch}
                </Typography.Text>
              </div>

              {selectedExistingRecord ? (
                <Alert
                  type="warning"
                  showIcon
                  message="Employee already has active attendance for this session."
                  description={`Recorded as ${selectedExistingRecord.attendance_status} at ${formatManilaDateTime(selectedExistingRecord.logged_at)}.`}
                />
              ) : null}

              <Radio.Group
                optionType="button"
                buttonStyle="solid"
                options={attendanceStatusOptions}
                value={status}
                onChange={(event) => setStatus(event.target.value as AttendanceStatus)}
              />

              <Input.TextArea
                rows={3}
                placeholder="Remarks"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
              />

              <Button type="primary" size="large" loading={mutations.mark.isPending} disabled={!canSubmit} onClick={markAttendance}>
                Mark Attendance
              </Button>
            </Space>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Select an employee to record attendance" />
          )}
        </Card>
      </div>

      <Card className="content-panel" title={`Recorded Attendance (${activeRecords.length})`}>
        <Table
          rowKey="id"
          columns={recordColumns}
          dataSource={recordsQuery.data ?? []}
          loading={recordsQuery.isLoading || recordsQuery.isFetching}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 900 }}
        />
      </Card>

      <Modal
        title="Void Attendance Record"
        open={Boolean(voidingRecord)}
        okText="Void record"
        okButtonProps={{ danger: true, loading: mutations.voidRecord.isPending }}
        onOk={confirmVoid}
        onCancel={() => {
          setVoidingRecord(null);
          setVoidReason('');
        }}
      >
        <Input.TextArea
          rows={3}
          placeholder="Reason for voiding"
          value={voidReason}
          onChange={(event) => setVoidReason(event.target.value)}
        />
      </Modal>
    </section>
  );
}
