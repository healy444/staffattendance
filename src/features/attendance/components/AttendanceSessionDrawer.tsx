import { zodResolver } from '@hookform/resolvers/zod';
import { Button, DatePicker, Drawer, Form, Input, Select, Space, Switch } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { AttendanceSession } from '../../../types/attendance';
import {
  attendanceSessionSchema,
  attendanceSessionToFormValues,
  defaultAttendanceSessionValues,
  type AttendanceSessionFormValues,
} from '../validation/attendanceSchemas';

interface AttendanceSessionDrawerProps {
  open: boolean;
  session: AttendanceSession | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: AttendanceSessionFormValues) => void;
}

export function AttendanceSessionDrawer({
  open,
  session,
  submitting,
  onClose,
  onSubmit,
}: AttendanceSessionDrawerProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AttendanceSessionFormValues>({
    resolver: zodResolver(attendanceSessionSchema),
    defaultValues: defaultAttendanceSessionValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(session ? attendanceSessionToFormValues(session) : defaultAttendanceSessionValues);
  }, [open, reset, session]);

  return (
    <Drawer
      title={session ? 'Edit Attendance Session' : 'Create Attendance Session'}
      open={open}
      onClose={onClose}
      width={560}
      destroyOnClose
      extra={
        <Space>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" loading={submitting} onClick={() => void handleSubmit(onSubmit)()}>
            Save
          </Button>
        </Space>
      }
    >
      <Form layout="vertical" requiredMark={false}>
        <Form.Item
          label="Session Name"
          validateStatus={errors.session_name ? 'error' : undefined}
          help={errors.session_name?.message}
        >
          <Controller control={control} name="session_name" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item
          label="Session Type"
          validateStatus={errors.session_type ? 'error' : undefined}
          help={errors.session_type?.message}
        >
          <Controller
            control={control}
            name="session_type"
            render={({ field }) => (
              <Select
                {...field}
                options={[
                  { value: 'general_attendance', label: 'General Attendance' },
                  { value: 'registration', label: 'Registration' },
                  { value: 'time_in', label: 'Time In' },
                  { value: 'time_out', label: 'Time Out' },
                  { value: 'morning_attendance', label: 'Morning Attendance' },
                  { value: 'afternoon_attendance', label: 'Afternoon Attendance' },
                ]}
              />
            )}
          />
        </Form.Item>

        <div className="form-grid two-columns">
          <Form.Item label="Opens At" validateStatus={errors.opens_at ? 'error' : undefined} help={errors.opens_at?.message}>
            <Controller
              control={control}
              name="opens_at"
              render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
            />
          </Form.Item>

          <Form.Item label="Closes At" validateStatus={errors.closes_at ? 'error' : undefined} help={errors.closes_at?.message}>
            <Controller
              control={control}
              name="closes_at"
              render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
            />
          </Form.Item>
        </div>

        <Form.Item label="Status" validateStatus={errors.status ? 'error' : undefined} help={errors.status?.message}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                {...field}
                options={[
                  { value: 'draft', label: 'Draft' },
                  { value: 'scheduled', label: 'Scheduled' },
                  { value: 'open', label: 'Open' },
                  { value: 'closed', label: 'Closed' },
                  { value: 'cancelled', label: 'Cancelled' },
                ]}
              />
            )}
          />
        </Form.Item>

        <div className="switch-list">
          <Controller
            control={control}
            name="allows_multiple_entries"
            render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} checkedChildren="Multiple entries" unCheckedChildren="Single entry" />
            )}
          />
          <Controller
            control={control}
            name="is_primary"
            render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} checkedChildren="Primary" unCheckedChildren="Not primary" />
            )}
          />
          <Controller
            control={control}
            name="is_eligibility_session"
            render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} checkedChildren="Voting eligibility" unCheckedChildren="Not eligibility" />
            )}
          />
          <Controller
            control={control}
            name="is_mandatory_for_presence"
            render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} checkedChildren="Mandatory" unCheckedChildren="Optional" />
            )}
          />
        </div>
      </Form>
    </Drawer>
  );
}
