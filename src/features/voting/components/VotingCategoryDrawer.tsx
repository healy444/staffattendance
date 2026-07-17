import { zodResolver } from '@hookform/resolvers/zod';
import { Button, DatePicker, Drawer, Form, Input, InputNumber, Select, Space, Switch } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { VotingCategory } from '../../../types/voting';
import {
  defaultVotingCategoryValues,
  votingCategorySchema,
  votingCategoryToFormValues,
  type VotingCategoryFormValues,
} from '../validation/votingSchemas';

interface VotingCategoryDrawerProps {
  open: boolean;
  category: VotingCategory | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: VotingCategoryFormValues) => void;
}

export function VotingCategoryDrawer({ open, category, submitting, onClose, onSubmit }: VotingCategoryDrawerProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VotingCategoryFormValues>({
    resolver: zodResolver(votingCategorySchema),
    defaultValues: defaultVotingCategoryValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(category ? votingCategoryToFormValues(category) : defaultVotingCategoryValues);
  }, [category, open, reset]);

  return (
    <Drawer
      title={category ? 'Edit Voting Category' : 'Create Voting Category'}
      open={open}
      onClose={onClose}
      width={620}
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
          label="Category Name"
          validateStatus={errors.category_name ? 'error' : undefined}
          help={errors.category_name?.message}
        >
          <Controller control={control} name="category_name" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item label="Description" validateStatus={errors.description ? 'error' : undefined} help={errors.description?.message}>
          <Controller
            control={control}
            name="description"
            render={({ field }) => <Input.TextArea {...field} value={field.value ?? ''} rows={3} />}
          />
        </Form.Item>

        <div className="form-grid two-columns">
          <Form.Item
            label="Category Type"
            validateStatus={errors.category_type ? 'error' : undefined}
            help={errors.category_type?.message}
          >
            <Controller
              control={control}
              name="category_type"
              render={({ field }) => (
                <Select
                  {...field}
                  options={[
                    { value: 'single_choice', label: 'Single Choice' },
                    { value: 'multiple_choice', label: 'Multiple Choice' },
                    { value: 'nomination', label: 'Nomination' },
                    { value: 'team_choice', label: 'Team Choice' },
                  ]}
                />
              )}
            />
          </Form.Item>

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
        </div>

        <div className="form-grid two-columns">
          <Form.Item
            label="Minimum Selections"
            validateStatus={errors.min_selections ? 'error' : undefined}
            help={errors.min_selections?.message}
          >
            <Controller
              control={control}
              name="min_selections"
              render={({ field }) => <InputNumber {...field} min={0} className="full-width" />}
            />
          </Form.Item>

          <Form.Item
            label="Maximum Selections"
            validateStatus={errors.max_selections ? 'error' : undefined}
            help={errors.max_selections?.message}
          >
            <Controller
              control={control}
              name="max_selections"
              render={({ field }) => <InputNumber {...field} min={1} className="full-width" />}
            />
          </Form.Item>
        </div>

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

        <Form.Item
          label="Tie Breaking Rule"
          validateStatus={errors.tie_breaking_rule ? 'error' : undefined}
          help={errors.tie_breaking_rule?.message}
        >
          <Controller
            control={control}
            name="tie_breaking_rule"
            render={({ field }) => (
              <Select
                {...field}
                options={[
                  { value: 'declare_multiple_winners', label: 'Declare Multiple Winners' },
                  { value: 'tie_break_vote', label: 'Tie Break Vote' },
                  { value: 'runoff_category', label: 'Runoff Category' },
                  { value: 'manual_decision', label: 'Manual Decision' },
                ]}
              />
            )}
          />
        </Form.Item>

        <div className="switch-list">
          <Controller
            control={control}
            name="allow_self_voting"
            render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} checkedChildren="Self voting" unCheckedChildren="No self voting" />
            )}
          />
          <Controller
            control={control}
            name="results_visible_while_open"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                checkedChildren="Live results visible"
                unCheckedChildren="Hide live results"
              />
            )}
          />
        </div>
      </Form>
    </Drawer>
  );
}
