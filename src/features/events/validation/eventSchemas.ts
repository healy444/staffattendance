import dayjs, { type Dayjs } from 'dayjs';
import { z } from 'zod';
import type { EventRecord } from '../../../types/event';

const requiredText = (field: string) => z.string().trim().min(1, `${field} is required.`);
const dateValue = z.custom<Dayjs>((value) => dayjs.isDayjs(value), 'A valid date and time is required.');
const optionalDateValue = z.custom<Dayjs>((value) => value == null || dayjs.isDayjs(value), 'Invalid date and time.').nullable();

export const eventFormSchema = z
  .object({
    event_code: requiredText('Event code').max(80, 'Event code is too long.'),
    title: requiredText('Event title').max(180, 'Event title is too long.'),
    description: z.string().trim().max(1200, 'Description is too long.').nullable(),
    event_type: requiredText('Event type').max(100, 'Event type is too long.'),
    venue: requiredText('Venue').max(180, 'Venue is too long.'),
    event_date: dateValue,
    starts_at: dateValue,
    ends_at: dateValue,
    attendance_opens_at: optionalDateValue,
    attendance_closes_at: optionalDateValue,
    voting_opens_at: optionalDateValue,
    voting_closes_at: optionalDateValue,
    status: z.enum([
      'draft',
      'scheduled',
      'attendance_open',
      'attendance_closed',
      'voting_open',
      'voting_closed',
      'completed',
      'cancelled',
      'archived',
    ]),
    presence_rule: z.enum(['primary_session', 'any_eligibility_session', 'all_mandatory_sessions']),
  })
  .superRefine((values, ctx) => {
    if (!values.ends_at.isAfter(values.starts_at)) {
      ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'End time must be later than start time.' });
    }

    if (
      values.attendance_opens_at &&
      values.attendance_closes_at &&
      !values.attendance_closes_at.isAfter(values.attendance_opens_at)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['attendance_closes_at'],
        message: 'Attendance closing time must be later than opening time.',
      });
    }

    if (values.voting_opens_at && values.voting_closes_at && !values.voting_closes_at.isAfter(values.voting_opens_at)) {
      ctx.addIssue({
        code: 'custom',
        path: ['voting_closes_at'],
        message: 'Voting closing time must be later than opening time.',
      });
    }
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

export function eventToFormValues(event: EventRecord): EventFormValues {
  return {
    event_code: event.event_code,
    title: event.title,
    description: event.description,
    event_type: event.event_type,
    venue: event.venue,
    event_date: dayjs(event.event_date),
    starts_at: dayjs(event.starts_at),
    ends_at: dayjs(event.ends_at),
    attendance_opens_at: event.attendance_opens_at ? dayjs(event.attendance_opens_at) : null,
    attendance_closes_at: event.attendance_closes_at ? dayjs(event.attendance_closes_at) : null,
    voting_opens_at: event.voting_opens_at ? dayjs(event.voting_opens_at) : null,
    voting_closes_at: event.voting_closes_at ? dayjs(event.voting_closes_at) : null,
    status: event.status,
    presence_rule: event.presence_rule,
  };
}

export const defaultEventValues: EventFormValues = {
  event_code: '',
  title: '',
  description: null,
  event_type: 'Staff Meeting',
  venue: '',
  event_date: dayjs(),
  starts_at: dayjs().hour(8).minute(0).second(0),
  ends_at: dayjs().hour(17).minute(0).second(0),
  attendance_opens_at: null,
  attendance_closes_at: null,
  voting_opens_at: null,
  voting_closes_at: null,
  status: 'draft',
  presence_rule: 'any_eligibility_session',
};
