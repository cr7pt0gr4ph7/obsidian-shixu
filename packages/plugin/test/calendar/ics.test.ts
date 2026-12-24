// Unit tests of reading calendar feeds (src/calendar/ics.ts, zones.ts, days.ts): which events fall on a day, recurring
// events, time zones and what is skipped. The device's time zone is set per test through TZ.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parseFeed, occurrencesBetween, eventCount, NotACalendarError } from "#obsidian-plugin/calendar/ics";
import { eventsOnDay, eventLine, sortEvents, type DayEvent } from "#obsidian-plugin/calendar/days";
import { setLang } from "#obsidian-plugin/i18n";
import { ics } from "./fixtures";

const FEED = { id: "f", name: "Team", color: "#3b82f6" };

/** The events of a feed's text on one day, as a board shows them */
function on(text: string, day: string): DayEvent[] {
  const feed = parseFeed(text);
  return sortEvents(eventsOnDay(occurrencesBetween(feed, day, day), FEED, day));
}
const titles = (text: string, day: string) => on(text, day).map((e) => e.title);

const savedTz = process.env.TZ;
function deviceIn(tz: string) {
  process.env.TZ = tz;
}

beforeEach(() => {
  setLang("en");
  deviceIn("Europe/Berlin");
});
afterEach(() => {
  process.env.TZ = savedTz;
});

