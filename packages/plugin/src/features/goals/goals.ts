// Goals: what a goal note holds (period, state, target, unit), goal links in task lines and list frontmatter,
// goal names, and the date figures of a goal (period label, time left, extending a period)
import { tr } from "../../i18n";
import { diffDays, fmtDate, parseDate } from "../../parser/dates";
import { BUILTIN_GOAL_NAMES, GOAL_PROPERTY_KEYS, type GoalNames, type GoalPropertyKey } from "../../settings";

export type GoalState = "active" | "reached" | "dropped";

/** The kind of a goal's period property: a year (`2027`), a quarter (`2027-Q1`) or a month (`2027-03`) */
export type PeriodKind = "year" | "quarter" | "month";

/** A period property as read: its kind, its canonical text and its first and last day */
export interface Period {
  kind: PeriodKind;
  key: string;
  start: string;
  end: string;
}

/** A goal: a Markdown file in the goal folder */
export interface Goal {
  /** The file name without its extension */
  name: string;
  path: string;
  /** The period property, if it is read and no start or end date is set */
  period: Period | null;
  /** The first day of the goal: the period's or the start date; null for none */
  start: string | null;
  /** The last day of the goal: the period's or the end date; null for none */
  end: string | null;
  /** Whether the goal's dates come from the start and end properties (a custom range) */
  customRange: boolean;
  state: GoalState;
  target: number | null;
  unit: string | null;
  /** Creation time of the note (ms), the last fallback for the neglected mark */
  created: number;
  /** The note's text as last read */
  source: string;
}

const MONTH_RE = /^(\d{4})-(\d{1,2})$/;
const QUARTER_RE = /^(\d{4})-?[qQ]([1-4])$/;
const YEAR_RE = /^(\d{4})$/;

const lastDayOfMonth = (y: number, m: number) => new Date(y, m, 0).getDate();
const pad2 = (n: number) => String(n).padStart(2, "0");

/** A year, quarter or month period from its parts */
export function makePeriod(kind: PeriodKind, year: number, n = 1): Period {
  if (kind === "year") return { kind, key: String(year), start: `${year}-01-01`, end: `${year}-12-31` };
  if (kind === "quarter") {
    const first = (n - 1) * 3 + 1;
    return { kind, key: `${year}-Q${n}`, start: `${year}-${pad2(first)}-01`, end: `${year}-${pad2(first + 2)}-${lastDayOfMonth(year, first + 2)}` };
  }
  return { kind, key: `${year}-${pad2(n)}`, start: `${year}-${pad2(n)}-01`, end: `${year}-${pad2(n)}-${lastDayOfMonth(year, n)}` };
}

/** The period of a period property: `2027`, `2027-Q1` (also `2027Q1`, `2027-q1`) or `2027-03`; null for anything else */
// @tg: implements:: [[openspec:goals#Goal period]]
export function parsePeriod(value: unknown): Period | null {
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  let m = YEAR_RE.exec(text);
  if (m) return makePeriod("year", Number(m[1]));
  m = QUARTER_RE.exec(text);
  if (m) return makePeriod("quarter", Number(m[1]), Number(m[2]));
  m = MONTH_RE.exec(text);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return makePeriod("month", Number(m[1]), Number(m[2]));
  return null;
}

/** The period of the same kind that holds `date` */
export function periodOf(kind: PeriodKind, date: string): Period {
  const [y, m] = date.split("-").map(Number);
  return makePeriod(kind, y, kind === "year" ? 1 : kind === "quarter" ? Math.floor((m - 1) / 3) + 1 : m);
}

