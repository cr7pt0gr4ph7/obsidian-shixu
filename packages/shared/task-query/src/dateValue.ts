// Date values of the search query language: reading a value's text (hyphenated English words, the same words in
// quotes with spaces, Chinese date words), writing its canonical text, and resolving it to a first and last day
import { addDays, addMonthsClamped, fmtDate, pad, parseDate } from "@quiet-tasks/utilities/dates";
import { DATE_WORDS, DayWordKey, mondayOf, monthDayDate, resolveDayWord, resolveWeekday, WEEKDAY_KEYS } from "@quiet-tasks/task-parser/quickAdd/dateWords";
import type { DateValue, DayValue, WeekdayName } from "./types";

/** Languages whose date words a query reads, whatever quick add's settings: a stored query must not depend on them */
const QUERY_DATE_LANGS = ["en", "zh"] as const;

/** Normalized spelling of a value: lower case, whitespace runs joined by hyphens */
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "-");

/** Day words mapped to their node, from the shared tables (English hyphenated, Chinese as written) */
const DAY_WORDS: Map<string, DayValue> = (() => {
  const m = new Map<string, DayValue>();
  const nodeOf: Record<DayWordKey, DayValue> = {
    today: { kind: "named", name: "today" },
    tomorrow: { kind: "named", name: "tomorrow" },
    yesterday: { kind: "named", name: "yesterday" },
    dayAfterTomorrow: { kind: "offset", n: 2, unit: "d" },
    inThreeDays: { kind: "offset", n: 3, unit: "d" },
    endOfMonth: { kind: "named", name: "end-of-month" },
    weekend: { kind: "weekend", prefix: null },
    thisWeekend: { kind: "weekend", prefix: "this" },
    comingWeekend: { kind: "weekend", prefix: "coming" },
    nextWeekend: { kind: "weekend", prefix: "next" },
  };
  for (const lang of QUERY_DATE_LANGS) {
    const words = DATE_WORDS[lang];
    for (const key of Object.keys(nodeOf) as DayWordKey[]) for (const w of words[key]) m.set(norm(w), nodeOf[key]);
    for (let i = 0; i < 7; i++) {
      const weekday = WEEKDAY_KEYS[i] as WeekdayName;
      for (const w of words[WEEKDAY_KEYS[i]]) {
        const sep = lang === "zh" ? "" : "-";
        m.set(norm(w), { kind: "weekday", weekday, prefix: null });
        for (const p of words.this) m.set(norm(p + sep + w), { kind: "weekday", weekday, prefix: null });
        for (const p of words.next) m.set(norm(p + sep + w), { kind: "weekday", weekday, prefix: "next" });
        for (const p of words.coming) m.set(norm(p + sep + w), { kind: "weekday", weekday, prefix: "coming" });
      }
    }
  }
  return m;
})();

/** Read a single day, or null */
function readDay(s: string): DayValue | null {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) {
    const date = `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}`;
    return parseDate(date) ? { kind: "date", date } : null;
  }
  m = /^([+-])(\d{1,4})([dwm])$/.exec(s);
  if (m) {
    const n = Number(m[2]);
    return { kind: "offset", n: m[1] === "-" && n ? -n : n, unit: m[3] as "d" | "w" | "m" };
  }
  m = /^(\d{1,2})\/(\d{1,2})$/.exec(s) ?? /^(\d{1,2})月(\d{1,2})[日号]$/.exec(s);
  if (m) {
    const month = Number(m[1]);
    const day = Number(m[2]);
    // Checked against a leap year, so that 2/29 can be searched for
    return monthDayDate(month, day, new Date(2024, 0, 1), false) ? { kind: "md", month, day } : null;
  }
  return DAY_WORDS.get(s) ?? null;
}

/** Read the text of a date value (the value of `date:` and the other date operators), or null when it is none */
// @tg: implements:: [[openspec:search-query#Date values]]
export function readDateValue(text: string): DateValue | null {
  const s = norm(text);
  if (!s) return null;
  if (s === "none" || s === "any") return { kind: s };
  let m = /^(<=|>=|<|>)(.+)$/.exec(s);
  if (m) {
    const day = readDay(m[2]);
    return day ? { kind: "cmp", op: m[1] as "<" | "<=" | ">" | ">=", day } : null;
  }
  const dots = s.indexOf("..");
  if (dots > 0) {
    const from = readDay(s.slice(0, dots));
    const to = readDay(s.slice(dots + 2));
    return from && to ? { kind: "range", from, to } : null;
  }
  m = /^(this|next|last)-(week|month|year)$/.exec(s);
  if (m) return { kind: "period", rel: m[1] as "this" | "next" | "last", unit: m[2] as "week" | "month" | "year" };
  m = /^(next|last)-(\d{1,4})([dwm])$/.exec(s);
  if (m) return { kind: "count", rel: m[1] as "next" | "last", n: Number(m[2]), unit: m[3] as "d" | "w" | "m" };
  m = /^(\d{4})-(\d{1,2})$/.exec(s);
  if (m) {
    const month = Number(m[2]);
    return month >= 1 && month <= 12 ? { kind: "month", year: Number(m[1]), month } : null;
  }
  if (/^\d{4}$/.test(s)) return { kind: "year", year: Number(s) };
  const day = readDay(s);
  return day ? { kind: "day", day } : null;
}

