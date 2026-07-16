import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export const BUSINESS_TIMEZONE = import.meta.env.VITE_APP_TIMEZONE || 'Asia/Manila';

export function formatManilaDateTime(value: string | Date | null | undefined) {
  if (!value) return 'Not set';
  return dayjs(value).tz(BUSINESS_TIMEZONE).format('MMMM D, YYYY h:mm A');
}

export function nowInBusinessTimezone() {
  return dayjs().tz(BUSINESS_TIMEZONE);
}