/** A date property: `2027-03-31` (or a date the YAML parser read as one); null for anything else */
export function parseDateValue(value: unknown): string | null {
  if (value instanceof Date && !isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  if (typeof value !== "string") return null;
  const d = parseDate(value.trim());
  return d ? fmtDate(d) : null;
}

/** The names a goal property is read under: the configured one first, then the built-in ones */
export function goalPropertyNames(names: GoalNames, key: GoalPropertyKey): string[] {
  return [...new Set([names[key], ...BUILTIN_GOAL_NAMES.map((b) => b[key])])];
}

/** The value of a goal property: under its configured name, else under a built-in name */
function prop(fm: Record<string, unknown>, names: GoalNames, key: GoalPropertyKey): unknown {
  for (const name of goalPropertyNames(names, key)) {
    if (fm[name] !== undefined && fm[name] !== null) return fm[name];
  }
  return undefined;
}

/** The state a state word means (configured words first, then the built-in ones, ignoring case); active for anything else */
// @tg: implements:: [[openspec:goals#Goal state]]
export function parseGoalState(value: unknown, names: GoalNames): GoalState {
  if (typeof value !== "string") return "active";
  const v = value.trim().toLowerCase();
  for (const set of [names, ...BUILTIN_GOAL_NAMES]) {
    if (v === set.reached.toLowerCase()) return "reached";
    if (v === set.dropped.toLowerCase()) return "dropped";
    if (v === set.active.toLowerCase()) return "active";
  }
  return "active";
}

/** The properties of a goal read from its note's frontmatter */
// @tg: implements:: [[openspec:goals#Goal properties]]
// @tg: implements:: [[openspec:goals#Goal period]]
export function readGoalProperties(fm: Record<string, unknown>, names: GoalNames) {
  const startDate = parseDateValue(prop(fm, names, "start"));
  const endDate = parseDateValue(prop(fm, names, "end"));
  const customRange = !!(startDate || endDate);
  const period = customRange ? null : parsePeriod(prop(fm, names, "period"));
  const rawTarget = prop(fm, names, "target");
  const target = typeof rawTarget === "number" ? rawTarget : typeof rawTarget === "string" && /^\s*\d+(?:\.\d+)?\s*$/.test(rawTarget) ? Number(rawTarget) : NaN;
  const rawUnit = prop(fm, names, "unit");
  const unit = typeof rawUnit === "string" || typeof rawUnit === "number" ? String(rawUnit).trim() : "";
  return {
    period,
    start: customRange ? startDate : (period?.start ?? null),
    end: customRange ? endDate : (period?.end ?? null),
    customRange,
    state: parseGoalState(prop(fm, names, "state"), names),
    target: Number.isFinite(target) && target > 0 ? target : null,
    unit: unit || null,
  };
}

/** Characters a goal name cannot contain: those of portable file names and those of wikilink syntax */
export const INVALID_GOAL_NAME_RE = /[\\/:*?"<>|#^[\]]/;

/** Why a goal name is rejected ("empty", "chars" or "exists"), or null if it can be used */
// @tg: implements:: [[openspec:goals#Goal names]]
export function goalNameError(name: string, existing: string[]): "empty" | "chars" | "exists" | null {
  const n = name.trim();
  if (!n) return "empty";
  if (INVALID_GOAL_NAME_RE.test(n)) return "chars";
  if (existing.some((e) => e.toLowerCase() === n.toLowerCase())) return "exists";
  return null;
}

/** The note a wikilink's text points to: without its alias, heading or block part */
export function goalLinkPath(link: string): string {
  return link.split("|")[0].split("#")[0].split("^")[0].trim();
}

/**
 * Goal links in a list's frontmatter property: one wikilink, a plain name, or a list of them, as the link texts
 * (`Ship v2`, `Goals/Ship v2|Ship`); empty for anything else
 */
// @tg: implements:: [[openspec:task-lists#Goals of a list]]
export function frontmatterGoalLinks(value: unknown): string[] {
  const items = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];
  const out: string[] = [];
  for (const item of items) {
    // A YAML flow sequence `[[Ship v2]]` reads as a nested array
    if (Array.isArray(item)) {
      out.push(...frontmatterGoalLinks(item.flat(Infinity)));
      continue;
    }
    if (typeof item !== "string") continue;
    const m = /^\s*\[\[([^\]]+)\]\]\s*$/.exec(item);
    const link = (m ? m[1] : item).trim();
    if (link) out.push(link);
  }
  return out;
}

