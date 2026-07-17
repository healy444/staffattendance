import { InboxOutlined, ReloadOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Radio,
  Space,
  Statistic,
  Steps,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { formatManilaDateTime } from '../../../lib/dateTime';
import { queryKeys } from '../../../lib/queryKeys';
import type { EmployeeImportBatch, EmployeeImportMode, ParsedEmployeeRow } from '../../../types/employee';
import {
  getExistingEmployeesByIdNumbers,
  importEmployees,
  listImportBatches,
} from '../services/employeeService';
import { parseEmployeeWorkbook, summarizeImportRows } from '../services/excelImport';

const importModes: { value: EmployeeImportMode; label: string }[] = [
  { value: 'skip_duplicates', label: 'Skip duplicate employees' },
  { value: 'update_existing', label: 'Update existing employees' },
  { value: 'new_only', label: 'Import only new employees' },
];

export function EmployeeImportPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ParsedEmployeeRow[]>([]);
  const [mode, setMode] = useState<EmployeeImportMode>('skip_duplicates');

  const batchesQuery = useQuery({
    queryKey: queryKeys.imports.batches(),
    queryFn: listImportBatches,
  });

  const summary = useMemo(() => summarizeImportRows(rows), [rows]);

  const parseMutation = useMutation({
    mutationFn: async (selectedFile: File) => {
      const parsedRows = await parseEmployeeWorkbook(selectedFile);
      const existing = await getExistingEmployeesByIdNumbers(parsedRows.map((row) => row.idNumber).filter(Boolean));

      return parsedRows.map((row) => {
        const duplicateInDatabase = existing.has(row.idNumber);
        return {
          ...row,
          duplicateInDatabase,
          warnings: duplicateInDatabase ? [...row.warnings, 'ID Number already exists in the database.'] : row.warnings,
        };
      });
    },
    onSuccess: (parsedRows) => {
      setRows(parsedRows);
      message.success(`Parsed ${parsedRows.length} employee rows.`);
    },
    onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to parse file.'),
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Select an Excel file first.');
      if (!user?.id) throw new Error('You must be signed in to import employees.');
      return importEmployees(rows, mode, file, user.id);
    },
    onSuccess: async (batch) => {
      message.success('Employee import completed.');
      void bestEffortAudit({
        action: 'employee_import',
        entityType: 'employee_import_batch',
        entityId: batch.id,
        reason: 'Employee Excel import completed.',
        newValues: {
          file_name: batch.file_name,
          total_rows: batch.total_rows,
          imported_rows: batch.imported_rows,
          updated_rows: batch.updated_rows,
          skipped_rows: batch.skipped_rows,
          invalid_rows: batch.invalid_rows,
          failed_rows: batch.failed_rows,
          import_mode: batch.import_mode,
        },
      });
      setFile(null);
      setRows([]);
      await queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.imports.all });
    },
    onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to import employees.'),
  });

  const activeStep = rows.length === 0 ? 0 : importMutation.isSuccess ? 3 : 2;

  const rejectedRows = rows.filter((row) => row.errors.length > 0);

  const downloadRejectedRows = () => {
    const header = ['Row Number', 'ID Number', 'Name', 'Position', 'BU Branch', 'Errors'];
    const csvRows = rejectedRows.map((row) =>
      [
        row.rowNumber,
        row.idNumber,
        row.name,
        row.position,
        row.buBranch,
        row.errors.join('; '),
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...csvRows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rejected-employee-import-rows.csv';
    link.click();
    URL.revokeObjectURL(url);
    void bestEffortAudit({
      action: 'report_export',
      entityType: 'employee_import_batch',
      entityId: null,
      reason: 'Rejected employee import rows exported.',
      newValues: { rejected_rows: rejectedRows.length, format: 'csv' },
    });
  };

  const rowColumns: ColumnsType<ParsedEmployeeRow> = [
    { title: 'Row', dataIndex: 'rowNumber', key: 'rowNumber', width: 80 },
    { title: 'ID Number', dataIndex: 'idNumber', key: 'idNumber' },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Position', dataIndex: 'position', key: 'position', responsive: ['md'] },
    { title: 'BU Branch', dataIndex: 'buBranch', key: 'buBranch' },
    {
      title: 'Validation',
      key: 'validation',
      render: (_, row) => (
        <Space size={[4, 4]} wrap>
          {row.errors.length === 0 ? <Tag color="success">Valid</Tag> : <Tag color="error">Invalid</Tag>}
          {row.duplicateInDatabase ? <Tag color="warning">Existing</Tag> : null}
          {row.duplicateInFile ? <Tag color="error">Duplicate in file</Tag> : null}
        </Space>
      ),
    },
    {
      title: 'Issues',
      key: 'issues',
      render: (_, row) => [...row.errors, ...row.warnings].join(' '),
      responsive: ['lg'],
    },
  ];

  const batchColumns: ColumnsType<EmployeeImportBatch> = [
    { title: 'File', dataIndex: 'file_name', key: 'file_name' },
    { title: 'Rows', dataIndex: 'total_rows', key: 'total_rows', width: 90 },
    { title: 'Imported', dataIndex: 'imported_rows', key: 'imported_rows', width: 110 },
    { title: 'Updated', dataIndex: 'updated_rows', key: 'updated_rows', width: 100 },
    { title: 'Skipped', dataIndex: 'skipped_rows', key: 'skipped_rows', width: 100 },
    { title: 'Invalid', dataIndex: 'invalid_rows', key: 'invalid_rows', width: 100 },
    {
      title: 'Imported At',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (value: string) => formatManilaDateTime(value),
    },
  ];

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Excel Employee Import</Typography.Title>
          <Typography.Text type="secondary">
            Upload an `.xlsx` masterlist with ID Number, Name, Position, and BU Branch columns.
          </Typography.Text>
        </div>
        <Space>
          <Button>
            <Link to="/employees">Back to Employees</Link>
          </Button>
        </Space>
      </div>

      <Card>
        <Steps
          current={activeStep}
          items={[
            { title: 'Select file' },
            { title: 'Parse and validate' },
            { title: 'Confirm import' },
            { title: 'Done' },
          ]}
        />

        <Upload.Dragger
          className="import-dropzone"
          accept=".xlsx"
          maxCount={1}
          beforeUpload={(selectedFile) => {
            if (!selectedFile.name.toLowerCase().endsWith('.xlsx')) {
              message.error('Please upload an .xlsx file.');
              return Upload.LIST_IGNORE;
            }
            setFile(selectedFile);
            setRows([]);
            parseMutation.mutate(selectedFile);
            return false;
          }}
          onRemove={() => {
            setFile(null);
            setRows([]);
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">Select or drag an employee masterlist file</p>
          <p className="ant-upload-hint">Accepted file: `.xlsx`</p>
        </Upload.Dragger>

        <Alert
          className="form-alert"
          type="info"
          showIcon
          message="Import validation"
          description="Blank rows are ignored. Duplicate IDs inside the file are invalid. Existing database IDs are flagged so you can skip or update them."
        />

        <div className="import-summary-grid">
          <Statistic title="Rows Processed" value={summary.totalRows} />
          <Statistic title="Valid Rows" value={summary.validRows} />
          <Statistic title="Invalid Rows" value={summary.invalidRows} />
          <Statistic title="Existing IDs" value={summary.duplicateInDatabase} />
        </div>

        {rows.length > 0 ? (
          <>
            <div className="import-actions">
              <Radio.Group
                options={importModes}
                value={mode}
                onChange={(event) => setMode(event.target.value as EmployeeImportMode)}
              />
              <Space wrap>
                <Button disabled={rejectedRows.length === 0} onClick={downloadRejectedRows}>
                  Download rejected rows
                </Button>
                <Button
                  type="primary"
                  loading={importMutation.isPending}
                  disabled={summary.validRows === 0}
                  onClick={() => importMutation.mutate()}
                >
                  Confirm import
                </Button>
              </Space>
            </div>

            <Table
              rowKey={(row) => `${row.rowNumber}-${row.idNumber}`}
              columns={rowColumns}
              dataSource={rows}
              pagination={{ pageSize: 10 }}
              scroll={{ x: 960 }}
            />
          </>
        ) : null}
      </Card>

      <Card
        className="content-panel"
        title="Recent Import History"
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void batchesQuery.refetch()}>
            Refresh
          </Button>
        }
      >
        <Table
          rowKey="id"
          columns={batchColumns}
          dataSource={batchesQuery.data ?? []}
          loading={batchesQuery.isLoading || batchesQuery.isFetching}
          pagination={false}
          scroll={{ x: 900 }}
        />
      </Card>
    </section>
  );
}
