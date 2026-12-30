// @vitest-environment jsdom
// UI tests for openspec/specs/calendar-events/spec.md: calendar feeds in the settings, refreshing, the cache, errors,
// secret feed addresses, events on the planning boards, their details, "Create task", the events button and search
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiVersion, Modal, requestUrlMock } from "obsidian";
import type { Harness, SetupOptions } from "./harness";
import { settle, setup, text } from "./harness";
import { openNativePage, openSettings, settingButton, settingRow } from "./settings-page";

/** A feed with the given VEVENT bodies */
const ics = (...events: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//test//EN", ...events.map((e) => `BEGIN:VEVENT\n${e.trim()}\nEND:VEVENT`), "END:VCALENDAR"].join("\n");

const URL = "https://example.com/team.ics";
const FEED = { id: "feed-1", name: "Team", source: URL, color: "#3b82f6", enabled: true };
const NOW = "2026-12-18T10:00"; // a Friday

/** Events of Friday 2026-12-18 (and around it) in the feed `Team` */
const TEAM = ics(
  "UID:standup\nSUMMARY:Standup\nDTSTART:20261218T093000\nDTEND:20261218T101500",
  "UID:review\nSUMMARY:Review\nLOCATION:Room 4\nDESCRIPTION:Quarterly review of the roadmap\nDTSTART:20261218T110000\nDTEND:20261218T123000",
  "UID:holiday\nSUMMARY:Public holiday\nDTSTART;VALUE=DATE:20261218\nDTEND;VALUE=DATE:20261219",
  "UID:dentist\nSUMMARY:Dentist\nDTSTART:20261219T140000\nDTEND:20261219T150000"
);

const savedTz = process.env.TZ;
beforeEach(() => {
  process.env.TZ = "Europe/Berlin";
});
afterEach(() => {
  process.env.TZ = savedTz;
  apiVersion.current = "1.12.0";
});

/** Boot with the feed `Team` answering `feed` (default: TEAM) */
async function withFeed(opts: SetupOptions & { feed?: string; feeds?: unknown[] } = {}): Promise<Harness> {
  const { feed = TEAM, feeds = [FEED], ...rest } = opts;
  const h = await setup({
    now: NOW,
    ...rest,
    files: { Work: "- [ ] Call bank ⏰ 11:15 📅 2026-12-18\n- [ ] Pay rent 📅 2026-12-18", ...(rest.files ?? {}) },
    settings: { calendarFeeds: feeds, ...(rest.settings ?? {}) },
    responses: { [URL]: feed, ...(rest.responses ?? {}) },
  });
  await settle();
  return h;
}

const eventTitles = (h: Harness, root: ParentNode = h.root) => h.$$(".qx-event .qx-event-title", root).map((e) => text(e));
const event = (h: Harness, title: string, root: ParentNode = h.root) => h.$$(".qx-event", root).find((e) => text(e.querySelector(".qx-event-title")) === title)!;
const cards = (h: Harness) => h.$$(".qx-day-card");
const cardFor = (h: Harness, label: string) => cards(h).find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
const line = (el: Element | null | undefined) => text(el?.querySelector(".qx-event-line-text"));
const eventsButton = (h: Harness) => h.$(".qx-header .qx-events-btn");

async function show(h: Harness, label: string) {
  await h.click(h.railItem(label));
}

/** Open the settings page "External calendars", attached to the document */
function settingsTab(h: Harness, el = openSettings(h, "External calendars")) {
  return {
    el,
    setting: (name: string) => settingRow(el, name),
    rows: () => [...el.querySelectorAll<HTMLElement>(".qx-feed-row")],
    row: (name: string) => [...el.querySelectorAll<HTMLElement>(".qx-feed-row")].find((r) => r.querySelector<HTMLInputElement>(".qx-feed-name-input")?.value === name)!,
    status: (name: string) => text([...el.querySelectorAll<HTMLElement>(".qx-feed-row")].find((r) => r.querySelector<HTMLInputElement>(".qx-feed-name-input")?.value === name)?.querySelector(".qx-feed-status")),
    redraw: () => h.app.__settingTabs[0].display(),
  };
}

/** Add a feed through "Add calendar" in the settings */
async function addFeed(h: Harness, name: string, source: string) {
  const t = settingsTab(h);
  await h.click(settingButton(t.el, "Add calendar"));
  const m = h.modal.contentEl;
  await h.type(m.querySelector(".qx-feed-name") as HTMLInputElement, name);
  await h.type(m.querySelector(".qx-feed-source") as HTMLInputElement, source);
  await h.click(m.querySelector(".qx-feed-save")!);
  await settle();
  t.redraw();
  return t;
}

describe("calendar events", () => {
  describe("events in Schedule", () => {
    // @tg: verifies:: [[openspec:calendar-events#Events in Schedule#Timed event in its row]]
    it("shows a timed event in the row of its start hour, before a later task", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      const row = (hh: string) => h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === hh)!;
      expect([...row("11:00").querySelectorAll(".qx-event, .qx-tl-event")].map((e) => text(e.querySelector(".qx-event-title, .qx-tl-title")))).toEqual(["Review", "Call bank"]);
      expect(text(row("11:00").querySelector(".qx-event .qx-event-time"))).toBe("11:00–12:30");
      expect(row("12:00").querySelectorAll(".qx-event, .qx-tl-event")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in Schedule#All-day event]]
    it("shows all-day events at the top of All day / no time, counting tasks only", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      const allDay = h.$(".qx-timeline-allday")!;
      expect(text(allDay.querySelector(".qx-timeline-allday-body > *"))).toContain("Public holiday");
      expect(text(allDay.querySelector(".qx-col-count"))).toBe("1");
    });
  });

  describe("events in Schedule, early and overnight", () => {
    const row = (h: Harness, label: string) => h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === label)!;

    // @tg: verifies:: [[openspec:calendar-events#Events in Schedule#Early event]]
    it("shows an event before 07:00 in the 07:00 row with its real time", async () => {
      const h = await withFeed({ feed: ics("UID:e\nSUMMARY:Run\nDTSTART:20261218T060000\nDTEND:20261218T064500") });
      await show(h, "Schedule");
      const ev = row(h, "07:00").querySelector<HTMLElement>(".qx-event")!;
      expect(text(ev.querySelector(".qx-event-title"))).toBe("Run");
      expect(text(ev.querySelector(".qx-event-time"))).toBe("06:00–06:45");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in Schedule#Event that started the day before]]
    it("shows the rest of an overnight event in today's 07:00 row", async () => {
      const h = await withFeed({ feed: ics("UID:n\nSUMMARY:Night shift\nDTSTART:20261217T220000\nDTEND:20261218T010000") });
      await show(h, "Schedule");
      const ev = row(h, "07:00").querySelector<HTMLElement>(".qx-event")!;
      expect(text(ev.querySelector(".qx-event-title"))).toBe("Night shift");
      expect(text(ev.querySelector(".qx-event-time"))).toBe("until 01:00");
    });
  });

  describe("mobile menu", () => {
    const more = (h: Harness) => h.$(".qx-mobile-more-btn")!;

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Events from the menu]]
    it("hides and shows events from the ⋯ menu", async () => {
      const h = await withFeed({ width: 400, coarse: true });
      await show(h, "Schedule");
      await h.click(more(h));
      await h.chooseMenu("Hide events");
      expect(h.$(".qx-event")).toBeNull();
      await h.click(more(h));
      expect(h.menuItem("Show events")).toBeTruthy();
      await h.chooseMenu("Show events");
      expect(eventTitles(h)).toContain("Review");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#No feed]]
    it("offers no events item without a feed", async () => {
      const h = await setup({ now: NOW, width: 400, coarse: true });
      await h.click(more(h));
      const titles = h.menu.items.map((i) => i.title);
      expect(titles).not.toContain("Hide events");
      expect(titles).not.toContain("Show events");
    });
  });

  describe("calendar feeds", () => {
    // @tg: verifies:: [[openspec:calendar-events#Calendar feeds#No feeds]]
    it("has an External calendars page that explains feeds while there are none", async () => {
      const h = await setup({ now: NOW });
      const t = settingsTab(h);
      expect([...t.el.querySelectorAll(".setting-item-heading .setting-item-name")].map(text)).toContain("External calendars");
      expect(t.rows()).toHaveLength(0);
      expect(t.el.textContent).toContain("No calendars yet.");
    });

    // @tg: verifies:: [[openspec:calendar-events#Calendar feeds#Add a feed]]
    // @tg: verifies:: [[openspec:calendar-events#Checking a new feed#Feed found]]
    it("adds a feed, checks it once and shows its events in an open Schedule", async () => {
      const h = await setup({ now: NOW, responses: { "https://example.com/work.ics": TEAM } });
      await show(h, "Schedule");
      expect(eventTitles(h)).toEqual([]);
      const t = await addFeed(h, "Work", "https://example.com/work.ics");
      expect(h.saved.calendarFeeds).toMatchObject([{ name: "Work", source: "https://example.com/work.ics", enabled: true }]);
      expect(h.saved.calendarFeeds[0].color).toMatch(/^#[0-9a-f]{6}$/);
      expect(t.row("Work").querySelector<HTMLInputElement>("input[type=checkbox]")!.checked).toBe(true);
      expect(t.status("Work")).toContain("4 events");
      expect(eventTitles(h)).toEqual(["Public holiday", "Standup", "Review"]);
    });

    it("gives a new feed a color no other feed uses", async () => {
      const h = await withFeed({ responses: { "https://example.com/b.ics": TEAM } });
      await addFeed(h, "B", "https://example.com/b.ics");
      expect(h.saved.calendarFeeds[1].color).not.toBe(h.saved.calendarFeeds[0].color);
    });

    // @tg: verifies:: [[openspec:calendar-events#Calendar feeds#Disable a feed]]
    it("hides the events of a disabled feed and no longer refreshes it", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      expect(eventTitles(h)).toContain("Review");
      const t = settingsTab(h);
      await h.toggle(t.row("Team").querySelector<HTMLInputElement>("input[type=checkbox]")!);
      expect(h.saved.calendarFeeds[0].enabled).toBe(false);
      expect(eventTitles(h)).toEqual([]);
      requestUrlMock.calls.length = 0;
      await h.runCommand("Refresh calendars");
      expect(requestUrlMock.calls).toEqual([]);
    });

    // @tg: verifies:: [[openspec:calendar-events#Calendar feeds#Delete a feed]]
    it("deletes a feed after confirmation, with its events and its cache file", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      expect([...h.vault.hidden.keys()].some((k) => k.endsWith("calendar-cache/feed-1.json"))).toBe(true);
      const t = settingsTab(h);
      const item = t.row("Team").closest(".setting-item")!;
      await h.click([...item.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Delete" || b.dataset.tooltip === "Delete" || b.getAttribute("data-icon") === "trash-2")!);
      expect(text(h.modal.contentEl)).toContain("Team");
      await h.click(h.button("Delete", h.modal.contentEl));
      await settle();
      expect(h.saved.calendarFeeds).toEqual([]);
      expect(settingsTab(h).rows()).toHaveLength(0);
      expect(eventTitles(h)).toEqual([]);
      expect([...h.vault.hidden.keys()].some((k) => k.endsWith("calendar-cache/feed-1.json"))).toBe(false);
    });

    it("saves a changed color and shows events in it", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      const t = settingsTab(h);
      await h.change(t.row("Team").querySelector<HTMLInputElement>(".qx-feed-color")!, "#ef4444");
      expect(h.saved.calendarFeeds[0].color).toBe("#ef4444");
      expect(event(h, "Review").style.getPropertyValue("--qx-ev")).toBe("#ef4444");
    });
  });

  describe("feed sources", () => {
    // @tg: verifies:: [[openspec:calendar-events#Feed sources#Webcal address]]
    it("fetches a webcal address as https", async () => {
      const h = await setup({ now: NOW, responses: { "https://example.com/home.ics": TEAM } });
      await addFeed(h, "Home", "webcal://example.com/home.ics");
      expect(requestUrlMock.calls).toContain("https://example.com/home.ics");
      await show(h, "Schedule");
      expect(eventTitles(h)).toContain("Review");
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed sources#Vault file]]
    it("suggests the vault's .ics files and reads the one picked", async () => {
      const h = await setup({ now: NOW, files: { "Calendars/School.ics": TEAM, "Calendars/notes.md": "x" } });
      const t = settingsTab(h);
      await h.click(settingButton(t.el, "Add calendar"));
      const m = h.modal.contentEl;
      await h.type(m.querySelector(".qx-feed-name") as HTMLInputElement, "School");
      const source = m.querySelector(".qx-feed-source") as HTMLInputElement;
      await h.type(source, "Sch");
      const items = [...document.querySelectorAll(".suggestion-item")];
      expect(items.map(text)).toEqual(["Calendars/School.ics"]);
      await h.click(items[0]);
      expect(source.value).toBe("Calendars/School.ics");
      await h.click(m.querySelector(".qx-feed-save")!);
      await settle();
      expect(h.saved.calendarFeeds[0].source).toBe("Calendars/School.ics");
      await show(h, "Schedule");
      expect(eventTitles(h)).toContain("Review");
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed sources#Invalid source]]
    it("marks another source as invalid and does not save it", async () => {
      const h = await setup({ now: NOW });
      const t = settingsTab(h);
      await h.click(settingButton(t.el, "Add calendar"));
      const m = h.modal.contentEl;
      const source = m.querySelector(".qx-feed-source") as HTMLInputElement;
      await h.type(source, "ftp://example.com/a.ics");
      expect(source.classList.contains("is-invalid")).toBe(true);
      expect((m.querySelector(".qx-feed-save") as HTMLButtonElement).disabled).toBe(true);
      await h.press("Enter", {}, source);
      expect(h.saved.calendarFeeds ?? []).toEqual([]);
    });
  });

  describe("checking a new feed", () => {
    // @tg: verifies:: [[openspec:calendar-events#Checking a new feed#Not a calendar]]
    it("says when an address is not a calendar feed and keeps the feed", async () => {
      const h = await setup({ now: NOW, responses: { "https://example.com/page": "<!doctype html><html><body>Sign in</body></html>" } });
      const t = await addFeed(h, "Page", "https://example.com/page");
      expect(t.status("Page")).toContain("not a calendar feed");
      expect(h.saved.calendarFeeds).toHaveLength(1);
    });
  });

  describe("refreshing feeds", () => {
    // @tg: verifies:: [[openspec:calendar-events#Refreshing feeds#Refresh by command]]
    it("shows a new event after Refresh calendars, with a notice", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      requestUrlMock.respond(URL, ics("UID:new\nSUMMARY:Planning\nDTSTART:20261218T150000\nDTEND:20261218T160000"));
      await h.runCommand("Refresh calendars");
      expect(eventTitles(h)).toEqual(["Planning"]);
      expect(h.notices.at(-1)).toBe("Calendars refreshed");
    });

    it("asks the server every time instead of an HTTP cache", async () => {
      const h = await withFeed();
      await h.runCommand("Refresh calendars");
      expect(requestUrlMock.headers.at(-1)).toEqual({ "Cache-Control": "no-cache" });
    });

    it("refreshes from the Refresh button in the settings", async () => {
      const h = await withFeed();
      requestUrlMock.calls.length = 0;
      const button = settingsTab(h).setting("Refresh calendars").querySelector("button")!;
      expect(button.getAttribute("aria-label")).toBe("Refresh");
      await h.click(button);
      expect(requestUrlMock.calls).toEqual([URL]);
    });

    // @tg: verifies:: [[openspec:calendar-events#Refreshing feeds#Vault file changed]]
    it("reads a vault file again when it changes", async () => {
      const file = { id: "feed-1", name: "School", source: "Calendars/School.ics", color: "#10b981", enabled: true };
      const h = await withFeed({ feeds: [file], files: { "Calendars/School.ics": ics("UID:a\nSUMMARY:Math\nDTSTART:20261218T080000") } });
      await show(h, "Schedule");
      expect(eventTitles(h)).toEqual(["Math"]);
      const f = h.vault.getAbstractFileByPath("Calendars/School.ics") as never;
      await h.vault.modify(f, ics("UID:a\nSUMMARY:Math\nDTSTART:20261218T080000", "UID:b\nSUMMARY:Art\nDTSTART:20261218T130000"));
      await settle();
      expect(eventTitles(h)).toEqual(["Math", "Art"]);
    });

    // @tg: verifies:: [[openspec:calendar-events#Refreshing feeds#Back after a pause]]
    it("refreshes when the window becomes visible after more than 30 minutes", async () => {
      const h = await withFeed();
      const visible = (state: string) => {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
        document.dispatchEvent(new Event("visibilitychange"));
      };
      requestUrlMock.calls.length = 0;
      visible("visible");
      await settle();
      expect(requestUrlMock.calls).toEqual([]);
      // 45 minutes in the background (the timer does not run there: no Quiet Tasks view is open)
      await h.closeView();
      visible("hidden");
      await h.advance(45 * 60 * 1000);
      expect(requestUrlMock.calls).toEqual([]);
      await h.openView();
      visible("visible");
      await settle();
      expect(requestUrlMock.calls).toEqual([URL]);
    });

    it("refreshes every 30 minutes while a Quiet Tasks view is open", async () => {
      const h = await withFeed();
      requestUrlMock.calls.length = 0;
      await h.advance(29 * 60 * 1000);
      expect(requestUrlMock.calls).toEqual([]);
      await h.advance(2 * 60 * 1000);
      expect(requestUrlMock.calls).toEqual([URL]);
    });

    const INTERVAL = "Refresh interval";
    const hidden = async (h: Harness) => {
      for (const state of ["hidden", "visible"]) {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
        document.dispatchEvent(new Event("visibilitychange"));
      }
      await settle();
    };

    // @tg: verifies:: [[openspec:calendar-events#Refresh interval#Description follows the interval]]
    it.each(["1.12.0", "1.13.0"])("offers the interval, which the description of Refresh calendars names, in Obsidian %s", async (version) => {
      apiVersion.current = version;
      const h = await withFeed();
      const t = settingsTab(h, version === "1.13.0" ? openNativePage(h, "calendars") : undefined);
      const desc = () => t.setting("Refresh calendars").querySelector(".setting-item-description")!;
      const select = () => t.setting(INTERVAL).querySelector("select")!;
      expect([...select().options].map((o) => o.text)).toEqual(["Manual", "At startup", "30 seconds", "1 min", "5 min", "15 min", "30 min", "1 hour", "2 hours", "3 hours", "6 hours", "12 hours", "24 hours"]);
      expect(select().value).toBe("30m");
      expect(text(desc())).toBe("Happens by itself when Obsidian starts and every 30 min while the view is open.");
      expect(text(desc().querySelector("b"))).toBe("30 min");
      await h.change(select(), "2h");
      expect(h.saved.calendarRefreshInterval).toBe("2h");
      expect(text(desc())).toContain("every 2 hours while");
      expect(text(desc().querySelector("b"))).toBe("2 hours");
      await h.change(select(), "startup");
      expect(text(desc())).toBe("Happens by itself only when Obsidian starts.");
      await h.change(select(), "manual");
      expect(text(desc())).toBe("Never happens by itself.");
    });

    // @tg: verifies:: [[openspec:calendar-events#Refresh interval#Every 30 seconds]]
    it("refreshes every 30 seconds, but not while a refresh is still running", async () => {
      let answer: (() => void) | null = null;
      let slow = false;
      const h = await withFeed({
        settings: { calendarRefreshInterval: "30s" },
        responses: { [URL]: () => (slow ? new Promise((r) => (answer = () => r({ status: 200, text: TEAM }))) : { status: 200, text: TEAM }) },
      });
      requestUrlMock.calls.length = 0;
      await h.advance(20_000);
      expect(requestUrlMock.calls).toEqual([]);
      await h.advance(15_000);
      expect(requestUrlMock.calls).toHaveLength(1);
      await h.advance(60_000);
      expect(requestUrlMock.calls).toHaveLength(3);
      slow = true;
      await h.advance(90_000);
      expect(requestUrlMock.calls).toHaveLength(4);
      slow = false;
      answer!();
      await h.advance(5_000);
      expect(requestUrlMock.calls).toHaveLength(5);
    });

    // @tg: verifies:: [[openspec:calendar-events#Refresh interval#Only at startup]]
    it("refreshes only once with At startup", async () => {
      const h = await withFeed({ settings: { calendarRefreshInterval: "startup" } });
      expect(requestUrlMock.calls).toEqual([URL]);
      await h.advance(3 * 60 * 60 * 1000);
      await hidden(h);
      expect(requestUrlMock.calls).toEqual([URL]);
    });

    // @tg: verifies:: [[openspec:calendar-events#Refresh interval#Manual]]
    it("refreshes only when asked with Manual, and shows the events of the last refresh", async () => {
      const h = await withFeed();
      await h.change(settingsTab(h).setting(INTERVAL).querySelector("select")!, "manual");
      requestUrlMock.calls.length = 0;
      await h.restart();
      await settle();
      await h.advance(3 * 60 * 60 * 1000);
      await hidden(h);
      expect(requestUrlMock.calls).toEqual([]);
      await show(h, "Schedule");
      expect(eventTitles(h)).toContain("Standup");
      await h.click(settingsTab(h).setting("Refresh calendars").querySelector("button")!);
      expect(requestUrlMock.calls).toEqual([URL]);
    });

    it("applies a changed interval at once, and reads an unknown saved one as 30 min", async () => {
      const h = await withFeed({ settings: { calendarRefreshInterval: "7m" as never } });
      expect(h.settings.calendarRefreshInterval).toBe("30m");
      requestUrlMock.calls.length = 0;
      await h.advance(6 * 60 * 1000);
      expect(requestUrlMock.calls).toEqual([]);
      await h.change(settingsTab(h).setting(INTERVAL).querySelector("select")!, "5m");
      await h.advance(5_000);
      expect(requestUrlMock.calls).toEqual([URL]);
    });

    // @tg: verifies:: [[openspec:calendar-events#Refreshing feeds#Board shown first]]
    it("shows the tasks at once and the events when they are ready", async () => {
      let answer!: () => void;
      const late = new Promise<{ status: number; text: string }>((r) => (answer = () => r({ status: 200, text: TEAM })));
      const h = await setup({ now: NOW, files: { Work: "- [ ] Pay rent 📅 2026-12-18" }, settings: { calendarFeeds: [FEED] }, responses: { [URL]: () => late } });
      await settle();
      expect(h.titles()).toContain("Pay rent");
      expect(line(cardFor(h, "Today"))).toBe("");
      answer();
      await settle();
      expect(line(cardFor(h, "Today"))).toContain("Standup");
    });
  });

  describe("event cache", () => {
    // @tg: verifies:: [[openspec:calendar-events#Event cache#Offline start]]
    it("shows the events fetched last when Obsidian starts offline", async () => {
      const h = await withFeed();
      requestUrlMock.offline = true;
      await h.restart();
      await settle();
      await show(h, "Schedule");
      expect(text(event(h, "Standup"))).toContain("09:30–10:15");
      // Nothing in the vault's notes or the settings file
      expect(JSON.stringify(h.saved)).not.toContain("Standup");
      expect(h.vault.getFiles().map((f) => f.path)).not.toContainEqual(expect.stringContaining("calendar"));
    });

    // @tg: verifies:: [[openspec:calendar-events#Event cache#Cache removed]]
    it("fetches the feeds again when the cache files were deleted", async () => {
      const h = await withFeed();
      h.vault.hidden.clear();
      await h.restart();
      await settle();
      await show(h, "Schedule");
      expect(eventTitles(h)).toEqual(["Public holiday", "Standup", "Review"]);
      expect([...h.vault.hidden.keys()].filter((k) => k.includes("calendar-cache/") && k.endsWith(".json"))).toHaveLength(1);
    });
  });

  describe("settings page", () => {
    // @tg: verifies:: [[openspec:calendar-events#Calendar feeds#Number of calendars on the link]]
    it("says on the link how many calendars there are", async () => {
      const value = (h: Harness) => text(settingRow(openSettings(h), "External calendars").querySelector(".qx-settings-page-value"));
      const h = await withFeed({ feeds: [FEED, { ...FEED, id: "feed-2", name: "Home" }] });
      expect(value(h)).toBe("2 calendars");
      const t = settingsTab(h);
      await h.click(t.row("Home").querySelector<HTMLElement>("button[aria-label='Delete']")!);
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(t.rows()).toHaveLength(1);
      expect(value(h)).toBe("1 calendar");
      h.settings.calendarFeeds = [];
      expect(value(h)).toBe("0 calendars");
    });

    // In Obsidian 1.13 and later, the rows of an open page are not in the tab's `containerEl`
    // @tg: verifies:: [[openspec:calendar-events#Feed errors]]
    it.each(["1.12.0", "1.13.0"])("shows a failed refresh on the open page of Obsidian %s", async (version) => {
      apiVersion.current = version;
      const h = await withFeed();
      const t = settingsTab(h, version === "1.13.0" ? openNativePage(h, "calendars") : undefined);
      expect(t.status("Team")).toContain("Updated 10:00");
      requestUrlMock.offline = true;
      await h.runCommand("Refresh calendars");
      expect(t.row("Team").querySelector(".qx-feed-status")!.classList.contains("is-error")).toBe(true);
      requestUrlMock.offline = false;
    });
  });

  describe("feed errors", () => {
    // @tg: verifies:: [[openspec:calendar-events#Feed errors#Server error in the background]]
    it("keeps the events on a failed background refresh, without a notice, and marks the events button", async () => {
      const h = await withFeed({ now: "2026-12-18T08:00" });
      await show(h, "Schedule");
      requestUrlMock.responses.set(URL, { status: 503, text: "" });
      Notice_clear(h);
      await h.advance(31 * 60 * 1000);
      expect(h.notices).toEqual([]);
      expect(eventTitles(h)).toContain("Standup");
      expect(eventsButton(h)!.classList.contains("has-warning")).toBe(true);
      expect(eventsButton(h)!.getAttribute("aria-label")).toContain("could not be refreshed");
      const st = settingsTab(h).status("Team");
      expect(st).toContain("Server error (503)");
      expect(st).toContain("Updated 08:00");
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed errors#Manual refresh fails]]
    it("names the feeds that failed when the user refreshes offline", async () => {
      const h = await withFeed();
      requestUrlMock.offline = true;
      await h.runCommand("Refresh calendars");
      expect(h.notices.at(-1)).toBe("Could not refresh: Team");
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed errors#Recovered]]
    it("drops the warning mark once a refresh succeeds again", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      requestUrlMock.offline = true;
      await h.runCommand("Refresh calendars");
      expect(eventsButton(h)!.classList.contains("has-warning")).toBe(true);
      requestUrlMock.offline = false;
      await h.runCommand("Refresh calendars");
      expect(eventsButton(h)!.classList.contains("has-warning")).toBe(false);
      expect(settingsTab(h).status("Team")).toContain("Updated 10:00");
    });
  });

  describe("feed URLs as secrets", () => {
    // @tg: verifies:: [[openspec:calendar-events#Feed URLs as secrets#Turn it on]]
    it("moves the addresses to secret storage and keeps the feed working", async () => {
      const h = await withFeed();
      const t = settingsTab(h);
      expect(text(t.setting("Keep addresses out of the settings file").querySelector(".setting-item-description"))).toContain("synced or committed");
      await h.toggle(t.setting("Keep addresses out of the settings file").querySelector("input")!);
      expect(JSON.stringify(h.saved)).not.toContain(URL);
      expect(h.saved.storeFeedUrlsAsSecrets).toBe(true);
      expect(h.app.secretStorage.getSecret(h.saved.calendarFeeds[0].secret)).toBe(URL);
      await h.runCommand("Refresh calendars");
      expect(h.notices.at(-1)).toBe("Calendars refreshed");
      await show(h, "Schedule");
      expect(eventTitles(h)).toContain("Review");
    });

    // @tg: verifies:: [[openspec:settings#Settings backups#Addresses moved to secret storage]]
    it("leaves no address in the backups of the settings", async () => {
      const h = await withFeed();
      const files = () => [1, 2].map((n) => h.vault.hiddenText(`.obsidian/plugins/quiet-tasks/data.json.backup${n}`));
      await h.plugin.saveSettings();
      vi.setSystemTime(Date.now() + 4 * 60 * 60 * 1000);
      await h.plugin.saveSettings();
      expect(files().every((f) => f?.includes(URL))).toBe(true);
      await h.toggle(settingsTab(h).setting("Keep addresses out of the settings file").querySelector("input")!);
      await settle();
      expect(files()[0]).toBeDefined();
      expect(files()[0]).not.toContain(URL);
      expect(files()[1]).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed URLs as secrets#Turn it off]]
    it("moves the addresses back into the settings file", async () => {
      const h = await withFeed();
      const t = settingsTab(h);
      await h.toggle(t.setting("Keep addresses out of the settings file").querySelector("input")!);
      await h.toggle(settingsTab(h).setting("Keep addresses out of the settings file").querySelector("input")!);
      expect(h.saved.calendarFeeds[0].source).toBe(URL);
      expect(h.saved.calendarFeeds[0].secret).toBeUndefined();
    });

    it("keeps vault paths in the settings file", async () => {
      const file = { id: "feed-2", name: "School", source: "Calendars/School.ics", color: "#10b981", enabled: true };
      const h = await withFeed({ feeds: [FEED, file], files: { "Calendars/School.ics": TEAM } });
      await h.toggle(settingsTab(h).setting("Keep addresses out of the settings file").querySelector("input")!);
      expect(h.saved.calendarFeeds[1].source).toBe("Calendars/School.ics");
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed URLs as secrets#Second device]]
    it("asks for the address on a device that has no secret for it", async () => {
      const synced = { ...FEED, source: "", secret: "quiet-tasks-calendar-feed-1" };
      const h = await withFeed({ feeds: [synced], settings: { storeFeedUrlsAsSecrets: true } });
      await show(h, "Schedule");
      expect(eventTitles(h)).toEqual([]);
      const t = settingsTab(h);
      expect(t.status("Team")).toBe("Enter the address on this device");
      await h.click([...t.row("Team").querySelectorAll("button")].find((b) => text(b) === "Enter address")!);
      await h.type(h.modal.contentEl.querySelector(".qx-feed-source") as HTMLInputElement, URL);
      await h.click(h.modal.contentEl.querySelector(".qx-feed-save")!);
      await settle();
      expect(eventTitles(h)).toContain("Review");
      expect(JSON.stringify(h.saved)).not.toContain(URL);
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed URLs as secrets#Older Obsidian]]
    it("is disabled before Obsidian 1.11.4 and says why", async () => {
      apiVersion.current = "1.10.0";
      const h = await withFeed();
      const s = settingsTab(h).setting("Keep addresses out of the settings file");
      expect(s.querySelector<HTMLInputElement>("input")!.disabled).toBe(true);
      expect(text(s.querySelector(".setting-item-description"))).toContain("Needs Obsidian 1.11.4 or later");
    });
  });

  describe("feed URLs stay private", () => {
    const PRIVATE = "https://calendar.google.com/calendar/ical/abc/private-123/basic.ics";

    // @tg: verifies:: [[openspec:calendar-events#Feed URLs stay private#Saved address]]
    it("shows only the host of a saved address", async () => {
      const h = await withFeed({ feeds: [{ ...FEED, name: "Work", source: PRIVATE }], responses: { [PRIVATE]: TEAM } });
      const row = settingsTab(h).row("Work");
      expect(text(row.querySelector(".qx-feed-source-text"))).toBe("calendar.google.com");
      expect(row.textContent).not.toContain("private-123");
      expect(row.innerHTML).not.toContain("private-123");
    });

    // @tg: verifies:: [[openspec:calendar-events#Feed URLs stay private#Error text]]
    it("names the feed and the error, never the address, also in the console", async () => {
      const logged: string[] = [];
      const orig = { error: console.error, warn: console.warn, log: console.log };
      console.error = console.warn = console.log = (...a: unknown[]) => void logged.push(a.map(String).join(" "));
      try {
        const h = await withFeed({ feeds: [{ ...FEED, name: "Work", source: PRIVATE }], responses: { [PRIVATE]: { status: 500, text: "" } } });
        await h.runCommand("Refresh calendars");
        const t = settingsTab(h);
        expect(t.status("Work")).toContain("Server error (500)");
        expect(h.notices.at(-1)).toBe("Could not refresh: Work");
        requestUrlMock.responses.clear();
        await h.runCommand("Refresh calendars");
        const all = [...h.notices, t.status("Work"), eventsButton(h)?.getAttribute("aria-label") ?? "", ...logged].join("\n");
        expect(all).not.toContain("private-123");
        expect(all).not.toContain("calendar/ical");
      } finally {
        Object.assign(console, orig);
      }
    });
  });

  describe("event appearance", () => {
    // @tg: verifies:: [[openspec:calendar-events#Event appearance#Event next to a task]]
    it("shows a calendar icon, the time range and the title in the feed's color, next to a task's circle", async () => {
      const h = await withFeed({ files: { Work: "- [ ] Standup notes ⏰ 09:00 📅 2026-12-18" } });
      await show(h, "Schedule");
      const row = h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === "09:00")!;
      const task = row.querySelector(".qx-tl-event")!;
      expect(task.querySelector(".qx-circle")).not.toBeNull();
      const ev = event(h, "Standup");
      expect(ev.querySelector(".qx-circle")).toBeNull();
      expect(ev.querySelector(".qx-event-ic")!.getAttribute("data-icon")).toBe("calendar");
      expect(text(ev.querySelector(".qx-event-time"))).toBe("09:30–10:15");
      expect(ev.style.getPropertyValue("--qx-ev")).toBe("#3b82f6");
      expect(ev.getAttribute("aria-label")).toContain("Team");
      expect(ev.getAttribute("draggable")).toBe("false");
    });

    it("shows no time range for an all-day event", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      expect(event(h, "Public holiday").querySelector(".qx-event-time")).toBeNull();
    });

    // @tg: verifies:: [[openspec:calendar-events#Event appearance#Batch mode]]
    it("gives events no checkbox in batch mode, and Select all does not count them", async () => {
      const h = await withFeed();
      await h.click(line_(h));
      await h.runCommand("Toggle batch mode");
      const card = cardFor(h, "Today");
      expect(card.querySelectorAll(".qx-event")).toHaveLength(3);
      for (const e of card.querySelectorAll(".qx-event")) expect(e.querySelector("input[type=checkbox]")).toBeNull();
      await h.click(card.querySelector(".qx-batch-all")!);
      expect(h.ctx.batchIds.size).toBe(2);
    });
  });

  describe("events in day cards", () => {
    // @tg: verifies:: [[openspec:calendar-events#Events in day cards#Compact line]]
    it("shows the day's events in one line under the card header", async () => {
      const h = await withFeed();
      const card = cardFor(h, "Today");
      expect(line(card)).toBe("3 events · Public holiday · 09:30 Standup · 11:00 Review");
      expect(card.querySelector(".qx-day-card-head")!.nextElementSibling!.classList.contains("qx-event-line-wrap")).toBe(true);
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in day cards#One event]]
    it("counts one event", async () => {
      const h = await withFeed();
      expect(line(cardFor(h, "Tomorrow"))).toBe("1 event · 14:00 Dentist");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in day cards#Expand]]
    it("expands the line to one line per event and collapses it again", async () => {
      const h = await withFeed();
      const card = () => cardFor(h, "Today");
      await h.click(card().querySelector(".qx-event-line")!);
      expect(h.$$(".qx-event", card()).map((e) => [text(e.querySelector(".qx-event-time")), text(e.querySelector(".qx-event-title"))])).toEqual([
        ["", "Public holiday"],
        ["09:30–10:15", "Standup"],
        ["11:00–12:30", "Review"],
      ]);
      await h.press("Enter", {}, card().querySelector(".qx-event-line"));
      expect(card().querySelectorAll(".qx-event")).toHaveLength(0);
      expect(line(card())).toContain("3 events");
      // Not saved
      expect(JSON.stringify(h.saved)).not.toContain("expanded");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in day cards#Collapsed card]]
    it("shows no event line in a collapsed card", async () => {
      const h = await withFeed();
      await h.click(cardFor(h, "Tomorrow").querySelector(".qx-day-card-head")!);
      expect(cardFor(h, "Tomorrow").querySelector(".qx-event-line")).toBeNull();
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in day cards#Header number]]
    it("counts tasks only in the card header", async () => {
      const h = await withFeed();
      expect(text(cardFor(h, "Today").querySelector(".qx-day-card-head .qx-col-count"))).toBe("2");
    });

    it("shows the line in My week and no events in the Shelved tasks card", async () => {
      const h = await withFeed({ files: { Work: "- [ ] Later [shelved::yes]" } });
      await show(h, "My week");
      const fri = h.$('.qx-day-card[data-date="2026-12-18"]')!;
      expect(line(fri)).toContain("3 events");
      const shelf = h.$(".qx-shelf-card");
      if (shelf) expect(shelf.querySelector(".qx-event, .qx-event-line")).toBeNull();
    });

    it("shows events in the timeline layout of My day", async () => {
      const h = await withFeed({ settings: { dayLayout: "board", daySpan: 1 } });
      const chips = h.$(".qx-tlb-chips")!;
      expect(eventTitles(h, chips)).toEqual(["Public holiday"]);
      const cell = h.$$(".qx-tlb-cell").find((c) => c.dataset.hour === "11")!;
      expect(eventTitles(h, cell)).toEqual(["Review"]);
    });
  });

  describe("events in My month", () => {
    const MONTH = ics(
      "UID:dent\nSUMMARY:Dentist\nDTSTART:20261209T140000\nDTEND:20261209T150000",
      "UID:a\nSUMMARY:Gym\nDTSTART:20261212T070000",
      "UID:b\nSUMMARY:Party\nDTSTART:20261212T200000",
      "UID:c\nSUMMARY:Call\nDTSTART:20261203T090000"
    );
    const monthCard = (h: Harness, ds: string) => h.$(`.qx-month-day-card[data-date="${ds}"]`);

    // @tg: verifies:: [[openspec:calendar-events#Events in My month#Stream card]]
    it("shows the event line above the tasks of a stream card", async () => {
      const h = await withFeed({ feed: MONTH, files: { Work: "- [ ] Floss 📅 2026-12-09" } });
      await show(h, "My month");
      const card = monthCard(h, "2026-12-09")!;
      expect(line(card)).toBe("1 event · 14:00 Dentist");
      expect(card.querySelector(".qx-event-line-wrap")!.compareDocumentPosition(card.querySelector(".qx-day-card-body")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in My month#Calendar unchanged]]
    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Day with events only]]
    it("gives a day with events only a card, but leaves the calendar unchanged", async () => {
      const h = await withFeed({ feed: MONTH, files: { Work: "" } });
      await show(h, "My month");
      expect(text(monthCard(h, "2026-12-12")!.querySelector(".qx-col-count"))).toBe("2 events");
      const cell = h.$$(".qx-hm-cell").find((c) => text(c.querySelector(".qx-hm-num")) === "12")!;
      expect(cell.classList.contains("hm-0")).toBe(true);
      expect(cell.querySelector(".qx-hm-open-dot")).toBeNull();
      expect(cell.getAttribute("aria-label")).toContain("0");
      expect(text(h.$(".qx-hm-stat"))).toContain("0");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Tasks and events]]
    it("adds the events to the card's badge", async () => {
      const h = await withFeed({ now: "2026-12-03T08:00", feed: MONTH, files: { Work: "- [x] A 📅 2026-12-03 ✅ 2026-12-03\n- [x] B 📅 2026-12-03 ✅ 2026-12-03\n- [ ] C 📅 2026-12-03" } });
      await show(h, "My month");
      expect(text(monthCard(h, "2026-12-03")!.querySelector(".qx-col-count"))).toBe("2 done · 1 open · 1 event");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Free day]]
    it("reads Free for a day without tasks and events", async () => {
      const h = await withFeed({ feed: MONTH, files: { Work: "" } });
      await show(h, "My month");
      expect(text(monthCard(h, "2026-12-18")!.querySelector(".qx-col-count"))).toBe("Free");
    });

    // @tg: verifies:: [[openspec:planning-boards#My month day stream#Events hidden]]
    it("gives days with events only no card while events are hidden", async () => {
      const h = await withFeed({ feed: MONTH, files: { Work: "" } });
      await show(h, "My month");
      await h.click(eventsButton(h)!);
      expect(monthCard(h, "2026-12-12")).toBeNull();
      expect(text(monthCard(h, "2026-12-18")!.querySelector(".qx-col-count"))).toBe("Free");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events in My month#Completed only]]
    it("shows no events while Completed only is on", async () => {
      const h = await withFeed({ feed: MONTH, files: { Work: "" } });
      await show(h, "My month");
      await h.toggle(h.$(".qx-month-done-toggle input") as HTMLInputElement);
      expect(h.$(".qx-event-line")).toBeNull();
      expect(monthCard(h, "2026-12-12")).toBeNull();
    });
  });

  describe("event details", () => {
    // @tg: verifies:: [[openspec:calendar-events#Event details#Open the details]]
    it("opens a panel with the title, time, location, calendar and Create task", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      await h.click(event(h, "Review"));
      const p = h.$(".qx-event-details")!;
      expect(text(p.querySelector(".qx-event-details-title"))).toBe("Review");
      expect(text(p.querySelector(".qx-event-details-when"))).toBe("2026-12-18 Fri 11:00–12:30");
      expect(text(p.querySelector(".qx-event-details-location"))).toBe("Room 4");
      expect(text(p.querySelector(".qx-event-details-feed"))).toBe("Team");
      expect(text(p.querySelector(".qx-event-details-desc"))).toBe("Quarterly review of the roadmap");
      expect([...p.querySelectorAll("button")].map(text).filter(Boolean)).toEqual(["Create task"]);
      // Not "New task" of the hour slot
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:calendar-events#Event details#Close with Escape]]
    it("closes with Escape, a click outside or a second click on the event", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      await h.click(event(h, "Review"));
      await h.press("Escape", {}, event(h, "Review"));
      expect(h.$(".qx-event-details")).toBeNull();
      expect(h.ctx.section).toBe("schedule");
      await h.click(event(h, "Review"));
      await h.click(h.$(".qx-timeline-datebar")!);
      expect(h.$(".qx-event-details")).toBeNull();
      await h.click(event(h, "Review"));
      await h.click(event(h, "Review"));
      expect(h.$(".qx-event-details")).toBeNull();
    });

    it("lands under its event when an ancestor moves fixed elements", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      // A transformed ancestor 90 px right and 50 px down becomes the containing block of the fixed panel
      const orig = Element.prototype.getBoundingClientRect;
      const box = (left: number, top: number, width: number, height: number) =>
        ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;
      Element.prototype.getBoundingClientRect = function (this: Element) {
        if (this.classList.contains("qx-event-details")) {
          const st = (this as HTMLElement).style;
          return box(parseFloat(st.left) + 90, parseFloat(st.top) + 50, 320, 200);
        }
        if (this.classList.contains("qx-event")) return box(200, 300, 400, 30);
        return orig.call(this);
      };
      try {
        await h.click(event(h, "Review"));
        await settle();
        const p = h.$(".qx-event-details")!;
        expect(p.style.left).toBe("110px");
        expect(p.style.top).toBe("286px");
      } finally {
        Element.prototype.getBoundingClientRect = orig;
      }
    });

    it("opens with Enter on the event", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      await h.press("Enter", {}, event(h, "Review"));
      expect(h.$(".qx-event-details")).not.toBeNull();
    });
  });

  describe("task from an event", () => {
    const dialog = (h: Harness) => h.modal.contentEl;

    // @tg: verifies:: [[openspec:calendar-events#Task from an event#Timed event]]
    it("opens New task with Prepare for, the event's date and its start time", async () => {
      const h = await withFeed();
      await show(h, "Schedule");
      await h.click(event(h, "Review"));
      await h.click(h.button("Create task"));
      expect((dialog(h).querySelector(".qx-add-title-inp") as HTMLInputElement).value).toBe("Prepare for Review");
      expect([...dialog(h).querySelectorAll<HTMLInputElement>("input[type=date]")].map((i) => i.value)).toContain("2026-12-18");
      expect((dialog(h).querySelector("input[type=time]") as HTMLInputElement).value).toBe("11:00");
      expect(h.$(".qx-event-details")).toBeNull();
    });

    // @tg: verifies:: [[openspec:calendar-events#Task from an event#All-day event]]
    it("uses the shown day of a longer event and no time", async () => {
      const h = await withFeed({ now: "2026-12-09T10:00", feed: ics("UID:c\nSUMMARY:Conference\nDTSTART;VALUE=DATE:20261208\nDTEND;VALUE=DATE:20261211") });
      await show(h, "Schedule");
      await h.click(event(h, "Conference"));
      await h.click(h.button("Create task"));
      expect((dialog(h).querySelector(".qx-add-title-inp") as HTMLInputElement).value).toBe("Prepare for Conference");
      expect([...dialog(h).querySelectorAll<HTMLInputElement>("input[type=date]")].map((i) => i.value)).toContain("2026-12-09");
      expect(dialog(h).querySelector<HTMLInputElement>("input[type=time]")?.value ?? "").toBe("");
    });

    // @tg: verifies:: [[openspec:calendar-events#Task from an event#Saved task]]
    it("saves an ordinary task and leaves the event", async () => {
      const h = await withFeed({ files: { Work: "" } });
      await show(h, "Schedule");
      await h.click(event(h, "Review"));
      await h.click(h.button("Create task"));
      await h.press("Enter", {}, dialog(h).querySelector(".qx-add-title-inp"));
      await settle();
      expect(h.lines("Work")).toContain("- [ ] Prepare for Review 📅 2026-12-18 ⏰ 11:00");
      expect(eventTitles(h)).toContain("Review");
    });
  });

  describe("events button", () => {
    // @tg: verifies:: [[openspec:calendar-events#Events button#Hide events]]
    // @tg: verifies:: [[openspec:main-view#Header search and toggles#Events button with a feed]]
    it("hides and shows the events of all planning boards", async () => {
      const h = await withFeed();
      const b = eventsButton(h)!;
      expect(b.classList.contains("is-on")).toBe(true);
      expect(b.getAttribute("aria-label")).toBe("Hide events");
      expect(b.getAttribute("data-icon")).toBe("calendar");
      await h.click(b);
      expect(h.$(".qx-event-line")).toBeNull();
      expect(eventsButton(h)!.classList.contains("is-on")).toBe(false);
      expect(eventsButton(h)!.getAttribute("aria-label")).toBe("Show events");
      await show(h, "Schedule");
      expect(h.$(".qx-event")).toBeNull();
      await show(h, "My week");
      expect(h.$(".qx-event-line")).toBeNull();
    });

    it("sits after the dates button", async () => {
      const h = await withFeed();
      await show(h, "My week");
      const btns = [...h.$(".qx-view-toggles")!.querySelectorAll("button")];
      expect(btns.indexOf(h.$(".qx-row-dates-btn") as HTMLButtonElement) + 1).toBe(btns.indexOf(eventsButton(h) as HTMLButtonElement));
    });

    // @tg: verifies:: [[openspec:calendar-events#Events button#No feeds]]
    it("is not shown without feeds", async () => {
      const h = await setup({ now: NOW });
      expect(eventsButton(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:calendar-events#Events button#Other boards]]
    it("is not shown in All, which shows no events", async () => {
      const h = await withFeed();
      await show(h, "All");
      expect(eventsButton(h)).toBeNull();
      expect(h.$(".qx-event, .qx-event-line")).toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#View preferences#Events choice survives a restart]]
    it("keeps the choice after a restart", async () => {
      const h = await withFeed();
      await h.click(eventsButton(h)!);
      expect(h.saved.showEvents).toBe(false);
      await h.restart();
      await settle();
      expect(h.$(".qx-event-line")).toBeNull();
      expect(eventsButton(h)!.getAttribute("aria-label")).toBe("Show events");
    });
  });

  describe("searching events", () => {
    const search = async (h: Harness, q: string) => {
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, q);
      await settle();
    };

    // @tg: verifies:: [[openspec:calendar-events#Searching events#Search by title]]
    it("shows only events whose title contains the search text", async () => {
      const h = await withFeed();
      await search(h, "stand");
      expect(line(cardFor(h, "Today"))).toBe("1 event · 09:30 Standup");
    });

    // @tg: verifies:: [[openspec:calendar-events#Searching events#Search by location]]
    it("matches the location", async () => {
      const h = await withFeed();
      await search(h, "room 4");
      expect(line(cardFor(h, "Today"))).toBe("1 event · 11:00 Review");
    });

    // @tg: verifies:: [[openspec:calendar-events#Searching events#Tag filter]]
    it("keeps events under a tag filter and a list filter", async () => {
      const h = await withFeed({ files: { Work: "- [ ] Invoice #billing 📅 2026-12-18" } });
      h.ctx.activeTag = "billing";
      h.ctx.render();
      expect(h.titles()).toEqual(["Invoice"]);
      expect(line(cardFor(h, "Today"))).toContain("3 events");
      h.ctx.filters = [{ kind: "tag", value: "billing", negated: false }];
      h.ctx.render();
      expect(line(cardFor(h, "Today"))).toContain("3 events");
      h.ctx.filters = [{ kind: "list", value: "Work", negated: true }];
      h.ctx.render();
      expect(line(cardFor(h, "Today"))).toContain("3 events");
    });

    // @tg: verifies:: [[openspec:calendar-events#Searching events#Not among other matches]]
    it("lists no event under Matches in other views", async () => {
      const h = await withFeed({ files: { Work: "- [ ] Standup notes" } });
      await show(h, "All");
      await search(h, "standup");
      expect(h.root.textContent).not.toContain("Standup ·");
      expect(h.$(".qx-event")).toBeNull();
    });
  });

  describe("events are not tasks", () => {
    // @tg: verifies:: [[openspec:calendar-events#Events are not tasks#Day progress]]
    it("leaves events out of the day progress", async () => {
      const h = await withFeed({ files: { Work: "- [x] Done 📅 2026-12-18 ✅ 2026-12-18\n- [ ] Open 📅 2026-12-18" } });
      expect(text(h.$(".qx-day-progress-text"))).toBe("1/2 (50%)");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events are not tasks#Sidebar counts]]
    it("leaves events out of the sidebar counts", async () => {
      const h = await withFeed();
      const badge = (el: HTMLElement) => el.querySelector(".qx-rail-badge")?.textContent ?? null;
      expect(badge(h.railItem("My day"))).toBe("2");
      expect(badge(h.railItem("Schedule"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events are not tasks#Daily report]]
    it("leaves events out of the daily report", async () => {
      const h = await withFeed({ files: { Work: "- [ ] Standup notes ⏰ 09:00 📅 2026-12-19" }, feed: ics("UID:s\nSUMMARY:Standup\nDTSTART:20261219T093000") });
      await h.runCommand("Copy daily report");
      expect(h.clipboard.text).toContain("Standup notes");
      expect(h.clipboard.text.replace("Standup notes", "")).not.toContain("Standup");
    });

    // @tg: verifies:: [[openspec:calendar-events#Events are not tasks#Past events]]
    it("does not show a past event on today's card", async () => {
      const h = await withFeed({ feed: ics("UID:p\nSUMMARY:Old meeting\nDTSTART:20261215T090000") });
      expect(line(cardFor(h, "Today"))).toBe("");
      expect(h.root.textContent).not.toContain("Old meeting");
    });

    it("writes no event to the vault and leaves the statistics alone", async () => {
      const h = await withFeed();
      await h.runCommand("Refresh calendars");
      expect(h.vault.writes).toEqual([]);
      await show(h, "Statistics");
      expect(h.root.textContent).not.toContain("Standup");
    });
  });

  describe("events on phones", () => {
    // @tg: verifies:: [[openspec:calendar-events#Events on phones#Tap an event]]
    it("opens the details across the screen's width with a close button", async () => {
      const h = await withFeed({ width: 400, coarse: true });
      await h.click(line_(h));
      await h.click(event(h, "Review"));
      const p = h.$(".qx-event-details")!;
      expect(getComputedStyle(p).left).toBe("8px");
      expect(getComputedStyle(p).width).toBe("auto");
      expect(h.button("Create task", p)).toBeTruthy();
      await h.click(p.querySelector(".qx-event-details-close")!);
      expect(h.$(".qx-event-details")).toBeNull();
    });

    // @tg: verifies:: [[openspec:calendar-events#Events on phones#Long-press]]
    it("does not start batch mode on a long-press", async () => {
      const h = await withFeed({ width: 400, coarse: true });
      await h.click(line_(h));
      await h.touch(event(h, "Review"), { x: 10, y: 10 }, { x: 10, y: 10 }, 800);
      expect(h.ctx.batchMode).toBe(false);
    });
  });
});

/** The event line of today's card */
function line_(h: Harness): HTMLElement {
  return cardFor(h, "Today").querySelector(".qx-event-line")!;
}

function Notice_clear(h: Harness) {
  h.notices.length = 0;
}
