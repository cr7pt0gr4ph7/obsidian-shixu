// The deleted tasks file and the activity log as the task store uses them: resolving their paths from the settings,
// reading them on demand (never cached), dropping expired entries with the next write and writing them through the
// vault adapter
import type { App } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import type { QxSettings } from "#obsidian-plugin/settings/index";
import { AdapterFile, isExpired, localStamp, toRetention, type Retention } from "./file";
import {
  dropEntries,
  entriesOf,
  entryDay,
  entryKey,
  insertEntry,
  parseDeletedFile,
  serializeDeletedFile,
  type DeletedEntry,
} from "./deleted";
import { appendLogEntry, dropLogDays, hasLogEntries, parseLogFile, serializeLogFile, type LogDay, type LogEntry } from "./log";

export interface HistoryHost {
  app: App;
  getSettings(): QxSettings;
  /** The plugin's own folder, e.g. `.obsidian/plugins/quiet-tasks` */
  pluginDir: string;
  /** Mark a write as the plugin's own, so the vault watcher does not re-read the lists for it */
  markSelfWrite(path: string): void;
}

/** "Recently deleted": the deleted tasks file */
export class DeletedTasks {
  readonly file: AdapterFile;

  constructor(private host: HistoryHost) {
    this.file = new AdapterFile(host.app, () => this.path, (p) => host.markSelfWrite(p));
  }

  get retention(): Retention {
    return toRetention(this.host.getSettings().keepDeletedTasks);
  }

  get defaultPath(): string {
    return `${this.host.pluginDir}/deleted-tasks.md`;
  }

  // @tg: implements:: [[openspec:recently-deleted#Deleted tasks file]]
  get path(): string {
    return this.host.getSettings().deletedTasksFile || this.defaultPath;
  }

  private expired(e: DeletedEntry, today: string): boolean {
    // With keeping off, the entries already kept stay until they are removed by hand
    return isExpired(entryDay(e), today, this.retention);
  }

  /** The kept tasks that have not expired, oldest first */
  // @tg: implements:: [[openspec:recently-deleted#Retention period]]
  // @tg: implements:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin]]
  async entries(): Promise<DeletedEntry[]> {
    const today = localStamp().day;
    return entriesOf(parseDeletedFile(await this.file.read())).filter((e) => !this.expired(e, today));
  }

  /** Change the file; expired entries are dropped with every write */
  private change(fn: (file: ReturnType<typeof parseDeletedFile>) => boolean | void): Promise<void> {
    return this.file.change((text) => {
      const file = parseDeletedFile(text);
      const today = localStamp().day;
      const dropped = dropEntries(file, (e) => this.expired(e, today));
      const changed = fn(file);
      if (changed === false && !dropped) return null;
      return serializeDeletedFile(file, tr("history.deletedTasksHeading"));
    });
  }

  async add(entries: DeletedEntry[]): Promise<void> {
    if (!entries.length) return;
    await this.change((file) => {
      for (const e of entries) file.blocks.push({ kind: "entry", entry: e });
    });
  }

  /** Remove the first entry equal to each of `entries`; returns how many were found */
  async remove(entries: DeletedEntry[]): Promise<number> {
    let found = 0;
    await this.change((file) => {
      for (const e of entries) {
        const key = entryKey(e);
        const at = file.blocks.findIndex((b) => b.kind === "entry" && entryKey(b.entry) === key);
        if (at >= 0) {
          file.blocks.splice(at, 1);
          found++;
        }
      }
      return found > 0;
    });
    return found;
  }

  /** Put entries back in the order of their times */
  async putBack(entries: DeletedEntry[]): Promise<void> {
    await this.change((file) => {
      for (const e of entries) insertEntry(file, e);
    });
  }

  /** Remove every entry, the expired ones included */
  async empty(): Promise<void> {
    await this.change((file) => {
      dropEntries(file, () => true);
    });
  }
}

/** "Activity": the activity log */
export class ActivityLog {
  readonly file: AdapterFile;
  /** Whether a failed write was reported in this session */
  failureReported = false;

  constructor(private host: HistoryHost) {
    this.file = new AdapterFile(host.app, () => this.path, (p) => host.markSelfWrite(p));
  }

  get retention(): Retention {
    return toRetention(this.host.getSettings().keepActivityLog);
  }

  get defaultPath(): string {
    return `${this.host.pluginDir}/activity-log.md`;
  }

  // @tg: implements:: [[openspec:activity-log#Activity log file]]
  get path(): string {
    return this.host.getSettings().activityLogFile || this.defaultPath;
  }

  /** The days that have not expired, oldest first */
  // @tg: implements:: [[openspec:activity-log#Log retention]]
  async days(): Promise<LogDay[]> {
    const today = localStamp().day;
    return parseLogFile(await this.file.read()).days.filter((d) => !isExpired(d.day, today, this.retention));
  }

  /** Append an entry, unless logging is off; expired days are dropped with the write */
  // @tg: implements:: [[openspec:activity-log#Logging changes]]
  async append(entry: Omit<LogEntry, "time">): Promise<void> {
    if (this.retention === "off") return;
    const { day, time } = localStamp();
    await this.file.change((text) => {
      const file = parseLogFile(text);
      dropLogDays(file, (d) => isExpired(d, day, this.retention));
      appendLogEntry(file, day, { ...entry, time });
      return serializeLogFile(file, tr("history.activityLogHeading"));
    });
  }

  /** Remove every entry */
  // @tg: implements:: [[openspec:activity-log#Clearing the log]]
  async clear(): Promise<void> {
    await this.file.change((text) => {
      const file = parseLogFile(text);
      if (!hasLogEntries(file)) return null;
      dropLogDays(file, () => true);
      return serializeLogFile(file, tr("history.activityLogHeading"));
    });
  }
}
