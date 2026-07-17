import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Drawer, Form, Input, Select, Space } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { Employee } from '../../../types/employee';
import {
  defaultEmployeeValues,
  employeeFormSchema,
  type EmployeeFormValues,
} from '../validation/employeeSchemas';

interface EmployeeFormDrawerProps {
  open: boolean;
  employee: Employee | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: EmployeeFormValues) => void;
}

export function EmployeeFormDrawer({ open, employee, submitting, onClose, onSubmit }: EmployeeFormDrawerProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: defaultEmployeeValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(
      employee
        ? {
            id_number: employee.id_number,
            name: employee.name,
            position: employee.position,
            bu_branch: employee.bu_branch,
            employment_status: employee.employment_status,
            status: employee.status,
          }
        : defaultEmployeeValues,
    );
  }, [employee, open, reset]);

  return (
    <Drawer
      title={employee ? 'Edit Employee' : 'Add Employee'}
      open={open}
      onClose={onClose}
      width={520}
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
          label="ID Number"
          validateStatus={errors.id_number ? 'error' : undefined}
          help={errors.id_number?.message}
        >
          <Controller control={control} name="id_number" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item label="Name" validateStatus={errors.name ? 'error' : undefined} help={errors.name?.message}>
          <Controller control={control} name="name" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item
          label="Position"
          validateStatus={errors.position ? 'error' : undefined}
          help={errors.position?.message}
        >
          <Controller control={control} name="position" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item
          label="BU Branch"
          validateStatus={errors.bu_branch ? 'error' : undefined}
          help={errors.bu_branch?.message}
        >
          <Controller control={control} name="bu_branch" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item
          label="Employment Status"
          validateStatus={errors.employment_status ? 'error' : undefined}
          help={errors.employment_status?.message}
        >
          <Controller control={control} name="employment_status" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item label="Record Status" validateStatus={errors.status ? 'error' : undefined} help={errors.status?.message}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                {...field}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                  { value: 'archived', label: 'Archived' },
                ]}
              />
            )}
          />
        </Form.Item>
      </Form>
    </Drawer>
  );
}
