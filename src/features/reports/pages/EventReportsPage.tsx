import {
  ArrowLeftOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  PrinterOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Button, Card, Col, Empty, Progress, Row, Space, Statistic, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link, useParams } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { AttendanceRecordWithEmployee, AttendanceStatus } from '../../../types/attendance';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { useEventDetail } from '../../events/hooks/useEvents';
import { useEventAttendanceByBranch, useEventAttendanceReportRecords, useEventAttendanceSummary } from '../hooks/useAttendanceReports';
import { exportAttendanceReportCsv, exportAttendanceReportExcel } from '../services/reportExport';

const statusColor: Record<AttendanceStatus, string> = {
  present: '#16a34a',
  late: '#d97706',
  excused: '#2563eb',
  absent: '#64748b',
};

export function EventReportsPage() {
  const { eventId } = useParams();
  const { profile } = useAuth();
  const eventQuery = useEventDetail(eventId);
  const summaryQuery = useEventAttendanceSummary(eventId);
  const branchQuery = useEventAttendanceByBranch(eventId);
  const recordsQuery = useEventAttendanceReportRecords(eventId);

  const summary = summaryQuery.data;
  const branchRows = branchQuery.data ?? [];
  const records = recordsQuery.data ?? [];
  const generatedBy = profile?.full_name ?? profile?.email ?? 'Unknown user';

  const statusChartData = summary
    ? [
        { name: 'Present', value: summary.total_present, color: statusColor.present },
        { name: 'Late', value: summary.total_late, color: statusColor.late },
        { name: 'Excused', value: summary.total_excused, color: statusColor.excused },
        { name: 'Absent', value: summary.total_absent, color: statusColor.absent },
      ]
    : [];

  const auditExport = (format: string) =>
    bestEffortAudit({
      action: 'report_export',
      entityType: 'report',
      entityId: eventId ?? null,
      reason: `Attendance report exported as ${format}.`,
      newValues: {
        event_id: eventId,
        event_code: eventQuery.data?.event_code,
        report_type: 'attendance',
        format,
        record_count: records.length,
      },
    });

  const exportCsv = () => {
    exportAttendanceReportCsv({
      event: eventQuery.data,
      summary,
      branches: branchRows,
      records,
      generatedBy,
    });
    void auditExport('csv');
  };

  const exportExcel = async () => {
    await exportAttendanceReportExcel({
      event: eventQuery.data,
      summary,
      branches: branchRows,
      records,
      generatedBy,
    });
    void auditExport('excel');
  };

  const printReport = () => {
    void auditExport('print_pdf');
    window.print();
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
      title: 'Session',
      key: 'session',
      responsive: ['xl'],
      render: (_, record) => record.attendance_sessions?.session_name ?? '-',
    },
    {
      title: 'Position',
      key: 'position',
      responsive: ['lg'],
      render: (_, record) => record.employees?.position,
    },
    {
      title: 'Status',
      dataIndex: 'attendance_status',
      key: 'attendance_status',
      render: (value: AttendanceStatus) => value.toUpperCase(),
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
  ];

  return (
    <section>
      <div className="page-heading screen-only">
        <div>
          <Typography.Title level={2}>Attendance Reports</Typography.Title>
          <Typography.Text type="secondary">
            {eventQuery.data?.title ?? 'Event'} - Generated {formatManilaDateTime(new Date())}
          </Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />}>
            <Link to={`/events/${eventId}`}>Back to Event</Link>
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              void summaryQuery.refetch();
              void branchQuery.refetch();
              void recordsQuery.refetch();
            }}
          >
            Refresh
          </Button>
          <Button icon={<DownloadOutlined />} onClick={exportCsv} disabled={records.length === 0}>
            CSV
          </Button>
          <Button icon={<FileExcelOutlined />} onClick={() => void exportExcel()} disabled={records.length === 0}>
            Excel
          </Button>
          <Button icon={<PrinterOutlined />} onClick={printReport}>
            Print / PDF
          </Button>
        </Space>
      </div>

      <div className="screen-only">
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} xl={6}>
            <Card loading={summaryQuery.isLoading}>
              <Statistic title="Eligible Employees" value={summary?.total_eligible_employees ?? 0} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card loading={summaryQuery.isLoading}>
              <Statistic title="Present" value={summary?.total_present ?? 0} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card loading={summaryQuery.isLoading}>
              <Statistic title="Absent" value={summary?.total_absent ?? 0} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card loading={summaryQuery.isLoading}>
              <Statistic title="Attendance Rate" value={summary?.attendance_rate ?? 0} suffix="%" />
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} className="content-panel">
          <Col xs={24} lg={10}>
            <Card title="Status Distribution" loading={summaryQuery.isLoading}>
              {summary ? (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={statusChartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={94}>
                        {statusChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </Card>
          </Col>
          <Col xs={24} lg={14}>
            <Card title="Attendance by BU Branch" loading={branchQuery.isLoading}>
              {branchRows.length > 0 ? (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={branchRows}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="bu_branch" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="present_count" name="Present" fill="#16a34a" />
                      <Bar dataKey="absent_count" name="Absent" fill="#64748b" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No branch data" />
              )}
            </Card>
          </Col>
        </Row>

        <Card className="content-panel" title="Branch Summary">
          <Table
            rowKey="bu_branch"
            dataSource={branchRows}
            loading={branchQuery.isLoading || branchQuery.isFetching}
            pagination={false}
            columns={[
              { title: 'BU Branch', dataIndex: 'bu_branch', key: 'bu_branch' },
              { title: 'Eligible', dataIndex: 'total_eligible', key: 'total_eligible' },
              { title: 'Present', dataIndex: 'present_count', key: 'present_count' },
              { title: 'Late', dataIndex: 'late_count', key: 'late_count' },
              { title: 'Excused', dataIndex: 'excused_count', key: 'excused_count' },
              { title: 'Absent', dataIndex: 'absent_count', key: 'absent_count' },
              {
                title: 'Rate',
                dataIndex: 'attendance_rate',
                key: 'attendance_rate',
                render: (value: number) => <Progress percent={Number(value)} size="small" />,
              },
            ]}
            scroll={{ x: 860 }}
          />
        </Card>

        <Card className="content-panel" title="Attendance Records">
          <Table
            rowKey="id"
            columns={recordColumns}
            dataSource={records}
            loading={recordsQuery.isLoading || recordsQuery.isFetching}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 1080 }}
          />
        </Card>
      </div>

      <div className="print-report">
        <header className="print-report-header">
          <Typography.Title level={2}>BMPC Attendance Report</Typography.Title>
          <Typography.Text>{eventQuery.data?.title ?? 'Event'}</Typography.Text>
          <Typography.Text>
            {eventQuery.data?.event_date ?? ''} - {eventQuery.data?.venue ?? ''}
          </Typography.Text>
          <Typography.Text>
            Generated {formatManilaDateTime(new Date())} by {generatedBy}
          </Typography.Text>
        </header>

        <section className="print-summary-grid">
          <div>
            <strong>Eligible</strong>
            <span>{summary?.total_eligible_employees ?? 0}</span>
          </div>
          <div>
            <strong>Present</strong>
            <span>{summary?.total_present ?? 0}</span>
          </div>
          <div>
            <strong>Absent</strong>
            <span>{summary?.total_absent ?? 0}</span>
          </div>
          <div>
            <strong>Rate</strong>
            <span>{summary?.attendance_rate ?? 0}%</span>
          </div>
        </section>

        <Typography.Title level={4}>Branch Summary</Typography.Title>
        <table>
          <thead>
            <tr>
              <th>BU Branch</th>
              <th>Eligible</th>
              <th>Present</th>
              <th>Late</th>
              <th>Excused</th>
              <th>Absent</th>
              <th>Rate</th>
            </tr>
          </thead>
          <tbody>
            {branchRows.map((row) => (
              <tr key={row.bu_branch}>
                <td>{row.bu_branch}</td>
                <td>{row.total_eligible}</td>
                <td>{row.present_count}</td>
                <td>{row.late_count}</td>
                <td>{row.excused_count}</td>
                <td>{row.absent_count}</td>
                <td>{row.attendance_rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        <Typography.Title level={4}>Attendance Records</Typography.Title>
        <table>
          <thead>
            <tr>
              <th>Session</th>
              <th>ID Number</th>
              <th>Name</th>
              <th>Branch</th>
              <th>Status</th>
              <th>Logged At</th>
              <th>Logged By</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>{record.attendance_sessions?.session_name ?? ''}</td>
                <td>{record.employees?.id_number ?? ''}</td>
                <td>{record.employees?.name ?? ''}</td>
                <td>{record.employees?.bu_branch ?? ''}</td>
                <td>{record.attendance_status}</td>
                <td>{formatManilaDateTime(record.logged_at)}</td>
                <td>{record.profiles?.full_name ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="print-signatures">
          <div>Prepared by: ____________________________</div>
          <div>Reviewed by: ____________________________</div>
        </footer>
      </div>
    </section>
  );
}
