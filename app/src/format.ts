// Dates, times and money follow the browser's own format; months are always words so day and month can't be mixed up.

const locale = () => navigator.language;

/** "16 Nov", or "2 Mar 2027" when the year isn't the current one. */
export function formatDate(date: string, today: string): string {
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(locale(), {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'UTC',
  });
}

/** Times are always on the 24-hour clock ("17:45"), whatever the browser's language. */
const CLOCK = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;

/** "14:30" from a database time "14:30:00". */
export function formatTime(time: string): string {
  return new Date(`2000-01-01T${time}Z`).toLocaleTimeString(locale(), { ...CLOCK, timeZone: 'UTC' });
}

/** "09:00", or "09:00 – 10:30" with a Finish time. */
export function formatTimes(start: string, finish?: string | null): string {
  return finish ? `${formatTime(start)} – ${formatTime(finish)}` : formatTime(start);
}

export function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString(locale(), { style: 'currency', currency });
}

/** "18 Nov, 09:30" in the browser's own format, from a timestamp. */
export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString(locale(), { day: 'numeric', month: 'short', ...CLOCK });
}

/** "November 2026" from "YYYY-MM". */
export function formatMonth(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString(locale(), {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
