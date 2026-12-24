// A list's defaults for new tasks: the default date and default tags kept in the list file's frontmatter
import { addDays, fmtDate, parseDate, parseDateOrToday } from "@quiet-tasks/utilities/dates";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";

/** A list's defaults for new tasks; `date` is a canonical default date (see `parseDefaultDate`) */
export interface ListDefaults {
  date: string | null;
  tags: string[];
}

export const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

/**
 * A default date as written in a list file, in its canonical form: `today`, `tomorrow`, `in N days` (N from 1 to 365),
 * a lower-case weekday name or a calendar date `YYYY-MM-DD`. Read case-insensitively, the same in every interface
 * language; anything else gives null.
 */
// @tg: implements:: [[openspec:task-lists#List defaults in the frontmatter]]
export function parseDefaultDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (v === "today" || v === "tomorrow") return v;
  if ((WEEKDAYS as readonly string[]).includes(v)) return v;
  const m = /^in (\d{1,3}) days?$/.exec(v);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 365) return `in ${n} days`;
  }
  const day = parseDate(v);
  return day && fmtDate(day);
}

/** Whether a canonical default date is a calendar date rather than one counted from the day a task is made */
export const isCalendarDate = (date: string | null): date is string => !!date && /^\d/.test(date);

/**
 * The calendar date (`YYYY-MM-DD`) a canonical default date stands for on the day `now`; a weekday is 1 to 7 days
 * ahead. "" for a calendar date that has passed: a new task should not start overdue
 */
// @tg: implements:: [[openspec:task-lists#List defaults in the frontmatter]]
export function resolveDefaultDate(date: string, now: string): string {
  if (isCalendarDate(date)) return date < now ? "" : date;
  const d = parseDateOrToday(now);
  if (date === "today") return now;
  if (date === "tomorrow") return fmtDate(addDays(d, 1));
  const m = /^in (\d+) days$/.exec(date);
  if (m) return fmtDate(addDays(d, Number(m[1])));
  const wd = (WEEKDAYS as readonly string[]).indexOf(date);
  if (wd >= 0) return fmtDate(addDays(d, (wd - d.getDay() + 7) % 7 || 7));
  return now;
}

/**
 * Default tags as written in a list file: a YAML list or one text with tags separated by spaces or commas, each with
 * or without a leading `#`. Entries that are not valid tags are skipped, and repeated tags (ignoring case) kept once.
 */
// @tg: implements:: [[openspec:task-lists#List defaults in the frontmatter]]
export function parseDefaultTags(value: unknown): string[] {
  const items: unknown[] = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[\s,，]+/) : [];
  const tags: string[] = [];
  for (const item of items) {
    if (typeof item !== "string" && typeof item !== "number" && typeof item !== "boolean") continue;
    const tag = String(item).trim().replace(/^#+/, "");
    if (tag && isValidTag(tag)) tags.push(tag);
  }
  return mergeTags([], tags);
}

/** Tags of a tags input (`#a #b`, `a, b`) without `#`; invalid ones are skipped */
export function tagsOfInput(text: string): string[] {
  return parseDefaultTags(text);
}

/** `a` followed by the tags of `b` that `a` doesn't have yet, ignoring case; the first spelling is kept */
export function mergeTags(a: string[], b: string[]): string[] {
  const seen = new Set(a.map((t) => t.toLowerCase()));
  const out = [...a];
  for (const t of b) {
    if (seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
  }
  return out;
}

/** Plain scalars that YAML would not read back as the same text (booleans, null, numbers) */
const YAML_NON_STRING = /^(?:true|false|yes|no|on|off|y|n|null|~|[-+]?\.?\d.*|[-+]?\.(?:inf|nan))$/i;

/** Default tags written as one line: a YAML flow list without `#`, e.g. `[out, errand]`; a tag YAML would not read as text is quoted */
// @tg: implements:: [[openspec:task-lists#Writing the list defaults]]
export function formatDefaultTags(tags: string[]): string {
  return `[${tags.map((t) => (YAML_NON_STRING.test(t) ? `"${t.replace(/["\\]/g, "\\$&")}"` : t)).join(", ")}]`;
}
