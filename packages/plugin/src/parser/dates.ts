// Dates: parsing, formatting and arithmetic (end-of-month clamping, timezone-safe) and repeat rules
import { tr } from "#obsidian-plugin/i18n";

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

/** Short weekday name of `Date.getDay()`'s day (0 = Sunday): 周三 / Wed */
export const weekdayShort = (day: number): string => tr("date.weekdaysShort", { returnObjects: true })[day];

const monthName = (monthIndex: number): string => tr("date.monthsShort", { returnObjects: true })[monthIndex];

/** Year-month heading: 2026年12月 / Dec 2026 */
export function fmtMonth(year: number, monthIndex: number): string {
  const month = monthIndex + 1;
  return tr("date.monthYear", { year, month, monthName: monthName(monthIndex) });
}

/** Month-day: 12月9日 / Dec 9 */
export function fmtMonthDay(d: Date): string {
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return tr("date.monthDay", { month, day, monthName: monthName(d.getMonth()) });
}

/** Today / tomorrow / day after tomorrow / yesterday / day before yesterday / weekday / M/D weekday */
export function humanDate(dateStr: string, now: string = today()): string {
  if (dateStr === now) return tr("common.today");
  const d = parseDate(dateStr);
  const t = parseDate(now);
  if (!d || !t) return dateStr;
  const diff = diffDays(now, dateStr);
  if (diff === 1) return tr("common.tomorrow");
  if (diff === 2) return tr("common.in2Days");
  if (diff === -1) return tr("date.yesterday");
  if (diff === -2) return tr("date.twoDaysAgo");
  if (diff > 2 && diff < 7) return weekdayShort(d.getDay());
  if (d.getFullYear() !== t.getFullYear()) {
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }
  return `${d.getMonth() + 1}/${d.getDate()} ${weekdayShort(d.getDay())}`;
}

/** Incomplete and dated before the reference day → number of days postponed (positive integer); otherwise 0 */
export function overdueDays(dateStr: string | null, now: string = today()): number {
  if (!dateStr) return 0;
  const diff = diffDays(dateStr, now);
  return diff > 0 ? diff : 0;
}

const WEEKDAY_NAME = "(?:mon(?:days?)?|tue(?:s(?:days?)?)?|wed(?:nesdays?)?|thu(?:rs?(?:days?)?)?|fri(?:days?)?|sat(?:urdays?)?|sun(?:days?)?)";
const MONTH_NAME =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NTH = "(?:\\d{1,2}(?:st|nd|rd|th)|first|second|third)";
const WORD_END = "(?![\\p{L}\\p{N}_-])";
/** `Monday`, `January`, `the 15th`, `the last`, `the 2nd Tuesday`, `the 2nd last Friday` */
const ON_ITEM = `(?:the\\s+)?(?:(?:${NTH}(?:\\s+last)?|last)(?:\\s+(?:${WEEKDAY_NAME}|(?:week)?days?))?|${WEEKDAY_NAME}|weekdays?|${MONTH_NAME})${WORD_END}`;
const HOUR = `\\d{1,2}(?::\\d{2})?(?:\\s*[ap]m)?${WORD_END}`;
const LIST_SEP = "(?:\\s*,\\s*|\\s+)(?:(?:and|or)\\s+)?";
const UNTIL_DATE = `(?:\\d{4}-\\d{1,2}-\\d{1,2}|${MONTH_NAME}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH_NAME}(?:,?\\s*\\d{4})?)`;

const STANDARD_REPEAT_RE = /^every\s+(?:(\d+)\s+)?(day|weekday|week|month|year)s?\b/i;
/** One part the Obsidian Tasks plugin allows after a standard rule; any other words after the rule are not part of it */
const REPEAT_CONTINUATION_RE = new RegExp(
  `\\s+(?:(?:on|in)\\s+${ON_ITEM}(?:${LIST_SEP}${ON_ITEM})*|at\\s+${HOUR}(?:${LIST_SEP}${HOUR})*|until\\s+${UNTIL_DATE}|for\\s+\\d+\\s+times?|when\\s+done)${WORD_END}`,
  "iuy"
);

