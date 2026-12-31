// The plugin as it runs in the web app on a real vault. The settings file belongs to the plugin inside Obsidian, which can
// be another version: only what the user changes here goes into it, everything else stays as it is in the file
import type { App } from "@quiet-tasks/obsidian-browser/workspace/app";
import { encodeText, StorageError, type FileStat, type VaultStorage } from "@quiet-tasks/obsidian-browser/vault/storage";
import { plainText } from "@quiet-tasks/obsidian-browser/vault/textForm";
import QxPlugin from "../src/main";
import type { QxSettings } from "../src/settings";
import { hasUnknownFormat } from "./vaultCheck";

type Json = Record<string, unknown>;

export interface VaultPluginOptions {
  /** The files themselves. The vault can't be used, as the settings are saved in the middle of its first change */
  files: VaultStorage;
  readOnly: boolean;
  onNotSaved: () => void;
  /** What was found when the vault was looked at before. The defaults only take the place of settings that are not there */
  settings?: "some" | "none" | "unreadable";
  /** Another program saved settings that say how to write tasks in an unknown way. From then on nothing may be changed */
  onUnknownFormat?: () => void;
}

/** What the plugin fills in or notes down by itself. In a vault without settings that is no reason to make the file */
const AUTOMATIC = new Set<string>(["hints", "listColors", "whatNowSkips"] satisfies (keyof QxSettings)[]);
const TRIES = 3;

const clone = <T>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T));

// @tg: implements:: [[decisions#Web app writes only the settings that changed]]
export class VaultPlugin extends QxPlugin {
  /** Each setting as JSON, as it was last read or handed over to be saved */
  private known: Record<string, string | undefined> = {};
  /** What is not in the file yet */
  private pending: Json = {};
  /** The text of the settings file, null without one */
  private text: string | null = null;
  /** Nothing is saved before the user does something, so that opening a vault leaves the settings alone */
  private isUsed = false;
  private queue: Promise<void> = Promise.resolve();
  /** What is on its way into the file */
  private writing: Json = {};
  /** The end of the last reading of settings that another program changed */
  private reloading: Promise<void> = Promise.resolve();
  private readError: unknown = null;
  private isLocked: boolean;
  private readonly backUp: (settings: object, max: number) => Promise<void>;

  constructor(
    app: App,
    manifest: { id: string; name: string; version: string; dir: string },
    private readonly options: VaultPluginOptions
  ) {
    super(app as never, manifest as never);
    this.isLocked = options.readOnly;
    // Only with what is in the file, and after it was saved
    this.backUp = this.backups.update.bind(this.backups);
    this.backups.update = () => Promise.resolve();
    // Vaults that would need it are not opened, see vaultCheck.ts
    this.backups.restore = () => Promise.resolve(null);
  }

  private get path(): string {
    return `${this.manifest.dir}/data.json`;
  }
  /** Whether changes wait to be saved, for a page that is about to close */
  get hasUnsavedSettings(): boolean {
    return this.isUsed && !this.isLocked && this.isWorthSaving();
  }
  private isWorthSaving(): boolean {
    const keys = Object.keys(this.pending);
    return this.text === null ? keys.some((key) => !AUTOMATIC.has(key)) : keys.length > 0;
  }

  private async readFile(): Promise<{ text: string; stat: FileStat } | null> {
    const stat = await this.options.files.stat(this.path);
    return stat?.type === "file" ? { text: plainText(await this.options.files.read(this.path)), stat } : null;
  }

  // ---------- Reading ----------

  // @tg: implements:: [[decisions#Web app keeps settings usable for the installed version]]
  async loadData(): Promise<any> {
    this.readError = null;
    try {
      const file = await this.readFile();
      if (!file) {
        this.text = null;
        // Some programs replace a file by deleting it first
        if (this.options.settings === "some") throw new StorageError("not-found", this.path);
        return null;
      }
      const data = this.understood(file.text);
      this.text = file.text;
      return { ...data, ...this.writing, ...this.pending };
    } catch (e) {
      this.readError = e;
      throw e;
    }
  }
  /** The settings in the text of the file, which must not be replaced if there is something else in it */
  private understood(text: string): Json {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new SyntaxError("The file holds no settings");
    if (!this.isLocked && hasUnknownFormat(data as Json)) {
      this.isLocked = true;
      this.options.onUnknownFormat?.();
      throw new StorageError("denied", this.path, "The settings have an unknown way to write tasks");
    }
    return data as Json;
  }

