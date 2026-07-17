import dayjs, { type Dayjs } from 'dayjs';
import { z } from 'zod';
import type { AttendanceSession } from '../../../types/attendance';

const requiredText = (field: string) => z.string().trim().min(1, `${field} is required.`);
const dateValue = z.custom<Dayjs>((value) => dayjs.isDayjs(value), 'A valid date and time is required.');

export const attendanceSessionSchema = z
  .object({
    session_name: requiredText('Session name').max(140, 'Session name is too long.'),
    session_type: requiredText('Session type').max(100, 'Session type is too long.'),
    opens_at: dateValue,
    closes_at: dateValue,
    status: z.enum(['draft', 'scheduled', 'open', 'closed', 'cancelled']),
    allows_multiple_entries: z.boolean(),
    is_primary: z.boolean(),
    is_eligibility_session: z.boolean(),
    is_mandatory_for_presence: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (!values.closes_at.isAfter(values.opens_at)) {
      ctx.addIssue({
        code: 'custom',
        path: ['closes_at'],
        message: 'Closing time must be later than opening time.',
      });
    }
  });

export type AttendanceSessionFormValues = z.infer<typeof attendanceSessionSchema>;

export const defaultAttendanceSessionValues: AttendanceSessionFormValues = {
  session_name: 'General Attendance',
  session_type: 'general_attendance',
  opens_at: dayjs().hour(8).minute(0).second(0),
  closes_at: dayjs().hour(17).minute(0).second(0),
  status: 'draft',
  allows_multiple_entries: false,
  is_primary: false,
  is_eligibility_session: true,
  is_mandatory_for_presence: false,
};

export function attendanceSessionToFormValues(session: AttendanceSession): AttendanceSessionFormValues {
  return {
    session_name: session.session_name,
    session_type: session.session_type,
    opens_at: dayjs(session.opens_at),
    closes_at: dayjs(session.closes_at),
    status: session.status,
    allows_multiple_entries: session.allows_multiple_entries,
    is_primary: session.is_primary,
    is_eligibility_session: session.is_eligibility_session,
    is_mandatory_for_presence: session.is_mandatory_for_presence,
  };
}
