import { normalizePath, type Plugin } from "obsidian";
import { pluginFolder } from "@quiet-tasks/task-store/history/file";
import { hostSupports } from "../hostFeatures";

/** The highest number of backups that can be chosen */
export const MAX_SETTINGS_BACKUPS = 9;
export const DEFAULT_SETTINGS_BACKUPS = 2;
/** A new backup is made when the newest one is at least this old */
const BACKUP_INTERVAL = 3 * 60 * 60 * 1000;

/** A saved number of backups: a whole number from 0 (off) to `MAX_SETTINGS_BACKUPS`, anything else is the default */
// @tg: implements:: [[openspec:settings#Settings backups]]
export function toBackupCount(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_SETTINGS_BACKUPS ? value : DEFAULT_SETTINGS_BACKUPS;
}

/** Whether parsed JSON holds settings: an object with at least one entry */
function holdsSettings(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length > 0;
}

/**
 * Numbered copies of the settings file next to it: `data.json.backup1` is the newest, higher numbers are older. Nothing
 * here throws: a failure is logged, and neither loading nor saving the settings depends on a backup.
 */
// @tg: implements:: [[decisions#Numbered backups next to the settings file]]
export class SettingsBackups {
  /** Runs in order, so that saves in quick succession do not move the files at the same time */
  private queue: Promise<void> = Promise.resolve();

  constructor(private plugin: Plugin) {}

  private get adapter() {
    return this.plugin.app.vault.adapter;
  }
  private get dataPath(): string {
    return normalizePath(`${pluginFolder(this.plugin.app, this.plugin.manifest)}/data.json`);
  }
  private path(n: number): string {
    return `${this.dataPath}.backup${n}`;
  }

  /** After a save: delete backups above `max`, and back `settings` up if the newest backup is old enough */
  // @tg: implements:: [[openspec:settings#Settings backups]]
  update(settings: object, max: number): Promise<void> {
    if (!hostSupports("vaultFiles")) return Promise.resolve();
    return this.run(async () => {
      await this.removeAbove(max);
      if (max > 0 && (await this.isDue())) await this.add(settings, max);
    });
  }

  /** Delete all backups and start over with `settings`, for data that must not stay in older copies */
  // @tg: implements:: [[openspec:settings#Settings backups]]
  replaceAll(settings: object, max: number): Promise<void> {
    return this.run(async () => {
      await this.removeAbove(0);
      if (max > 0) await this.add(settings, max);
    });
  }

  /**
   * If the settings file is missing or holds no settings, save the newest readable backup as the settings file. Returns
   * when that backup was made, or null if nothing was restored. A file that exists but cannot be read (e.g. it is
   * locked) is left alone: its content may be fine.
   */
  // @tg: implements:: [[openspec:settings#Restoring the settings from a backup]]
  async restore(): Promise<Date | null> {
    try {
      if (holdsSettings(await this.plugin.loadData())) return null;
      if (await this.adapter.exists(this.dataPath)) await this.adapter.read(this.dataPath);
    } catch (e) {
      console.error("[Quiet Tasks] Could not read data.json, no backup is restored:", e);
      return null;
    }
    for (let n = 1; n <= MAX_SETTINGS_BACKUPS; n++) {
      const path = this.path(n);
      try {
        const stat = await this.adapter.stat(path);
        if (!stat) continue;
        const settings: unknown = JSON.parse(await this.adapter.read(path));
        if (!holdsSettings(settings)) continue;
        await this.plugin.saveData(settings);
        return new Date(stat.mtime);
      } catch (e) {
        console.error(`[Quiet Tasks] Could not restore ${path}:`, e);
      }
    }
    return null;
  }

  private run(task: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(task).catch((e) => console.error("[Quiet Tasks] Could not back up the settings:", e));
    return this.queue;
  }

  private async isDue(): Promise<boolean> {
    const newest = await this.adapter.stat(this.path(1));
    if (!newest) return true;
    const age = Date.now() - newest.mtime;
    // A backup from the future: the clock was wrong when it was made
    return age < 0 || age >= BACKUP_INTERVAL;
  }

  private async removeAbove(max: number): Promise<void> {
    for (let n = MAX_SETTINGS_BACKUPS; n > max; n--) {
      if (await this.adapter.exists(this.path(n))) await this.adapter.remove(this.path(n));
    }
  }

  /** Move each backup one number up as far as needed to free number 1, and write `settings` there */
  private async add(settings: object, max: number): Promise<void> {
    // As text now: the settings can change while the files are moved
    const text = JSON.stringify(settings, null, 2);
    let free = 1;
    while (free <= max && (await this.adapter.exists(this.path(free)))) free++;
    if (free > max) {
      await this.adapter.remove(this.path(max));
      free = max;
    }
    for (let n = free; n > 1; n--) await this.adapter.rename(this.path(n - 1), this.path(n));
    const folder = pluginFolder(this.plugin.app, this.plugin.manifest);
    if (!(await this.adapter.exists(folder))) await this.adapter.mkdir(folder);
    await this.adapter.write(this.path(1), text);
  }
}
