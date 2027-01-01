// Calendar feeds as saved in the settings: name, source, color and "Enabled", and how a source is read

/** A calendar feed in the settings */
export interface CalendarFeed {
  /** Stable id, also the name of its cache file and its secret */
  id: string;
  name: string;
  /** An address (`https://`, `http://`, `webcal://`) or the path of an `.ics` file in the vault; "" while the address is a secret */
  source: string;
  color: string;
  enabled: boolean;
  /** The name of the secret that holds the address, while "Keep addresses out of the settings file" is on */
  secret?: string;
}

/** Colors new feeds get, in order: the first one no other feed uses */
export const FEED_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#14b8a6", "#ec4899", "#64748b"];

export type SourceKind = "url" | "file";

/** What a source is: an address, a vault `.ics` file, or null for anything else */
// @tg: implements:: [[openspec:calendar-events#Feed sources]]
export function sourceKind(source: string): SourceKind | null {
  const s = source.trim();
  if (/^(https?|webcal):\/\/[^\s/]+/i.test(s)) return "url";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s) && /\.ics$/i.test(s)) return "file";
  return null;
}

/** The address to fetch: `webcal://` is fetched as `https://` */
// @tg: implements:: [[openspec:calendar-events#Feed sources]]
export function fetchAddress(url: string): string {
  return url.trim().replace(/^webcal:\/\//i, "https://");
}

/** The host of an address, the only part of it the settings show (`calendar.google.com`) */
// @tg: implements:: [[openspec:calendar-events#Feed URLs stay private]]
export function hostOf(url: string): string {
  try {
    return new URL(fetchAddress(url)).host;
  } catch {
    return url.replace(/^[a-z]+:\/\//i, "").split(/[/?#]/)[0];
  }
}

/** A color for a new feed: the first of `FEED_COLORS` no feed uses yet */
export function nextFeedColor(feeds: CalendarFeed[]): string {
  const used = new Set(feeds.map((f) => f.color.toLowerCase()));
  return FEED_COLORS.find((c) => !used.has(c)) ?? FEED_COLORS[feeds.length % FEED_COLORS.length];
}

/** A new feed id */
export function newFeedId(feeds: CalendarFeed[]): string {
  const ids = new Set(feeds.map((f) => f.id));
  for (let i = 1; ; i++) {
    const id = `feed-${i}`;
    if (!ids.has(id)) return id;
  }
}

/** Saved feeds, with invalid entries dropped and missing fields filled in */
// @tg: implements:: [[openspec:calendar-events#Calendar feeds]]
export function normalizeFeeds(value: unknown): CalendarFeed[] {
  if (!Array.isArray(value)) return [];
  const out: CalendarFeed[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === "string" && /^[a-z0-9-]+$/.test(r.id) && !out.some((f) => f.id === r.id) ? r.id : newFeedId(out);
    const feed: CalendarFeed = {
      id,
      name: typeof r.name === "string" ? r.name : "",
      source: typeof r.source === "string" ? r.source : "",
      color: typeof r.color === "string" && /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : nextFeedColor(out),
      enabled: r.enabled !== false,
    };
    if (typeof r.secret === "string" && r.secret) feed.secret = r.secret;
    out.push(feed);
  }
  return out;
}

/** The name of the secret that holds a feed's address (lowercase letters, digits and dashes, as secret storage asks) */
export function secretName(feed: CalendarFeed): string {
  return `quiet-tasks-calendar-${feed.id}`;
}
