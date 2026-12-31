// What a visitor of the demo changed, kept in the browser: the files of the vault, among them the settings, and what the
// plugin keeps on the device. All of it is in one entry of `localStorage`, which the browser replaces as a whole or not at
// all. So the entry is always a state that the demo really had
import { MemoryStorage, type MemorySnapshot } from "@quiet-tasks/obsidian-browser/vault/memory";
import { DEMO_KEYS, type Saving } from "./demoPage";

/** Another format gets another number. What is saved under other numbers is left alone */
const KEY = `${DEMO_KEYS}1`;
/** How long changes are collected before they are saved together. One action often writes several files */
const SAVE_AFTER = 100;

interface SavedState {
  vault: MemorySnapshot;
  device: Record<string, string>;
}

/** Takes the place of the page's `localStorage` for the app, whose entries become a part of the saved state */
class DeviceStorage implements Storage {
  private readonly items: Map<string, string>;
  private readonly onChange: () => void;
  [name: string]: unknown;

  constructor(items: Record<string, string>, onChange: () => void) {
    this.items = new Map(Object.entries(items));
    this.onChange = onChange;
  }
  get length() {
    return this.items.size;
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null;
  }
  getItem(key: string) {
    return this.items.get(String(key)) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.getItem(key) === String(value)) return;
    this.items.set(String(key), String(value));
    this.onChange();
  }
  removeItem(key: string) {
    if (this.items.delete(String(key))) this.onChange();
  }
  clear() {
    this.items.clear();
    this.onChange();
  }
  all(): Record<string, string> {
    return Object.fromEntries(this.items);
  }
}

// @tg: implements:: [[decisions#Demo keeps its state in one entry]]
export class DemoState {
  saving: Saving = "kept";
  /** Called when `saving` changes */
  onSaving: ((saving: Saving) => void) | null = null;
  /** The saved files, or null for a visitor without any */
  vault: MemoryStorage | null = null;
  readonly device: DeviceStorage;
  /** The entry as this tab last read or wrote it. If there is another one now, it is from another tab */
  private known: string | null = null;
  private changed = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** `browser`: the `localStorage` of the page, or null where the browser blocks it */
  constructor(private readonly browser: Storage | null) {
    let device: Record<string, string> = {};
    try {
      if (!browser) throw new Error("There is no storage");
      this.known = browser.getItem(KEY);
      const others = Array.from({ length: browser.length }, (_, i) => browser.key(i)).some((key) => key !== KEY && key?.startsWith(DEMO_KEYS));
      if (this.known === null && others) this.saving = "unreadable";
    } catch {
      this.saving = "memory";
    }
    if (this.saving === "kept" && this.known !== null) {
      try {
        const saved = JSON.parse(this.known) as SavedState;
        const isDevice = typeof saved.device === "object" && Object.values(saved.device).every((value) => typeof value === "string");
        if (!isDevice) throw new TypeError("Not a saved state");
        this.vault = MemoryStorage.restore(saved.vault);
        device = saved.device;
      } catch {
        this.saving = "unreadable";
      }
    }
    this.device = new DeviceStorage(device, () => this.saveSoon());
  }

  /** Follows the files that the app works on. Those of a first visit are saved at once, which also shows if that works */
  start(vault: MemoryStorage) {
    const isNew = this.vault === null;
    this.vault = vault;
    vault.onChange = () => this.saveSoon();
    if (!isNew || this.saving !== "kept") return;
    this.changed = true;
    this.save();
    if (this.isSaving("failing")) this.set("memory");
  }

  private saveSoon() {
    this.changed = true;
    this.timer ??= setTimeout(() => this.save(), SAVE_AFTER);
  }

  /** Saves the changes that are not saved yet. After a failure, the next change tries again */
  save() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (!this.changed || !this.vault || !this.isUpToDate()) return;
    const state: SavedState = { vault: this.vault.snapshot(), device: this.device.all() };
    const text = JSON.stringify(state);
    try {
      this.browser!.setItem(KEY, text);
    } catch {
      this.set("failing");
      return;
    }
    this.known = text;
    this.changed = false;
    this.set("kept");
  }

  /** Whether this tab may save: it does so at all, and no other tab saved or reset the demo since */
  isUpToDate(): boolean {
    if (!this.isSaving("kept") && !this.isSaving("failing")) return false;
    try {
      if (this.browser!.getItem(KEY) === this.known) return true;
    } catch {
      this.set("failing");
      return false;
    }
    this.set("outdated");
    return false;
  }

  private isSaving(saving: Saving) {
    return this.saving === saving;
  }
  private set(saving: Saving) {
    if (this.saving === saving) return;
    this.saving = saving;
    this.onSaving?.(saving);
  }
}
