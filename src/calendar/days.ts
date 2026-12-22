// Calendar events as the planning boards show them: the occurrences on one day, with their time range, badge and order
import { addDays, diffDays, fmtDate, pad, parseDateOrToday } from "../parser/dates";
import { tr } from "../i18n";
import type { Occurrence } from "./ics";

/** A calendar event on one day of a board: kept apart from the tasks, so no count, progress, report or statistic sees it */
// @tg: implements:: [[openspec:calendar-events#Events are not tasks]]
export interface DayEvent {
  /** Unique on the day: the feed, the event and the occurrence */
  key: string;
  feedId: string;
  feedName: string;
  color: string;
  /** The title, or "(No title)" */
  title: string;
  location: string;
  description: string;
  /** The day it is shown on */
  date: string;
  /** A timed event (false: an all-day event) */
  timed: boolean;
  /** Shown without a time: an all-day event, or a day that a longer timed event covers from start to end */
  allDay: boolean;
  /** `09:30–10:15`, `22:00–01:00`, `until 01:00`, or "" without a time */
  range: string;
  /** Start time on this day (`09:30`), or null when it started earlier or has no time */
  startTime: string | null;
  /** The hour of the Schedule row it sits in (before clamping), or null without a time */
  hour: number | null;
  /** Sort key among the tasks of the day: "" for all-day, else the time it is shown at */
  sort: string;
  /** For an event over several days: `12/8~12/10 · day 2/3` */
  span: string;
  /** Start and end of the whole event: dates of an all-day event, local times of a timed one */
  startDate: string;
  endDate: string;
  /** The event's date and time range for the details: `2026-12-18 Fri 11:00–12:30` */
  whenStart: number;
  whenEnd: number;
}

/** The feed an occurrence comes from, as boards need it */
export interface FeedInfo {
  id: string;
  name: string;
  color: string;
}

const hm = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** "12/8~12/10 · day 2/3" for a run of dates (first and last included) shown on `day` */
function spanText(first: string, last: string, day: string): string {
  const s = parseDateOrToday(first);
  const e = parseDateOrToday(last);
  const rangeTxt = `${s.getMonth() + 1}/${s.getDate()}~${e.getMonth() + 1}/${e.getDate()}`;
  return tr("view.spanDayOf", { rangeTxt, dayIdx: diffDays(first, day) + 1, totalDays: diffDays(first, last) + 1 });
}

/**
 * The occurrences of a feed shown on the day `day`: an all-day event on each of its dates, a timed event on each day
 * it runs on the device (one that ends at midnight is not on the day that starts then)
 */
// @tg: implements:: [[openspec:calendar-events#Events on a day]]
export function eventsOnDay(occurrences: Occurrence[], feed: FeedInfo, day: string): DayEvent[] {
  const startOf = parseDateOrToday(day).getTime();
  const next = fmtDate(addDays(parseDateOrToday(day), 1));
  const endOf = parseDateOrToday(next).getTime();
  const out: DayEvent[] = [];
  for (const o of occurrences) {
    const base = {
      key: `${feed.id}|${o.key}|${day}`,
      feedId: feed.id,
      feedName: feed.name,
      color: feed.color,
      title: o.title || tr("calendar.noTitle"),
      location: o.location,
      description: o.description,
      date: day,
      whenStart: o.start,
      whenEnd: o.end,
      timed: !o.allDay,
    };
    if (o.allDay) {
      if (!(o.startDate <= day && day < o.endDate)) continue;
      const last = fmtDate(addDays(parseDateOrToday(o.endDate), -1));
      out.push({
        ...base,
        allDay: true,
        range: "",
        startTime: null,
        hour: null,
        sort: "",
        span: last > o.startDate ? spanText(o.startDate, last, day) : "",
        startDate: o.startDate,
        endDate: last,
      });
      continue;
    }
    const onDay = o.end > o.start ? o.start < endOf && o.end > startOf : o.start >= startOf && o.start < endOf;
    if (!onDay) continue;
    const startsToday = o.start >= startOf;
    const endsToday = o.end <= endOf;
    const startDate = fmtDate(new Date(o.start));
    const lastDate = fmtDate(new Date(o.end - 1));
    const span = lastDate > startDate ? spanText(startDate, lastDate, day) : "";
    if (startsToday) {
      const h = new Date(o.start).getHours();
      out.push({ ...base, allDay: false, range: `${hm(o.start)}–${hm(o.end)}`, startTime: hm(o.start), hour: h, sort: hm(o.start), span: endsToday ? "" : span, startDate, endDate: lastDate });
    } else if (endsToday) {
      out.push({ ...base, allDay: false, range: tr("calendar.until", { time: hm(o.end) }), startTime: null, hour: 0, sort: "00:00", span, startDate, endDate: lastDate });
    } else {
      out.push({ ...base, allDay: true, range: "", startTime: null, hour: null, sort: "", span, startDate, endDate: lastDate });
    }
  }
  return out;
}

/** Events in the order of the day: all-day events first, then by time, then by title */
export function sortEvents(events: DayEvent[]): DayEvent[] {
  return [...events].sort((a, b) => (a.sort === b.sort ? a.title.localeCompare(b.title) : a.sort < b.sort ? -1 : 1));
}

/** The compact line of a day card: `3 events · Public holiday · 09:30 Standup · 11:00 Review` */
// @tg: implements:: [[openspec:calendar-events#Events in day cards]]
export function eventLine(events: DayEvent[]): string {
  const parts = [tr("calendar.eventCount", { count: events.length })];
  for (const e of events) parts.push(e.startTime ? `${e.startTime} ${e.title}` : e.range ? `${e.range} ${e.title}` : e.title);
  return parts.join(" · ");
}
