import { Period } from '../common/enums/billing-period.enum.js';

export function today(timeZone = process.env.APP_TIME_ZONE || 'Asia/Irkutsk') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return [get('year'), get('month'), get('day')].join('-');
}

const dayMs = 86400000;
const months = {
  [Period.Monthly]: 1,
  [Period.Quarterly]: 3,
  [Period.Yearly]: 12,
};
const iso = (date: Date) => date.toISOString().slice(0, 10);
const dayTime = (date: string) => Date.parse(date + 'T00:00:00Z');

export function addDays(date: string, days: number) {
  return iso(new Date(dayTime(date) + days * dayMs));
}

export function occurrence(
  first: string,
  period: Period,
  index: number,
): string | undefined {
  if (period === Period.Weekly) {
    const date = new Date(dayTime(first) + index * 7 * dayMs);
    return date.getUTCFullYear() <= 9999 ? iso(date) : undefined;
  }
  const [year, month, day] = first.split('-').map(Number);
  const target = new Date(
    Date.UTC(year, month - 1 + months[period] * index, 1),
  );
  if (target.getUTCFullYear() > 9999) return undefined;
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return iso(target);
}

export function* unpaidOccurrences(
  first: string,
  period: Period,
  isPaid: (date: string) => boolean,
): Generator<string> {
  for (let index = 0; ; index++) {
    const date = occurrence(first, period, index);
    if (!date) return;
    if (!isPaid(date)) yield date;
  }
}

export function isOccurrence(first: string, period: Period, date: string) {
  if (date < first) return false;
  if (period === Period.Weekly)
    return (dayTime(date) - dayTime(first)) % (7 * dayMs) === 0;
  const [year, month] = date.split('-').map(Number);
  const [firstYear, firstMonth] = first.split('-').map(Number);
  const index = ((year - firstYear) * 12 + month - firstMonth) / months[period];
  return Number.isInteger(index) && occurrence(first, period, index) === date;
}

export function monthEnd(month: string) {
  const [year, index] = month.split('-').map(Number);
  return iso(new Date(Date.UTC(year, index, 0)));
}
