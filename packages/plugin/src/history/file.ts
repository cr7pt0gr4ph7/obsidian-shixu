// Markdown files the plugin keeps besides the list files (the deleted tasks file and the activity log): where they
// are, how long their entries are kept, and reading and writing them through the vault adapter, which also reaches
// the plugin's own folder inside Obsidian's configuration folder (not indexed by the vault)
import { normalizePath, type App } from "obsidian";

/** The choices of "Keep deleted tasks" and "Keep activity log" */
export type Retention = "7" | "30" | "90" | "forever" | "off";

export const RETENTIONS: readonly Retention[] = ["7", "30", "90", "forever", "off"];

/** A saved value as a retention, with `fallback` for anything else */
export function toRetention(value: unknown, fallback: Retention = "30"): Retention {
  return RETENTIONS.includes(value as Retention) ? (value as Retention) : fallback;
}

/** The number of days entries are kept, or null when they never expire ("∞", and "Off" for the entries already kept) */
export function retentionDays(r: Retention): number | null {
  return r === "forever" || r === "off" ? null : Number(r);
}

/** Days from the day `from` to the day `to` (both `YYYY-MM-DD`, local) */
export function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** Whether an entry of the day `day` has expired on the day `today` */
export function isExpired(day: string, today: string, r: Retention): boolean {
  const days = retentionDays(r);
  return days !== null && daysBetween(day, today) > days;
}

/** The days left until an entry of the day `day` expires, or null if it never does */
export function daysLeft(day: string, today: string, r: Retention): number | null {
  const days = retentionDays(r);
  return days === null ? null : Math.max(0, days - daysBetween(day, today));
}

/**
 * A path typed into a path setting: trimmed, normalized, with `.md` appended when missing; empty for the default path
 */
export function normalizeFilePath(input: string): string {
  const v = input.trim();
  if (!v) return "";
  const p = normalizePath(v);
  return /\.md$/i.test(p) ? p : `${p}.md`;
}

/** The plugin's own folder inside Obsidian's configuration folder, e.g. `.obsidian/plugins/quiet-tasks` */
export function pluginFolder(app: App, manifest: { id: string; dir?: string }): string {
  if (manifest.dir) return normalizePath(manifest.dir);
  const configDir = (app.vault as { configDir?: string }).configDir || ".obsidian";
  return normalizePath(`${configDir}/plugins/${manifest.id}`);
}

/** Local `YYYY-MM-DD` and `HH:MM` of a moment */
export function localStamp(d: Date = new Date()): { day: string; time: string } {
  const p = (n: number) => String(n).padStart(2, "0");
  return { day: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}` };
}

/** A Markdown file read and written whole through `app.vault.adapter`; never cached, so every use sees the file as it is */
export class AdapterFile {
  /** Writes in order, so that two changes in a row both read the file the other one wrote */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private app: App,
    /** The file's path, resolved anew on every use (the setting may change) */
    readonly path: () => string,
    /** Called before every write with the path, e.g. to mark the write as the plugin's own */
    private beforeWrite: (path: string) => void = () => {}
  ) {}

  /** The file's text, or null if it does not exist or cannot be read */
  async read(): Promise<string | null> {
    const path = this.path();
    try {
      if (!(await this.app.vault.adapter.exists(path))) return null;
      return await this.app.vault.adapter.read(path);
    } catch {
      return null;
    }
  }

  /**
   * Change the file: `fn` gets its current text (null if there is none) and returns the new text, or null to leave
   * the file as it is. Creates the file and its folders. Changes run one after another. Rejects if the file cannot be
   * written.
   */
  change(fn: (text: string | null) => string | null): Promise<void> {
    const run = this.queue.then(async () => {
      const next = fn(await this.read());
      if (next === null) return;
      const path = this.path();
      const slash = path.lastIndexOf("/");
      const dir = slash < 0 ? "" : path.slice(0, slash);
      const adapter = this.app.vault.adapter;
      if (dir && !(await adapter.exists(dir))) await adapter.mkdir(dir);
      this.beforeWrite(path);
      await adapter.write(path, next);
    });
    this.queue = run.catch(() => {});
    return run;
  }

  /** Resolves once every change started so far is done */
  async settled(): Promise<void> {
    await this.queue;
  }
}
