// Reading calendar feeds (RFC 5545) with ical.js: the events of a feed and their occurrences on the days a board shows.
// Unreadable events, cancelled events and the plugin's own exported tasks are skipped.
import ICAL from "ical.js";
import { addDays, fmtDate, parseDateOrToday } from "../parser/dates";
import { floatingToEpoch, ianaZone, zonedToEpoch, type WallTime } from "./zones";

/** How a time of an event is to be read */
type ZoneRef = { kind: "utc" } | { kind: "floating" } | { kind: "zone"; tzid: string };

interface FeedEvent {
  event: ICAL.Event;
  startZone: ZoneRef;
  endZone: ZoneRef;
}

/** A feed read into its events, ready to expand into occurrences */
export interface ParsedFeed {
  events: FeedEvent[];
  /** Zone definitions the feed carries, by `TZID` */
  zones: Map<string, ICAL.Timezone>;
}

/** An occurrence of an event: all-day with dates (end exclusive), or timed with instants in milliseconds */
export interface Occurrence {
  /** Unique within the feed: the event's identifier and the occurrence's start */
  key: string;
  uid: string;
  title: string;
  location: string;
  description: string;
  allDay: boolean;
  /** All-day: first date; timed: the date the event starts on the device */
  startDate: string;
  /** All-day: the day after the last date */
  endDate: string;
  /** Timed: start and end instants */
  start: number;
  end: number;
}

/** Thrown when a text is not a calendar feed at all */
export class NotACalendarError extends Error {
  constructor() {
    super("not a calendar");
  }
}

/** The plugin's own task export marks its events with this identifier suffix */
const OWN_EXPORT_SUFFIX = "@quiet-tasks";

function zoneOf(prop: ICAL.Property | null): ZoneRef {
  if (!prop) return { kind: "floating" };
  const tzid = prop.getParameter("tzid");
  const value = prop.getFirstValue() as ICAL.Time | null;
  if (value && value.zone === ICAL.Timezone.utcTimezone) return { kind: "utc" };
  if (typeof tzid === "string" && tzid) return { kind: "zone", tzid };
  return { kind: "floating" };
}

