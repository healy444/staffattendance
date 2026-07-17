import { SaveOutlined } from '@ant-design/icons';
import { Button, Card, Input, InputNumber, Space, Switch, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { SettingDefinition, SystemSetting } from '../../../types/settings';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { useSystemSettingMutations, useSystemSettings } from '../hooks/useSettings';

const settingDefinitions: SettingDefinition[] = [
  {
    key: 'business.timezone',
    label: 'Business Timezone',
    description: 'Timezone used for event, attendance, voting, and report display.',
    valueType: 'text',
  },
  {
    key: 'attendance.late_counts_as_present',
    label: 'Late Counts as Present',
    description: 'Whether late attendance contributes to attendance-rate and voting-presence metrics.',
    valueType: 'boolean',
  },
  {
    key: 'security.voter_verification_window_minutes',
    label: 'Voter Verification Window',
    description: 'Rolling window, in minutes, used by voter verification rate limiting.',
    valueType: 'number',
  },
  {
    key: 'security.voter_verification_max_failures',
    label: 'Voter Verification Max Failures',
    description: 'Maximum failed voter verification attempts allowed in the rolling window.',
    valueType: 'number',
  },
  {
    key: 'security.session_timeout_minutes',
    label: 'Session Timeout Guidance',
    description: 'Administrative session timeout target in minutes for deployment policy.',
    valueType: 'number',
  },
  {
    key: 'reports.signature_lines_enabled',
    label: 'Report Signature Lines',
    description: 'Whether exported and print-ready reports should include prepared/reviewed signature lines.',
    valueType: 'boolean',
  },
];

function normalizeSettingValue(value: unknown, definition: SettingDefinition) {
  if (definition.valueType === 'boolean') return Boolean(value);
  if (definition.valueType === 'number') return Number(value ?? 0);
  return String(value ?? '');
}

export function SettingsPage() {
  const { profile, user } = useAuth();
  const settingsQuery = useSystemSettings();
  const mutations = useSystemSettingMutations();
  const [drafts, setDrafts] = useState<Record<string, unknown>>({});

  const rows = useMemo(
    () =>
      settingDefinitions.map((definition) => {
        const setting = (settingsQuery.data ?? []).find((item) => item.key === definition.key);
        return {
          definition,
          setting,
          value: drafts[definition.key] ?? normalizeSettingValue(setting?.value, definition),
        };
      }),
    [drafts, settingsQuery.data],
  );

  if (profile?.role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  const saveSetting = (definition: SettingDefinition, previous: SystemSetting | undefined, value: unknown) => {
    if (!user?.id) return;
    mutations.update.mutate(
      {
        key: definition.key,
        value,
        description: definition.description,
        userId: user.id,
      },
      {
        onSuccess: () => {
          setDrafts((current) => {
            const next = { ...current };
            delete next[definition.key];
            return next;
          });
          void bestEffortAudit({
            action: 'system_setting_update',
            entityType: 'system_setting',
            entityId: null,
            reason: `System setting ${definition.key} updated.`,
            oldValues: { key: definition.key, value: previous?.value ?? null },
            newValues: { key: definition.key, value },
          });
        },
      },
    );
  };

  const columns: ColumnsType<(typeof rows)[number]> = [
    {
      title: 'Setting',
      key: 'setting',
      render: (_, row) => (
        <div>
          <Typography.Text strong>{row.definition.label}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{row.definition.description}</Typography.Text>
        </div>
      ),
    },
    {
      title: 'Value',
      key: 'value',
      width: 260,
      render: (_, row) => {
        if (row.definition.valueType === 'boolean') {
          return (
            <Switch
              checked={Boolean(row.value)}
              onChange={(checked) => setDrafts((current) => ({ ...current, [row.definition.key]: checked }))}
            />
          );
        }

        if (row.definition.valueType === 'number') {
          return (
            <InputNumber
              className="full-width"
              min={0}
              value={Number(row.value)}
              onChange={(value) => setDrafts((current) => ({ ...current, [row.definition.key]: value ?? 0 }))}
            />
          );
        }

        return (
          <Input
            value={String(row.value)}
            onChange={(event) => setDrafts((current) => ({ ...current, [row.definition.key]: event.target.value }))}
          />
        );
      },
    },
    {
      title: 'Updated',
      key: 'updated',
      responsive: ['lg'],
      render: (_, row) => (row.setting ? formatManilaDateTime(row.setting.updated_at) : 'Not set'),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 110,
      render: (_, row) => (
        <Button
          size="small"
          type="primary"
          icon={<SaveOutlined />}
          loading={mutations.update.isPending}
          onClick={() => saveSetting(row.definition, row.setting, row.value)}
        >
          Save
        </Button>
      ),
    },
  ];

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>System Settings</Typography.Title>
          <Typography.Text type="secondary">Configure security, reporting, and attendance behavior.</Typography.Text>
        </div>
        <Space />
      </div>

      <Card>
        <Table
          rowKey={(row) => row.definition.key}
          columns={columns}
          dataSource={rows}
          loading={settingsQuery.isLoading || settingsQuery.isFetching}
          pagination={false}
          scroll={{ x: 860 }}
        />
      </Card>
    </section>
  );
}