function writeDay(d: DayValue): string {
  switch (d.kind) {
    case "date":
      return d.date;
    case "offset":
      return (d.n < 0 ? "-" : "+") + Math.abs(d.n) + d.unit;
    case "md":
      return `${d.month}/${d.day}`;
    case "named":
      return d.name;
    case "weekday":
      return d.prefix ? `${d.prefix}-${d.weekday}` : d.weekday;
    case "weekend":
      return d.prefix ? `${d.prefix}-weekend` : "weekend";
  }
}

/** The canonical text of a date value */
// @tg: implements:: [[openspec:search-query#Canonical query text]] {confidence: partial}
export function writeDateValue(v: DateValue): string {
  switch (v.kind) {
    case "day":
      return writeDay(v.day);
    case "period":
      return `${v.rel}-${v.unit}`;
    case "count":
      return `${v.rel}-${v.n}${v.unit}`;
    case "month":
      return `${v.year}-${pad(v.month)}`;
    case "year":
      return String(v.year);
    case "cmp":
      return v.op + writeDay(v.day);
    case "range":
      return `${writeDay(v.from)}..${writeDay(v.to)}`;
    case "none":
    case "any":
      return v.kind;
  }
}

/** A date value resolved against a day: the days from `from` to `to` (`null`: open), or the presence of the date */
export type ResolvedDates =
  | { kind: "span"; from: string | null; to: string | null; cmp: boolean }
  | { kind: "nothing" }
  | { kind: "none" }
  | { kind: "any" };

function resolveDay(d: DayValue, t: Date): Date | null {
  switch (d.kind) {
    case "date":
      return parseDate(d.date);
    case "offset":
      if (d.unit === "d") return addDays(t, d.n);
      if (d.unit === "w") return addDays(t, 7 * d.n);
      return addMonthsClamped(t, d.n);
    case "md":
      return monthDayDate(d.month, d.day, t, false);
    case "named":
      return resolveDayWord(d.name === "end-of-month" ? "endOfMonth" : d.name, t);
    case "weekday":
      return resolveWeekday(WEEKDAY_KEYS.indexOf(d.weekday), t, d.prefix);
    case "weekend":
      return resolveDayWord(d.prefix === "this" ? "thisWeekend" : d.prefix === "next" ? "nextWeekend" : d.prefix === "coming" ? "comingWeekend" : "weekend", t);
  }
}

/** Resolve a date value against the day `now` (`YYYY-MM-DD`); weeks run from Monday to Sunday */
// @tg: implements:: [[openspec:search-query#Date values]]
export function resolveDateValue(v: DateValue, now: string): ResolvedDates {
  const t = parseDate(now) ?? new Date();
  const span = (from: Date | null, to: Date | null, cmp = false): ResolvedDates => ({ kind: "span", from: from && fmtDate(from), to: to && fmtDate(to), cmp });
  switch (v.kind) {
    case "none":
    case "any":
      return { kind: v.kind };
    case "day": {
      const d = resolveDay(v.day, t);
      return d ? span(d, d) : { kind: "nothing" };
    }
    case "period": {
      const step = v.rel === "this" ? 0 : v.rel === "next" ? 1 : -1;
      if (v.unit === "week") {
        const monday = addDays(mondayOf(t), 7 * step);
        return span(monday, addDays(monday, 6));
      }
      if (v.unit === "month") return span(new Date(t.getFullYear(), t.getMonth() + step, 1), new Date(t.getFullYear(), t.getMonth() + step + 1, 0));
      return span(new Date(t.getFullYear() + step, 0, 1), new Date(t.getFullYear() + step, 11, 31));
    }
    case "count": {
      const n = v.rel === "next" ? v.n : -v.n;
      const other = v.unit === "d" ? addDays(t, n) : v.unit === "w" ? addDays(t, 7 * n) : addMonthsClamped(t, n);
      return v.rel === "next" ? span(t, other) : span(other, t);
    }
    case "month":
      return span(new Date(v.year, v.month - 1, 1), new Date(v.year, v.month, 0));
    case "year":
      return span(new Date(v.year, 0, 1), new Date(v.year, 11, 31));
    case "cmp": {
      const d = resolveDay(v.day, t);
      if (!d) return { kind: "nothing" };
      switch (v.op) {
        case "<":
          return span(null, addDays(d, -1), true);
        case "<=":
          return span(null, d, true);
        case ">":
          return span(addDays(d, 1), null, true);
        case ">=":
          return span(d, null, true);
      }
      break;
    }
    case "range": {
      const from = resolveDay(v.from, t);
      const to = resolveDay(v.to, t);
      if (!from || !to || to < from) return { kind: "nothing" };
      return span(from, to);
    }
  }
  return { kind: "nothing" };
}