type RepeatUnit = "day" | "weekday" | "week" | "month" | "year";

/**
 * The standard rule at the start of `text` with the continuations after it (`on the 15th`, `until June 30, 2027`,
 * `when done`): `text` as it is written, but the standard rule in lower case. Continuations only count while they
 * follow the rule directly in `written`, the line `text` comes from before other attributes were taken out of it.
 */
// @tg: implements:: [[openspec:task-file-format#Repeat rule syntax]] {confidence: partial}
export function leadingRepeatRule(text: string, written: string = text): { text: string; interval: number; unit: RepeatUnit; continued: boolean } | null {
  const m = STANDARD_REPEAT_RE.exec(text);
  if (!m) return null;
  let end = m[0].length;
  for (;;) {
    REPEAT_CONTINUATION_RE.lastIndex = end;
    const part = REPEAT_CONTINUATION_RE.exec(text);
    if (!part || !written.includes(text.slice(0, end + part[0].length))) break;
    end += part[0].length;
  }
  return {
    text: m[0].toLowerCase() + text.slice(m[0].length, end),
    interval: Math.max(1, Number(m[1] || 1)),
    unit: m[2].toLowerCase() as RepeatUnit,
    continued: end > m[0].length,
  };
}

/** A rule that is a standard rule, with or without continuations; null for custom rules */
function standardRepeat(rule: string) {
  const trimmed = rule.trim();
  const r = leadingRepeatRule(trimmed);
  return r && r.text.length === trimmed.length ? r : null;
}

/** Compute the next date from a repeat rule (continuations such as `on the 15th` are not evaluated): advance from the original date by the period, clamping to month end; if still not after today, advance into the future */
// @tg: implements:: [[openspec:recurrence#Next occurrence date]] {confidence: partial}
export function nextOccurrence(rule: string, from: string, now: string = today()): string | null {
  const base = parseDate(from) || parseDate(now);
  const n = parseDate(now);
  if (!base || !n) return null;
  const r = standardRepeat(rule);
  if (!r) return fmtDate(addDays(base, 1));
  const n2 = r.interval;

  const stepAt = (k: number): Date => {
    switch (r.unit) {
      case "day":
        return addDays(base, n2 * k);
      case "weekday": {
        let cur = base;
        let count = n2 * k;
        while (count > 0) {
          cur = addDays(cur, 1);
          const wd = cur.getDay();
          if (wd !== 0 && wd !== 6) count--;
        }
        return cur;
      }
      case "week":
        return addDays(base, 7 * n2 * k);
      case "month":
        return addMonthsClamped(base, n2 * k);
      case "year":
        return addMonthsClamped(base, 12 * n2 * k);
      default:
        return addDays(base, k);
    }
  };

  let k = 1;
  let next = stepAt(k);
  while (next <= n && k < 1000) {
    k++;
    next = stepAt(k);
  }
  return fmtDate(next);
}

// @tg: implements:: [[openspec:recurrence#Human-readable rule names]]
export function humanRepeat(rule: string | null): string {
  if (!rule) return "";
  const r = standardRepeat(rule);
  // A name such as "Monthly" would hide the continuation
  if (!r || r.continued) return rule;
  return r.interval > 1 ? tr(`repeat.everyN.${r.unit}`, { n: r.interval }) : tr(`repeat.every.${r.unit}`);
}

/** The single-period rule (every day / weekday / week / month / year) a rule is or starts with (`every month on the 15th` → `every month`); others (including every 2 weeks etc.) return null */
// @tg: implements:: [[openspec:recurrence#Standard repeat rules]]
export function canonicalRepeat(rule: string | null): string | null {
  if (!rule) return null;
  const r = standardRepeat(rule);
  return r && r.interval === 1 ? `every ${r.unit}` : null;
}