function cancelled(c: ICAL.Component): boolean {
  return String(c.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED";
}

/**
 * Read a feed's text. Throws `NotACalendarError` for a text that is no calendar (e.g. a web page); events that
 * cannot be read are left out.
 */
// @tg: implements:: [[openspec:calendar-events#Events from the plugin's own export]]
// @tg: implements:: [[openspec:calendar-events#Feed errors]] {confidence: partial}
export function parseFeed(text: string): ParsedFeed {
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new NotACalendarError();
  let root: ICAL.Component;
  try {
    const jcal = ICAL.parse(text);
    root = new ICAL.Component(Array.isArray(jcal[0]) ? jcal[0] : jcal);
  } catch {
    throw new NotACalendarError();
  }
  const zones = new Map<string, ICAL.Timezone>();
  for (const vtz of root.getAllSubcomponents("vtimezone")) {
    try {
      const tz = new ICAL.Timezone(vtz);
      if (tz.tzid) zones.set(tz.tzid, tz);
    } catch {
      // A zone definition that cannot be read: its events fall back to the zone's name
    }
  }
  const masters = new Map<string, FeedEvent>();
  const exceptions: ICAL.Component[] = [];
  const events: FeedEvent[] = [];
  for (const vevent of root.getAllSubcomponents("vevent")) {
    try {
      const uid = String(vevent.getFirstPropertyValue("uid") ?? "");
      if (uid.endsWith(OWN_EXPORT_SUFFIX)) continue;
      const dtstart = vevent.getFirstProperty("dtstart");
      if (!dtstart || !dtstart.getFirstValue()) continue;
      if (vevent.hasProperty("recurrence-id")) {
        exceptions.push(vevent);
        continue;
      }
      if (cancelled(vevent)) continue;
      const startZone = zoneOf(dtstart);
      const dtend = vevent.getFirstProperty("dtend");
      const ev: FeedEvent = { event: new ICAL.Event(vevent), startZone, endZone: dtend ? zoneOf(dtend) : startZone };
      events.push(ev);
      if (uid) masters.set(uid, ev);
    } catch {
      // Unreadable event: skipped
    }
  }
  for (const ex of exceptions) {
    try {
      const uid = String(ex.getFirstPropertyValue("uid") ?? "");
      const master = masters.get(uid);
      if (master && master.event.isRecurring()) master.event.relateException(ex);
      else if (!cancelled(ex)) {
        const startZone = zoneOf(ex.getFirstProperty("dtstart"));
        const dtend = ex.getFirstProperty("dtend");
        events.push({ event: new ICAL.Event(ex), startZone, endZone: dtend ? zoneOf(dtend) : startZone });
      }
    } catch {
      // Unreadable exception: skipped
    }
  }
  return { events, zones };
}

/** The number of events in a feed (a recurring event counts once) */
export function eventCount(feed: ParsedFeed): number {
  return feed.events.length;
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const dateOf = (t: ICAL.Time) => `${t.year}-${pad2(t.month)}-${pad2(t.day)}`;
const wall = (t: ICAL.Time): WallTime => ({ year: t.year, month: t.month, day: t.day, hour: t.hour, minute: t.minute, second: t.second });

/** The instant of a time of an event, read by its zone */
// @tg: implements:: [[openspec:calendar-events#Event times]]
function toEpoch(t: ICAL.Time, zone: ZoneRef, feed: ParsedFeed): number {
  if (zone.kind === "utc") return Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second);
  if (zone.kind === "zone") {
    const iana = ianaZone(zone.tzid);
    if (iana) return zonedToEpoch(wall(t), iana);
    const def = feed.zones.get(zone.tzid);
    if (def) {
      try {
        const z = ICAL.Time.fromData({ ...wall(t), isDate: false }, def);
        return z.toUnixTime() * 1000;
      } catch {
        // Fall through to the written time
      }
    }
  }
  return floatingToEpoch(wall(t));
}

/** Local midnight at the start of the date `d` */
function dayStart(d: string): number {
  return parseDateOrToday(d).getTime();
}

/** Iterations of one recurring event at most, to bound the work for a very long series */
const MAX_ITERATIONS = 20000;

/**
 * The occurrences of a feed's events that fall on one of the days from `from` to `to` (both included), in the
 * device's time zone. Recurring events are expanded only up to `to`, with excluded dates left out and moved or
 * changed occurrences as changed.
 */
// @tg: implements:: [[openspec:calendar-events#Recurring events]]
// @tg: implements:: [[openspec:calendar-events#Events on a day]]
export function occurrencesBetween(feed: ParsedFeed, from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  const rangeStart = dayStart(from);
  const afterTo = fmtDate(addDays(parseDateOrToday(to), 1));
  const rangeEnd = dayStart(afterTo);
  // Occurrences whose written start is well after the range cannot reach it in any time zone (a week leaves room for
  // occurrences that were moved a few days earlier)
  const stopAfter = fmtDate(addDays(parseDateOrToday(to), 7));

  const add = (fe: FeedEvent, item: ICAL.Event, start: ICAL.Time, end: ICAL.Time | null, key: string) => {
    if (item.component && cancelled(item.component)) return;
    const base = {
      key,
      uid: item.uid || "",
      title: (item.summary || "").trim(),
      location: (item.location || "").trim(),
      description: String(item.description || "").trim(),
    };
    if (start.isDate) {
      const startDate = dateOf(start);
      let endDate = end && end.isDate ? dateOf(end) : fmtDate(addDays(parseDateOrToday(startDate), 1));
      if (endDate <= startDate) endDate = fmtDate(addDays(parseDateOrToday(startDate), 1));
      if (endDate <= from || startDate >= afterTo) return;
      out.push({ ...base, allDay: true, startDate, endDate, start: dayStart(startDate), end: dayStart(endDate) });
      return;
    }
    const isException = item !== fe.event;
    const sZone = isException ? zoneOf(item.component.getFirstProperty("dtstart")) : fe.startZone;
    const eZone = isException ? (item.component.getFirstProperty("dtend") ? zoneOf(item.component.getFirstProperty("dtend")) : sZone) : fe.endZone;
    const s = toEpoch(start, sZone, feed);
    let e = end ? toEpoch(end, eZone, feed) : s;
    if (e < s) e = s;
    // A timed event covers the days it runs on; one without length is on the day it starts
    const overlaps = e > s ? s < rangeEnd && e > rangeStart : s >= rangeStart && s < rangeEnd;
    if (!overlaps) return;
    out.push({ ...base, allDay: false, startDate: fmtDate(new Date(s)), endDate: fmtDate(new Date(e)), start: s, end: e });
  };

  for (const fe of feed.events) {
    try {
      const ev = fe.event;
      if (!ev.isRecurring()) {
        add(fe, ev, ev.startDate, ev.endDate, `${ev.uid}|${ev.startDate.toString()}`);
        continue;
      }
      const it = ev.iterator();
      let next: ICAL.Time | null;
      let n = 0;
      while ((next = it.next()) && n++ < MAX_ITERATIONS) {
        if (dateOf(next) > stopAfter) break;
        const details = ev.getOccurrenceDetails(next);
        add(fe, details.item, details.startDate, details.endDate, `${ev.uid}|${next.toString()}`);
      }
    } catch {
      // An event whose rule cannot be expanded: skipped
    }
  }
  return out;
}
