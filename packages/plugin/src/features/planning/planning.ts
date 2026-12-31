// Day planning ("Fit my day"): working hours and the placement rule that proposes a start for each task of a day.
// Pure functions without Obsidian imports; times are minutes since midnight.
import { pad } from "@quiet-tasks/utilities/dates";

/** A span of a day in minutes since midnight, `end` exclusive */
export interface Period {
  start: number;
  end: number;
}

/** Where the user moved a block of the preview: to an hour (start at or after it), or to the morning or afternoon */
export type BlockMove = { hour: number } | { half: "morning" | "afternoon" };

export interface PlacementItem {
  id: string;
  /** Length in minutes */
  length: number;
  /** Set when the user moved the block in the preview: it is placed before the others and keeps its place */
  move?: BlockMove;
}

export interface PlacementInput {
  /** Tasks to place, in the order they are taken */
  items: PlacementItem[];
  /** Busy time of the fixed tasks; no break is needed before them */
  busy: Period[];
  /** Working periods, sorted and not overlapping */
  working: Period[];
  /** Minutes left free after every block before the next proposed block */
  breakMinutes: number;
  /** No block starts before this minute (the current time on today, 0 on other days) */
  earliest: number;
}

export interface PlacementResult {
  /** Start minute of each placed task, by id */
  starts: Map<string, number>;
  /** Ids of the tasks for which no start was free, in the order they were tried */
  notFit: string[];
}

export const DAY_MINUTES = 24 * 60;
export const NOON = 12 * 60;
/** Starts are proposed on multiples of this many minutes */
export const STEP = 5;

export const DEFAULT_WORKING_HOURS = "09:00-12:30, 14:00-18:00";
export const DEFAULT_TASK_MINUTES = 30;
export const DEFAULT_BREAK_MINUTES = 10;
export const TASK_MINUTES_RANGE = { min: 5, max: 240 } as const;
export const BREAK_MINUTES_RANGE = { min: 0, max: 60 } as const;

const ceilStep = (m: number) => Math.ceil(m / STEP) * STEP;

/** `HH:MM` (or `H:MM`) as minutes since midnight; `24:00` only where `allowEnd` is set; null if it is not a time */
export function parseClock(s: string, allowEnd = false): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59) return null;
  if (h === 24 && min === 0 && allowEnd) return DAY_MINUTES;
  if (h > 23) return null;
  return h * 60 + min;
}

