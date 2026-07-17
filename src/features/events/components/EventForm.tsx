import { zodResolver } from '@hookform/resolvers/zod';
import { Button, DatePicker, Form, Input, Select, Space } from 'antd';
import { Controller, useForm } from 'react-hook-form';
import { defaultEventValues, eventFormSchema, type EventFormValues } from '../validation/eventSchemas';

const eventTypeOptions = [
  'General Assembly',
  'Staff Meeting',
  'Cooperative Anniversary',
  'Christmas Party',
  'Training',
  'Seminar',
  'Team Building',
  'Sports Fest',
  'Recognition Program',
  'Cultural Show',
].map((value) => ({ value, label: value }));

interface EventFormProps {
  initialValues?: EventFormValues;
  submitting: boolean;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (values: EventFormValues) => void;
}

export function EventForm({ initialValues, submitting, submitLabel, onCancel, onSubmit }: EventFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: initialValues ?? defaultEventValues,
  });

  return (
    <Form layout="vertical" requiredMark={false} onFinish={handleSubmit(onSubmit)}>
      <div className="form-grid two-columns">
        <Form.Item
          label="Event Code"
          validateStatus={errors.event_code ? 'error' : undefined}
          help={errors.event_code?.message}
        >
          <Controller control={control} name="event_code" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item label="Event Type" validateStatus={errors.event_type ? 'error' : undefined} help={errors.event_type?.message}>
          <Controller
            control={control}
            name="event_type"
            render={({ field }) => <Select {...field} showSearch options={eventTypeOptions} />}
          />
        </Form.Item>
      </div>

      <Form.Item label="Event Title" validateStatus={errors.title ? 'error' : undefined} help={errors.title?.message}>
        <Controller control={control} name="title" render={({ field }) => <Input {...field} />} />
      </Form.Item>

      <Form.Item
        label="Description"
        validateStatus={errors.description ? 'error' : undefined}
        help={errors.description?.message}
      >
        <Controller
          control={control}
          name="description"
          render={({ field }) => <Input.TextArea {...field} value={field.value ?? ''} rows={3} />}
        />
      </Form.Item>

      <div className="form-grid two-columns">
        <Form.Item label="Venue" validateStatus={errors.venue ? 'error' : undefined} help={errors.venue?.message}>
          <Controller control={control} name="venue" render={({ field }) => <Input {...field} />} />
        </Form.Item>

        <Form.Item label="Event Date" validateStatus={errors.event_date ? 'error' : undefined} help={errors.event_date?.message}>
          <Controller control={control} name="event_date" render={({ field }) => <DatePicker {...field} className="full-width" />} />
        </Form.Item>
      </div>

      <div className="form-grid two-columns">
        <Form.Item label="Start Time" validateStatus={errors.starts_at ? 'error' : undefined} help={errors.starts_at?.message}>
          <Controller
            control={control}
            name="starts_at"
            render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
          />
        </Form.Item>

        <Form.Item label="End Time" validateStatus={errors.ends_at ? 'error' : undefined} help={errors.ends_at?.message}>
          <Controller
            control={control}
            name="ends_at"
            render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
          />
        </Form.Item>
      </div>

      <div className="form-grid two-columns">
        <Form.Item
          label="Attendance Opens"
          validateStatus={errors.attendance_opens_at ? 'error' : undefined}
          help={errors.attendance_opens_at?.message}
        >
          <Controller
            control={control}
            name="attendance_opens_at"
            render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
          />
        </Form.Item>

        <Form.Item
          label="Attendance Closes"
          validateStatus={errors.attendance_closes_at ? 'error' : undefined}
          help={errors.attendance_closes_at?.message}
        >
          <Controller
            control={control}
            name="attendance_closes_at"
            render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
          />
        </Form.Item>
      </div>

      <div className="form-grid two-columns">
        <Form.Item
          label="Voting Opens"
          validateStatus={errors.voting_opens_at ? 'error' : undefined}
          help={errors.voting_opens_at?.message}
        >
          <Controller
            control={control}
            name="voting_opens_at"
            render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
          />
        </Form.Item>

        <Form.Item
          label="Voting Closes"
          validateStatus={errors.voting_closes_at ? 'error' : undefined}
          help={errors.voting_closes_at?.message}
        >
          <Controller
            control={control}
            name="voting_closes_at"
            render={({ field }) => <DatePicker {...field} showTime className="full-width" />}
          />
        </Form.Item>
      </div>

      <div className="form-grid two-columns">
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
                  { value: 'attendance_open', label: 'Attendance Open' },
                  { value: 'attendance_closed', label: 'Attendance Closed' },
                  { value: 'voting_open', label: 'Voting Open' },
                  { value: 'voting_closed', label: 'Voting Closed' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'archived', label: 'Archived' },
                ]}
              />
            )}
          />
        </Form.Item>

        <Form.Item
          label="Voting Eligibility Attendance Rule"
          validateStatus={errors.presence_rule ? 'error' : undefined}
          help={errors.presence_rule?.message}
        >
          <Controller
            control={control}
            name="presence_rule"
            render={({ field }) => (
              <Select
                {...field}
                options={[
                  { value: 'primary_session', label: 'Use primary attendance session' },
                  { value: 'any_eligibility_session', label: 'Use any eligibility session' },
                  { value: 'all_mandatory_sessions', label: 'Require all mandatory sessions' },
                ]}
              />
            )}
          />
        </Form.Item>
      </div>

      <Space className="form-actions">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="primary" htmlType="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </Space>
    </Form>
  );
}
