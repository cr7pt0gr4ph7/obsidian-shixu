// Dates: parsing, formatting and arithmetic (end-of-month clamping, timezone-safe)

/** A number from 0 to 99 with two digits */
export function pad(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The time of day as `HH:MM` */
export function fmtTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** A date written `YYYY-M-D` as `YYYY-MM-DD` */
export function normDate(s: string): string {
  return s.split("-").map((x) => x.padStart(2, "0")).join("-");
}

export function parseDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  const d = new Date(y, mo - 1, da);
  if (isNaN(d.getTime())) return null;
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
  return d;
}

export function parseDateOrToday(s: string | null | undefined): Date {
  return parseDate(s) ?? new Date();
}

export function today(): string {
  return fmtDate(new Date());
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** The position of a day in its week: 0 for Monday to 6 for Sunday */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/** The Monday of the week `d` is in */
export function startOfWeek(d: Date): Date {
  return addDays(d, -weekdayIndex(d));
}

/** The coming Saturday: `d` itself on a Saturday, otherwise the next Saturday after it (6 days ahead on a Sunday) */
// @tg: implements:: [[openspec:task-detail#Quick date buttons]] {confidence: partial}
export function nextSaturday(d: Date): Date {
  return addDays(d, (6 - d.getDay() + 7) % 7);
}

/** Compute b - a in calendar days (uses UTC to avoid DST errors) */
export function diffDays(aStr: string, bStr: string): number {
  const a = parseDate(aStr);
  const b = parseDate(bStr);
  if (!a || !b) return 0;
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86400000);
}

/** Add months and clamp to end of month (1/31 + 1 month → 2/28, instead of overflowing to 3/3) */
export function addMonthsClamped(d: Date, months: number): Date {
  const firstOfTarget = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth() + 1, 0).getDate();
  return new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), Math.min(d.getDate(), lastDay));
}

/** Incomplete and dated before the reference day → number of days postponed (positive integer); otherwise 0 */
export function overdueDays(dateStr: string | null, now: string = today()): number {
  if (!dateStr) return 0;
  const diff = diffDays(dateStr, now);
  return diff > 0 ? diff : 0;
}