// ---------- Dates of a goal ----------

/** A number of days in the steps the goals section shows: days up to 13, whole weeks up to 62 days, then months of 30 days */
export function durationStep(days: number): { unit: "days" | "weeks" | "months"; count: number } {
  if (days <= 13) return { unit: "days", count: days };
  if (days <= 62) return { unit: "weeks", count: Math.floor(days / 7) };
  return { unit: "months", count: Math.floor(days / 30) };
}

/** A duration as text, e.g. "3 weeks" */
export function durationText(days: number): string {
  const { unit, count } = durationStep(days);
  return unit === "days" ? tr("goals.days", { count }) : unit === "weeks" ? tr("goals.weeks", { count }) : tr("goals.months", { count });
}

const MONTH_KEYS = [
  "goals.month.jan",
  "goals.month.feb",
  "goals.month.mar",
  "goals.month.apr",
  "goals.month.may",
  "goals.month.jun",
  "goals.month.jul",
  "goals.month.aug",
  "goals.month.sep",
  "goals.month.oct",
  "goals.month.nov",
  "goals.month.dec",
] as const;

/** The label of a goal's period: `2027`, `Q1 2027`, `Mar 2027`, a range, "Until …" or "From …"; null without one */
// @tg: implements:: [[openspec:goals#Goal card]]
export function periodLabel(goal: Pick<Goal, "period" | "start" | "end" | "customRange">): string | null {
  const p = goal.period;
  if (p) {
    const [y, n] = p.key.split(/-Q?/);
    if (p.kind === "year") return y;
    if (p.kind === "quarter") return tr("goals.quarterLabel", { q: Number(n), year: y });
    return tr("goals.monthLabel", { month: tr(MONTH_KEYS[Number(n) - 1]), year: y });
  }
  if (goal.start && goal.end) return `${goal.start} – ${goal.end}`;
  if (goal.end) return tr("goals.until", { date: goal.end });
  if (goal.start) return tr("goals.from", { date: goal.start });
  return null;
}

/** The time to the end of a goal's period on `today`; `ended` while it is over; null without an end */
// @tg: implements:: [[openspec:goals#Time left]]
export function timeLeft(goal: Pick<Goal, "start" | "end">, today: string): { text: string; ended: boolean } | null {
  if (!goal.end) return null;
  if (goal.start && today < goal.start) return { text: tr("goals.startsIn", { duration: durationText(diffDays(today, goal.start)) }), ended: false };
  if (today === goal.end) return { text: tr("goals.endsToday"), ended: false };
  if (today < goal.end) return { text: tr("goals.left", { duration: durationText(diffDays(today, goal.end)) }), ended: false };
  return { text: tr("goals.endedAgo", { duration: durationText(diffDays(goal.end, today)) }), ended: true };
}

/** Whether an active goal's period is over on `today` */
export function periodEnded(goal: Pick<Goal, "end">, today: string): boolean {
  return !!goal.end && goal.end < today;
}

/** The text of the property values a goal is written with (only the ones that are set) */
export interface GoalProps {
  period?: string | null;
  start?: string | null;
  end?: string | null;
  state?: GoalState | null;
  target?: number | null;
  unit?: string | null;
}

/** `[name, value]` lines for the properties of a new goal, in the order of the settings */
export function goalPropertyLines(props: GoalProps, names: GoalNames): [string, string][] {
  const out: [string, string][] = [];
  for (const key of GOAL_PROPERTY_KEYS) {
    const v = props[key];
    if (v === undefined || v === null || v === "") continue;
    out.push([names[key], key === "state" ? names[v as GoalState] : yamlText(String(v))]);
  }
  return out;
}

/** A YAML scalar for a goal property value: quoted where a plain scalar would be read differently */
export function yamlText(value: string): string {
  if (/^[\w\u0080-\uffff][\w\u0080-\uffff .\-/]*$/.test(value) && !/^(true|false|null|yes|no|on|off)$/i.test(value) && !/\s$/.test(value)) return value;
  return JSON.stringify(value);
}
