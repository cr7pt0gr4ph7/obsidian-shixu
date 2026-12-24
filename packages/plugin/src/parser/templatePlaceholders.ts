// Placeholders of templates: relative dates (`📅 {{date+3d}}`) and text placeholders in the core Templates plugin's
// style (`{{date:D MMM}}`, `{{time}}`, `{{title}}`), filled in when a template is used
import { moment as obsidianMoment } from "obsidian";
import { addDays, diffDays, fmtDate, parseDate } from "./dates";

/** A date placeholder as a whole attribute value: `{{date}}`, `{{date+3d}}`, `{{ Date - 2W }}` */
const DATE_VALUE_RE = /^\{\{\s*date\s*(?:([+-])\s*(\d+)\s*([dw])\s*)?\}\}$/i;
/** A date or time placeholder in text, with an optional offset and Moment.js format */
const TEXT_DATE_RE = /\{\{\s*(date|time)\s*(?:([+-])\s*(\d+)\s*([dw])\s*)?(?::([^}\n]*))?\}\}/gi;
const TITLE_RE = /\{\{\s*title\s*\}\}/gi;

/** Obsidian's Moment.js, which its type declarations give as a namespace */
const moment = obsidianMoment as unknown as (input?: Date | string, format?: string) => { format(format: string): string };

const offsetDays = (sign: string, n: string, unit: string) => (sign === "-" ? -1 : 1) * Number(n) * (unit.toLowerCase() === "w" ? 7 : 1);

/**
 * The offset in days that a date placeholder stands for (`{{date-2w}}` → -14), or null when `value` is no date
 * placeholder (a date, another placeholder, nothing)
 */
// @tg: implements:: [[openspec:templates#Date placeholders]]
export function datePlaceholderOffset(value: string | null | undefined): number | null {
  const m = value ? DATE_VALUE_RE.exec(value.trim()) : null;
  if (!m) return null;
  return m[1] ? offsetDays(m[1], m[2], m[3]) : 0;
}

/** The date placeholder the plugin writes for an offset in days: `{{date}}`, `{{date+3d}}`, `{{date-14d}}` */
// @tg: implements:: [[openspec:templates#Date placeholders]]
export function datePlaceholder(offset: number): string {
  if (!offset) return "{{date}}";
  return `{{date${offset > 0 ? "+" : "-"}${Math.abs(offset)}d}}`;
}

/** `day` plus `offset` days, as `YYYY-MM-DD` */
export function shiftDay(day: string, offset: number): string {
  const d = parseDate(day);
  return d ? fmtDate(addDays(d, offset)) : day;
}

/** The offset of `date` from `anchor`, as a date placeholder */
export function relativeDate(anchor: string, date: string): string {
  return datePlaceholder(diffDays(anchor, date));
}

/** What text placeholders are filled in with */
export interface FillValues {
  /** The template's day, `YYYY-MM-DD` */
  day: string;
  /** The name of the list the template is used for, without its folders */
  title: string;
  /** The current time (default: now) */
  now?: Date;
}

/**
 * `text` with its text placeholders filled in: `{{date}}` and `{{date±N<d|w>}}` as `YYYY-MM-DD`, with `:FORMAT` in that
 * Moment.js format; `{{time}}` as `HH:mm` or `{{time:FORMAT}}`; `{{title}}` as the list's name. Anything else in double
 * braces stays as it is.
 */
// @tg: implements:: [[openspec:templates#Text placeholders]]
export function fillPlaceholders(text: string, values: FillValues): string {
  if (!text.includes("{{")) return text;
  const now = values.now ?? new Date();
  return text
    .replace(TEXT_DATE_RE, (whole, kind: string, sign?: string, n?: string, unit?: string, format?: string) => {
      if (kind.toLowerCase() === "time") {
        if (sign) return whole;
        return moment(now).format(format?.trim() || "HH:mm");
      }
      const day = sign && n && unit ? shiftDay(values.day, offsetDays(sign, n, unit)) : values.day;
      return format?.trim() ? moment(day, "YYYY-MM-DD").format(format.trim()) : day;
    })
    .replace(TITLE_RE, () => values.title);
}

/** Whether `text` holds a date placeholder of a template (as a value or in text) */
export function hasDatePlaceholder(text: string): boolean {
  TEXT_DATE_RE.lastIndex = 0;
  return [...text.matchAll(TEXT_DATE_RE)].some((m) => m[1].toLowerCase() === "date");
}
