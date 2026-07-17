import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Drawer, Form, Input, Select, Space, Switch } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { Profile } from '../../../types/auth';
import {
  defaultProfileValues,
  profileFormSchema,
  profileToFormValues,
  type ProfileFormValues,
} from '../validation/userSchemas';

interface UserProfileDrawerProps {
  open: boolean;
  profile: Profile | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: ProfileFormValues) => void;
}

export function UserProfileDrawer({ open, profile, submitting, onClose, onSubmit }: UserProfileDrawerProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: defaultProfileValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(profile ? profileToFormValues(profile) : defaultProfileValues);
  }, [open, profile, reset]);

  return (
    <Drawer
      title={profile ? 'Edit User Profile' : 'Add User Profile'}
      open={open}
      onClose={onClose}
      width={580}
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
      {!profile ? (
        <Alert
          type="info"
          showIcon
          className="form-alert"
          message="Leave Auth User ID blank to invite the user through the server-side Supabase Edge Function."
          description="The frontend never uses a service-role key. If Edge Functions are not deployed yet, create the Supabase Auth account first and paste its UUID."
        />
      ) : null}

      <Form layout="vertical" requiredMark={false}>
        <Form.Item label="Auth User ID" validateStatus={errors.id ? 'error' : undefined} help={errors.id?.message}>
          <Controller control={control} name="id" render={({ field }) => <Input {...field} disabled={Boolean(profile)} />} />
        </Form.Item>

        <Form.Item label="Full Name" validateStatus={errors.full_name ? 'error' : undefined} help={errors.full_name?.message}>
          <Controller control={control} name="full_name" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item label="Email" validateStatus={errors.email ? 'error' : undefined} help={errors.email?.message}>
          <Controller control={control} name="email" render={({ field }) => <Input {...field} inputMode="email" />} />
        </Form.Item>

        <div className="form-grid two-columns">
          <Form.Item label="Role" validateStatus={errors.role ? 'error' : undefined} help={errors.role?.message}>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select
                  {...field}
                  options={[
                    { value: 'super_admin', label: 'Super Admin' },
                    { value: 'admin', label: 'Admin' },
                    { value: 'attendance_encoder', label: 'Attendance Encoder' },
                  ]}
                />
              )}
            />
          </Form.Item>

          <Form.Item
            label="Assigned Branch"
            validateStatus={errors.assigned_branch ? 'error' : undefined}
            help={errors.assigned_branch?.message}
          >
            <Controller
              control={control}
              name="assigned_branch"
              render={({ field }) => <Input {...field} value={field.value ?? ''} />}
            />
          </Form.Item>
        </div>

        <Form.Item
          label="Linked Employee UUID"
          validateStatus={errors.employee_id ? 'error' : undefined}
          help={errors.employee_id?.message}
        >
          <Controller
            control={control}
            name="employee_id"
            render={({ field }) => <Input {...field} value={field.value ?? ''} placeholder="Optional" />}
          />
        </Form.Item>

        <div className="switch-list">
          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} checkedChildren="Active" unCheckedChildren="Inactive" />
            )}
          />
          <Controller
            control={control}
            name="must_change_password"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                checkedChildren="Must change password"
                unCheckedChildren="Password current"
              />
            )}
          />
        </div>
      </Form>
    </Drawer>
  );
}