/** Minutes since midnight as `HH:MM` */
export function fmtClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${pad(h)}:${pad(m)}`;
}

/**
 * Working hours as periods: one or more `HH:MM-HH:MM` separated by commas, each ending after it starts and none
 * overlapping another. Returns null for anything else; empty text is the default working hours.
 */
// @tg: implements:: [[openspec:settings#Day planning settings]]
export function parseWorkingHours(text: string): Period[] | null {
  const src = text.trim() || DEFAULT_WORKING_HOURS;
  const periods: Period[] = [];
  for (const part of src.split(",")) {
    const m = /^\s*([^-\s]+)\s*-\s*([^-\s]+)\s*$/.exec(part);
    if (!m) return null;
    const start = parseClock(m[1]);
    const end = parseClock(m[2], true);
    if (start === null || end === null || end <= start) return null;
    periods.push({ start, end });
  }
  periods.sort((a, b) => a.start - b.start);
  for (let i = 1; i < periods.length; i++) if (periods[i].start < periods[i - 1].end) return null;
  return periods;
}

/** Working hours written in the normal form (`8:00-16:00` → `08:00-16:00`), or null if they are invalid */
export function normalizeWorkingHours(text: string): string | null {
  const periods = parseWorkingHours(text);
  return periods ? periods.map((p) => `${fmtClock(p.start)}-${fmtClock(p.end)}`).join(", ") : null;
}

/** A whole number of minutes within the range, or null */
export function parseMinutes(text: string, range: { min: number; max: number }): number | null {
  if (!/^\s*\d+\s*$/.test(text)) return null;
  const n = Number(text);
  return n >= range.min && n <= range.max ? n : null;
}

interface Occupied extends Period {
  /** A proposed block: the break is also left before it */
  proposed: boolean;
}

/** Whether a block from `s` of `length` minutes fits around the occupied time with the break rule */
function isFree(s: number, length: number, occupied: Occupied[], breakMinutes: number): boolean {
  const e = s + length;
  for (const o of occupied) {
    // After a block, fixed or proposed, the break is left free; before a proposed block too, before a fixed one not
    const before = e + (o.proposed ? breakMinutes : 0) <= o.start;
    const after = s >= o.end + breakMinutes;
    if (!before && !after) return false;
  }
  return true;
}

/** The earliest free start on a step within one of the windows, or null */
function firstFit(length: number, windows: Period[], earliest: number, occupied: Occupied[], breakMinutes: number): number | null {
  for (const w of windows) {
    for (let s = ceilStep(Math.max(w.start, earliest)); s + length <= w.end; s += STEP) {
      if (isFree(s, length, occupied, breakMinutes)) return s;
    }
  }
  return null;
}

/** The working periods of the morning (starting before noon) or of the afternoon (starting at noon or later) */
function halfOfDay(working: Period[], half: "morning" | "afternoon"): Period[] {
  return working.filter((p) => (half === "morning" ? p.start < NOON : p.start >= NOON));
}

/**
 * Propose a start for each task by first fit: blocks the user moved are placed first, at the earliest free start at or
 * after their hour (also outside the working hours) or within the working periods that start in their half of the day; then the
 * other tasks, in order, each at the earliest start on a 5-minute step at which its whole length lies within one
 * working period and free time, at least the break after every block that ends before it. Tasks are never split; a
 * task with no free start is reported and the tasks after it are still tried.
 */
// @tg: implements:: [[openspec:planning-boards#Timetable placement rule]]
// @tg: implements:: [[openspec:planning-boards#Adjusting the timetable preview]]
export function placeTasks(input: PlacementInput): PlacementResult {
  const { items, busy, working, breakMinutes, earliest } = input;
  const occupied: Occupied[] = busy.map((b) => ({ ...b, proposed: false }));
  const starts = new Map<string, number>();
  const notFit = new Set<string>();
  const place = (item: PlacementItem, windows: Period[]) => {
    const s = firstFit(item.length, windows, earliest, occupied, breakMinutes);
    if (s === null) {
      notFit.add(item.id);
      return;
    }
    starts.set(item.id, s);
    occupied.push({ start: s, end: s + item.length, proposed: true });
  };
  for (const item of items) {
    const mv = item.move;
    if (!mv) continue;
    if ("hour" in mv) place(item, [{ start: mv.hour * 60, end: DAY_MINUTES }]);
    else place(item, halfOfDay(working, mv.half));
  }
  for (const item of items) if (!item.move) place(item, working);
  return { starts, notFit: items.filter((i) => notFit.has(i.id)).map((i) => i.id) };
}

/** The day planning settings as used for placing: invalid or missing values fall back to their defaults */
export function planningOptions(s: { workingHours?: unknown; defaultTaskMinutes?: unknown; breakMinutes?: unknown }): {
  working: Period[];
  /** Length of a task without an estimate or duration tag */
  length: number;
  breakMinutes: number;
} {
  const working = (typeof s.workingHours === "string" && parseWorkingHours(s.workingHours)) || parseWorkingHours(DEFAULT_WORKING_HOURS)!;
  const num = (v: unknown, range: { min: number; max: number }, def: number) =>
    typeof v === "number" && Number.isInteger(v) && v >= range.min && v <= range.max ? v : def;
  return {
    working,
    length: num(s.defaultTaskMinutes, TASK_MINUTES_RANGE, DEFAULT_TASK_MINUTES),
    breakMinutes: num(s.breakMinutes, BREAK_MINUTES_RANGE, DEFAULT_BREAK_MINUTES),
  };
}