  protected async loadSettings(keepOnError?: boolean) {
    const result = await super.loadSettings(keepOnError);
    // With the defaults the app would write to other folders, and delete old entries of the logs
    if (this.readError && !keepOnError && this.options.settings !== "unreadable") throw this.readError;
    if (result !== null) this.known = Object.fromEntries(Object.entries(this.settings).map(([key, value]) => [key, JSON.stringify(value)]));
    return result;
  }

  /** The settings file may have been changed by another program */
  async lookAtSettings(): Promise<void> {
    let isChanged = false;
    await (this.queue = this.queue
      .then(async () => {
        const file = await this.readFile();
        // Deleted: the next change brings back all of them
        if (!file) return void (this.text = null);
        if (file.text === this.text) return;
        this.collect(this.settings);
        isChanged = true;
      })
      .catch((e) => console.warn("[Quiet Tasks] Could not read the changed settings:", e)));
    if (isChanged) await this.reload();
  }
  /** One after the other, so that the newest settings are the ones that stay. Not in `queue`, for which it may wait itself */
  private reload(): Promise<void> {
    return (this.reloading = this.reloading.then(() => this.onExternalSettingsChange()).catch((e) => console.warn("[Quiet Tasks] Could not use the changed settings:", e)));
  }

  // ---------- Saving ----------

  /** The settings that differ from what is known go to `pending` */
  private collect(settings: object) {
    for (const [key, value] of Object.entries(settings)) {
      const json = JSON.stringify(value);
      if (json === this.known[key]) continue;
      this.known[key] = json;
      this.pending[key] = clone(value);
    }
  }

  async saveData(settings: object): Promise<void> {
    this.collect(settings);
    await this.savePending();
  }

  /** The user pressed a key or a button: from now on changes are saved */
  used() {
    if (this.isUsed) return;
    this.isUsed = true;
    void this.savePending();
  }

  /**
   * Before the first change of a file in a vault without settings. Which names and signs the tasks are written with has to
   * be in the vault, or the plugin in Obsidian might choose others by its language and not understand them
   */
  // @tg: implements:: [[decisions#Web app writes only the settings that changed]]
  async saveInitialSettings(): Promise<void> {
    if (this.isLocked) return;
    if (this.text === null && !(await this.write(true))) throw new StorageError("denied", this.path, "The settings could not be saved");
  }

  /** Saves what is pending; what fails stays pending, for the next time */
  savePending(): Promise<void> {
    if (!this.hasUnsavedSettings) return Promise.resolve();
    return (this.queue = this.queue.then(async () => {
      if (this.hasUnsavedSettings) await this.write(false);
    }));
  }

  /** Whether the file has the settings now */
  private async write(initial: boolean): Promise<boolean> {
    const { files } = this.options;
    const taken = this.pending;
    this.pending = {};
    this.writing = taken;
    try {
      for (let tries = 1; ; tries++) {
        const file = await this.readFile();
        if (file && initial) {
          // Made by another program just now. The next change can be written the way it says
          void this.reload();
          throw new StorageError("changed", this.path);
        }
        // Fails if there is something else in it, which must not be replaced
        const before = file ? this.understood(file.text) : (clone(this.settings) as unknown as Json);
        const settings = { ...before, ...taken };
        const text = JSON.stringify(settings, null, 2);
        try {
          if (!file) await files.mkdir(this.manifest.dir!);
          await files.write(this.path, encodeText(text), file ? { mode: "replace", unchangedSince: file.stat } : { mode: "create" });
        } catch (e) {
          if (tries < TRIES && e instanceof StorageError && (e.code === "changed" || e.code === "exists")) continue;
          throw e;
        }
        // What another program changed meanwhile is not in the app yet
        const isOther = !!file && file.text !== this.text;
        this.text = text;
        if (isOther) void this.reload();
        void this.backUp(settings, (settings as unknown as QxSettings).settingsBackups);
        return true;
      }
    } catch (e) {
      this.pending = { ...taken, ...this.pending };
      console.error("[Quiet Tasks] Could not save the settings:", e);
      this.options.onNotSaved();
      return false;
    } finally {
      this.writing = {};
    }
  }

  /** Not in a vault without settings, where the user chose nothing yet */
  async autoPostpone(): Promise<number> {
    return this.isLocked || this.text === null ? 0 : super.autoPostpone();
  }
}
