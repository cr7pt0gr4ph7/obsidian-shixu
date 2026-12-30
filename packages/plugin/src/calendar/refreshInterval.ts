// How often calendar feeds are refreshed without the user asking for it ("Refresh interval" on the page "External calendars")
import { tr } from "@quiet-tasks/i18n";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** The choices in their order; `ms`: refreshed at start and again after this long, null: not again */
const INTERVALS = {
  manual: null,
  startup: null,
  "30s": 30 * SECOND,
  "1m": MINUTE,
  "5m": 5 * MINUTE,
  "15m": 15 * MINUTE,
  "30m": 30 * MINUTE,
  "1h": HOUR,
  "2h": 2 * HOUR,
  "3h": 3 * HOUR,
  "6h": 6 * HOUR,
  "12h": 12 * HOUR,
  "24h": 24 * HOUR,
} as const satisfies Record<string, number | null>;

export type CalendarRefreshInterval = keyof typeof INTERVALS;
export const CALENDAR_REFRESH_INTERVALS = Object.keys(INTERVALS) as CalendarRefreshInterval[];
export const DEFAULT_CALENDAR_REFRESH_INTERVAL: CalendarRefreshInterval = "30m";

/** How often the plugin looks whether a refresh is due: often enough for the shortest interval */
export const REFRESH_CHECK_INTERVAL = 5 * SECOND;

/** A saved interval, or the default if it is none of the choices */
// @tg: implements:: [[openspec:calendar-events#Refresh interval]]
export function toCalendarRefreshInterval(value: unknown): CalendarRefreshInterval {
  return CALENDAR_REFRESH_INTERVALS.includes(value as CalendarRefreshInterval) ? (value as CalendarRefreshInterval) : DEFAULT_CALENDAR_REFRESH_INTERVAL;
}

/** Milliseconds after which the feeds are refreshed again; null: only when the user asks, or at start */
export function refreshIntervalMs(interval: CalendarRefreshInterval): number | null {
  return INTERVALS[interval];
}

/** The name of a choice, e.g. "At startup" or "30 min" */
export function refreshIntervalLabel(interval: CalendarRefreshInterval): string {
  if (interval === "manual") return tr("calendar.intervalManual");
  if (interval === "startup") return tr("calendar.intervalStartup");
  const ms = INTERVALS[interval];
  if (ms < MINUTE) return tr("calendar.intervalSeconds", { count: ms / SECOND });
  if (ms < HOUR) return tr("calendar.intervalMinutes", { count: ms / MINUTE });
  return tr("calendar.intervalHours", { count: ms / HOUR });
}