describe("events on a day", () => {
  // @tg: verifies:: [[openspec:calendar-events#Events on a day#Timed event]]
  it("shows a timed event on its day only", () => {
    const f = ics("UID:a\nSUMMARY:Review\nDTSTART:20261218T093000\nDTEND:20261218T101500");
    expect(on(f, "2026-12-18").map((e) => [e.title, e.range])).toEqual([["Review", "09:30–10:15"]]);
    expect(titles(f, "2026-12-17")).toEqual([]);
    expect(titles(f, "2026-12-19")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Events on a day#All-day event]]
  it("shows an all-day event on its dates up to the day before its end", () => {
    const f = ics("UID:a\nSUMMARY:Holiday\nDTSTART;VALUE=DATE:20261218\nDTEND;VALUE=DATE:20261219");
    expect(on(f, "2026-12-18").map((e) => [e.title, e.allDay, e.range])).toEqual([["Holiday", true, ""]]);
    expect(titles(f, "2026-12-19")).toEqual([]);
    // Whatever the time zone
    deviceIn("America/Los_Angeles");
    expect(titles(f, "2026-12-18")).toEqual(["Holiday"]);
    expect(titles(f, "2026-12-17")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Events on a day#Multi-day event]]
  it("shows a multi-day event on every day with its badge", () => {
    const f = ics("UID:c\nSUMMARY:Conference\nDTSTART;VALUE=DATE:20261208\nDTEND;VALUE=DATE:20261211");
    expect(["07", "08", "09", "10", "11"].map((d) => titles(f, `2026-12-${d}`).length)).toEqual([0, 1, 1, 1, 0]);
    expect(on(f, "2026-12-09")[0].span).toBe("12/8~12/10 · day 2/3");
  });

  // @tg: verifies:: [[openspec:calendar-events#Events on a day#Across midnight]]
  it("shows an event across midnight on both days", () => {
    const f = ics("UID:n\nSUMMARY:Night\nDTSTART:20261218T220000\nDTEND:20261219T010000");
    expect(on(f, "2026-12-18").map((e) => e.range)).toEqual(["22:00–01:00"]);
    expect(on(f, "2026-12-19").map((e) => e.range)).toEqual(["until 01:00"]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Events on a day#Ends at midnight]]
  it("leaves an event that ends at midnight out of the next day", () => {
    const f = ics("UID:n\nSUMMARY:Late\nDTSTART:20261218T220000\nDTEND:20261219T000000");
    expect(titles(f, "2026-12-18")).toEqual(["Late"]);
    expect(titles(f, "2026-12-19")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Events on a day#Cancelled event]]
  it("leaves cancelled events out", () => {
    const f = ics("UID:x\nSUMMARY:Gone\nSTATUS:CANCELLED\nDTSTART:20261218T090000\nDTEND:20261218T100000", "UID:y\nSUMMARY:Kept\nDTSTART:20261218T110000");
    expect(titles(f, "2026-12-18")).toEqual(["Kept"]);
  });

  it("names an event without a title", () => {
    expect(titles(ics("UID:z\nDTSTART:20261218T090000"), "2026-12-18")).toEqual(["(No title)"]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Events in day cards#Compact line]]
  it("puts all-day events first in the compact line, then by time", () => {
    const f = ics(
      "UID:2\nSUMMARY:Review\nDTSTART:20261218T110000",
      "UID:1\nSUMMARY:Standup\nDTSTART:20261218T093000",
      "UID:3\nSUMMARY:Public holiday\nDTSTART;VALUE=DATE:20261218"
    );
    expect(eventLine(on(f, "2026-12-18"))).toBe("3 events · Public holiday · 09:30 Standup · 11:00 Review");
  });
});

describe("recurring events", () => {
  const standup = (...extra: string[]) =>
    ics(
      ["UID:s1", "SUMMARY:Standup", "DTSTART;TZID=Europe/Berlin:20261207T093000", "DTEND;TZID=Europe/Berlin:20261207T094500", "RRULE:FREQ=WEEKLY;BYDAY=MO,TH", ...extra].join("\n")
    );

  // @tg: verifies:: [[openspec:calendar-events#Recurring events#Weekly event]]
  it("shows a weekly event on the days of its rule", () => {
    const f = standup();
    const days = ["07", "08", "10", "14", "17"].map((d) => titles(f, `2026-12-${d}`).length);
    expect(days).toEqual([1, 0, 1, 1, 1]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Recurring events#Excluded date]]
  it("leaves excluded dates out", () => {
    const f = standup("EXDATE;TZID=Europe/Berlin:20261214T093000");
    expect(titles(f, "2026-12-14")).toEqual([]);
    expect(titles(f, "2026-12-17")).toEqual(["Standup"]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Recurring events#Moved occurrence]]
  it("shows a moved occurrence on its new day with its new title", () => {
    const f = ics(
      "UID:s1\nSUMMARY:Standup\nDTSTART;TZID=Europe/Berlin:20261207T093000\nDTEND;TZID=Europe/Berlin:20261207T094500\nRRULE:FREQ=WEEKLY;BYDAY=MO,TH",
      "UID:s1\nRECURRENCE-ID;TZID=Europe/Berlin:20261217T093000\nSUMMARY:Standup (moved)\nDTSTART;TZID=Europe/Berlin:20261218T110000\nDTEND;TZID=Europe/Berlin:20261218T111500"
    );
    expect(titles(f, "2026-12-17")).toEqual([]);
    expect(on(f, "2026-12-18").map((e) => [e.title, e.startTime])).toEqual([["Standup (moved)", "11:00"]]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Recurring events#Ended series]]
  it("ends a series at its last date", () => {
    const f = ics("UID:d\nSUMMARY:Daily\nDTSTART:20261201T080000\nRRULE:FREQ=DAILY;UNTIL=20261210T235959");
    expect(titles(f, "2026-12-10")).toEqual(["Daily"]);
    expect(titles(f, "2026-12-11")).toEqual([]);
  });

  it("expands a long series only up to the days asked for", () => {
    const f = ics("UID:d\nSUMMARY:Daily\nDTSTART:20000101T080000\nRRULE:FREQ=DAILY");
    expect(titles(f, "2026-12-18")).toEqual(["Daily"]);
  });
});

describe("event times", () => {
  // @tg: verifies:: [[openspec:calendar-events#Event times#Other time zone]]
  it("shows an event of another time zone in the device's", () => {
    const f = ics("UID:a\nSUMMARY:NY call\nDTSTART;TZID=America/New_York:20261218T090000\nDTEND;TZID=America/New_York:20261218T093000");
    expect(on(f, "2026-12-18").map((e) => e.range)).toEqual(["15:00–15:30"]);
  });

  it("reads UTC times", () => {
    expect(on(ics("UID:a\nSUMMARY:UTC\nDTSTART:20261218T080000Z\nDTEND:20261218T090000Z"), "2026-12-18")[0].range).toBe("09:00–10:00");
  });

  // @tg: verifies:: [[openspec:calendar-events#Event times#Outlook zone name]]
  it("reads Outlook's time zone names", () => {
    deviceIn("Europe/London");
    const f = ics('UID:a\nSUMMARY:Outlook\nDTSTART;TZID="W. Europe Standard Time":20261218T100000\nDTEND;TZID="W. Europe Standard Time":20261218T110000');
    expect(on(f, "2026-12-18").map((e) => e.range)).toEqual(["09:00–10:00"]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Event times#Daylight saving change]]
  it("keeps a recurring event's local time across daylight saving changes", () => {
    const f = ics("UID:w\nSUMMARY:Weekly\nDTSTART;TZID=Europe/Berlin:20261005T090000\nDTEND;TZID=Europe/Berlin:20261005T100000\nRRULE:FREQ=WEEKLY");
    expect(on(f, "2026-10-19")[0].range).toBe("09:00–10:00");
    expect(on(f, "2026-10-26")[0].range).toBe("09:00–10:00");
  });

  // @tg: verifies:: [[openspec:calendar-events#Event times#Floating time]]
  it.each(["Europe/Berlin", "Asia/Tokyo", "America/Los_Angeles"])("shows a time without a zone as written (%s)", (tz) => {
    deviceIn(tz);
    expect(on(ics("UID:f\nSUMMARY:Lunch\nDTSTART:20261218T120000\nDTEND:20261218T130000"), "2026-12-18")[0].range).toBe("12:00–13:00");
  });

  it("falls back to the zone definition a feed carries for an unknown zone name", () => {
    const f = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VTIMEZONE",
      "TZID:Custom Plus Five",
      "BEGIN:STANDARD",
      "DTSTART:19700101T000000",
      "TZOFFSETFROM:+0500",
      "TZOFFSETTO:+0500",
      "END:STANDARD",
      "END:VTIMEZONE",
      "BEGIN:VEVENT",
      "UID:c",
      "SUMMARY:Custom",
      "DTSTART;TZID=Custom Plus Five:20261218T140000",
      "DTEND;TZID=Custom Plus Five:20261218T150000",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");
    expect(on(f, "2026-12-18")[0].range).toBe("10:00–11:00");
  });
});

describe("what a feed's events are", () => {
  // @tg: verifies:: [[openspec:calendar-events#Events from the plugin's own export#Own export as a feed]]
  it("leaves out the plugin's own exported tasks", () => {
    const f = ics("UID:a1b2c3@quiet-tasks\nSUMMARY:Task\nDTSTART:20261218T090000", "UID:other\nSUMMARY:Meeting\nDTSTART:20261218T100000");
    expect(titles(f, "2026-12-18")).toEqual(["Meeting"]);
  });

  // @tg: verifies:: [[openspec:calendar-events#Feed errors#Unreadable event]]
  it("skips an event without a start and keeps the others", () => {
    const events = Array.from({ length: 9 }, (_, i) => `UID:e${i}\nSUMMARY:E${i}\nDTSTART:2026121${i}T090000`);
    const f = ics(...events, "UID:bad\nSUMMARY:No start");
    expect(eventCount(parseFeed(f))).toBe(9);
  });

  it("refuses a text that is no calendar", () => {
    expect(() => parseFeed("<!doctype html><html><body>Sign in</body></html>")).toThrow(NotACalendarError);
  });
});
