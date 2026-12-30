// The calendar store: the events of every feed, fetched or read from the vault, kept in a cache file per feed in the
// plugin's folder, and expanded into occurrences for the days a board shows. Events never become tasks.
import { Events } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { addDays, fmtDate, parseDateOrToday } from "@quiet-tasks/utilities/dates";
import type { CalendarFeed } from "@quiet-tasks/calendar/feeds";
import { fetchAddress, secretName, sourceKind } from "@quiet-tasks/calendar/feeds";
import { NotACalendarError, eventCount, occurrencesBetween, parseFeed, type ParsedFeed } from "@quiet-tasks/calendar/ics";
import { eventsOnDay, sortEvents, type DayEvent } from "@quiet-tasks/calendar/days";

/** What a feed's cache file holds: the feed's text as fetched last, and when */
export interface CacheEntry {
  fetchedAt: number;
  text: string;
}

/** The plugin's access to settings, the network, the vault, the cache files and secret storage */
export interface CalendarHost {
  feeds(): CalendarFeed[];
  fetch(url: string): Promise<{ status: number; text: string }>;
  /** The text of a vault file, or null when there is none */
  readVaultFile(path: string): Promise<string | null>;
  cache: {
    read(id: string): Promise<CacheEntry | null>;
    write(id: string, entry: CacheEntry): Promise<void>;
    remove(id: string): Promise<void>;
  };
  /** Obsidian's secret storage, or null before Obsidian 1.11.4 */
  secrets(): { get(name: string): string | null; set(name: string, value: string): void } | null;
}

/** What the settings and the events button show about a feed */
export interface FeedState {
  parsed: ParsedFeed | null;
  /** Events found at the last successful read */
  count: number | null;
  /** Time of the last successful fetch (or of the cache's fetch) */
  updatedAt: number | null;
  /** Why the last refresh failed, already translated and without the address; null after a success */
  error: string | null;
  /** The address is a secret that this device does not have */
  missingAddress: boolean;
}

export class CalendarStore extends Events {
  private states = new Map<string, FeedState>();
  /** Expanded events by range, reset on every change */
  private ranges = new Map<string, Map<string, DayEvent[]>>();
  /** Time of the last refresh of all feeds (0: none yet) */
  lastRefresh = 0;
  /** Whether `refreshAll` is still waiting for a feed */
  refreshing = false;
  /** Bumped on every change, so views can tell */
  rev = 0;

  constructor(private host: CalendarHost) {
    super();
  }

  state(id: string): FeedState {
    let s = this.states.get(id);
    if (!s) {
      s = { parsed: null, count: null, updatedAt: null, error: null, missingAddress: false };
      this.states.set(id, s);
    }
    return s;
  }

  private changed() {
    this.ranges.clear();
    this.rev++;
    this.trigger("update");
  }

  /** Whether any feed exists (the events button is shown only then) */
  hasFeeds(): boolean {
    return this.host.feeds().length > 0;
  }

  /** Whether the last refresh of an enabled feed failed (the events button then shows a warning mark) */
  // @tg: implements:: [[openspec:calendar-events#Feed errors]]
  hasWarning(): boolean {
    return this.host.feeds().some((f) => f.enabled && (this.state(f.id).error !== null || this.state(f.id).missingAddress));
  }

  /** A feed's address or path; for an address kept as a secret, the secret on this device, or null when it has none */
  // @tg: implements:: [[openspec:calendar-events#Feed URLs as secrets]]
  sourceOf(feed: CalendarFeed): string | null {
    if (feed.secret) {
      const value = this.host.secrets()?.get(feed.secret) ?? null;
      return value ? value : null;
    }
    return feed.source || null;
  }

  /** Read the cache file of every feed, so events are shown before (or without) a refresh */
  // @tg: implements:: [[openspec:calendar-events#Event cache]]
  async loadCache(): Promise<void> {
    for (const feed of this.host.feeds()) {
      const s = this.state(feed.id);
      if (s.parsed) continue;
      try {
        const entry = await this.host.cache.read(feed.id);
        if (!entry) continue;
        s.parsed = parseFeed(entry.text);
        s.count = eventCount(s.parsed);
        s.updatedAt = entry.fetchedAt;
      } catch {
        // A cache file that cannot be read is fetched again by the next refresh
      }
    }
    this.changed();
  }

  /**
   * Fetch or read one feed. On success its events, count and time are replaced and the cache is written; on failure
   * the events fetched last stay and the reason is kept. Returns whether it succeeded.
   */
  // @tg: implements:: [[openspec:calendar-events#Feed errors]]
  // @tg: implements:: [[openspec:calendar-events#Feed URLs stay private]]
  async refreshFeed(feed: CalendarFeed, notify = true): Promise<boolean> {
    const s = this.state(feed.id);
    const source = this.sourceOf(feed);
    s.missingAddress = !!feed.secret && source === null;
    if (source === null) {
      s.error = s.missingAddress ? null : tr("calendar.errorNoSource");
      if (s.missingAddress) s.parsed = null;
      if (notify) this.changed();
      return false;
    }
    let ok = false;
    try {
      let text: string;
      if (sourceKind(source) === "file") {
        const t = await this.host.readVaultFile(source);
        if (t === null) throw new FeedError(tr("calendar.errorFileMissing"));
        text = t;
      } else {
        let res: { status: number; text: string };
        try {
          res = await this.host.fetch(fetchAddress(source));
        } catch {
          throw new FeedError(tr("calendar.errorNetwork"));
        }
        if (res.status >= 400) throw new FeedError(tr("calendar.errorServer", { status: res.status }));
        text = res.text;
      }
      const parsed = parseFeed(text);
      const fetchedAt = Date.now();
      s.parsed = parsed;
      s.count = eventCount(parsed);
      s.updatedAt = fetchedAt;
      s.error = null;
      ok = true;
      try {
        await this.host.cache.write(feed.id, { fetchedAt, text });
      } catch {
        // Without a cache file the events are fetched again at the next start
      }
    } catch (e) {
      // Only the translated reason is kept: errors of the network layer can contain the address
      s.error = e instanceof FeedError ? e.message : e instanceof NotACalendarError ? tr("calendar.errorNotCalendar") : tr("calendar.errorUnreadable");
    }
    if (notify) this.changed();
    return ok;
  }

  /** Refresh every enabled feed; returns the names of those that failed */
  // @tg: implements:: [[openspec:calendar-events#Refreshing feeds]]
  async refreshAll(): Promise<string[]> {
    this.lastRefresh = Date.now();
    this.refreshing = true;
    const failed: string[] = [];
    try {
      for (const feed of this.host.feeds()) {
        if (!feed.enabled) continue;
        if (!(await this.refreshFeed(feed, false))) failed.push(feed.name || tr("calendar.unnamed"));
      }
    } finally {
      this.refreshing = false;
    }
    this.changed();
    return failed;
  }

  /** Forget a deleted feed: its events and its cache file */
  // @tg: implements:: [[openspec:calendar-events#Calendar feeds]]
  async removeFeed(id: string): Promise<void> {
    this.states.delete(id);
    try {
      await this.host.cache.remove(id);
    } catch {
      // Already gone
    }
    this.changed();
  }

  /** Tell views that the feeds' settings changed (enabled, color, name) */
  settingsChanged() {
    this.changed();
  }

  /**
   * Move the addresses of the feeds into secret storage (`on`) or back into the settings. Paths of vault files stay in
   * the settings. Returns false when secret storage is not available.
   */
  // @tg: implements:: [[openspec:calendar-events#Feed URLs as secrets]]
  moveAddresses(on: boolean): boolean {
    const secrets = this.host.secrets();
    if (!secrets) return false;
    for (const feed of this.host.feeds()) {
      if (on) {
        if (feed.secret || sourceKind(feed.source) !== "url") continue;
        const name = secretName(feed);
        secrets.set(name, feed.source);
        feed.secret = name;
        feed.source = "";
      } else if (feed.secret) {
        feed.source = secrets.get(feed.secret) ?? "";
        secrets.set(feed.secret, "");
        delete feed.secret;
      }
    }
    return true;
  }

  /**
   * The events of the enabled feeds on every day from `from` to `to`, sorted, by date. Each range is expanded once
   * until the next change.
   */
  // @tg: implements:: [[openspec:calendar-events#Events on a day]]
  eventsByDay(from: string, to: string): Map<string, DayEvent[]> {
    const key = `${from}|${to}`;
    const cached = this.ranges.get(key);
    if (cached) return cached;
    const days: string[] = [];
    for (let d = parseDateOrToday(from); fmtDate(d) <= to; d = addDays(d, 1)) days.push(fmtDate(d));
    const out = new Map<string, DayEvent[]>(days.map((d) => [d, []]));
    for (const feed of this.host.feeds()) {
      if (!feed.enabled) continue;
      const s = this.state(feed.id);
      if (!s.parsed || s.missingAddress) continue;
      const occ = occurrencesBetween(s.parsed, from, to);
      const info = { id: feed.id, name: feed.name, color: feed.color };
      for (const d of days) out.get(d)?.push(...eventsOnDay(occ, info, d));
    }
    for (const d of days) out.set(d, sortEvents(out.get(d) ?? []));
    this.ranges.set(key, out);
    return out;
  }
}

/** A failed refresh with a reason the user may see */
class FeedError extends Error {}
