// What the web app looks at in a vault before it opens it: which version of the plugin is installed, and whether this one
// understands how the tasks are written there. It only reads
import { EMOJI_FIELDS } from "@quiet-tasks/task-parser/fieldNames";
import { DAY_EMOJIS, SUBTASK_INDENTS } from "@quiet-tasks/task-parser/format/options";
import { normalizeTaskStatuses, type TaskStatusDef } from "@quiet-tasks/task-parser/statuses";
import type { VaultStorage } from "@quiet-tasks/obsidian-browser/vault/storage";
import { plainText } from "@quiet-tasks/obsidian-browser/vault/textForm";
import { DEFAULT_SETTINGS } from "../src/settings";
import { MAX_SETTINGS_BACKUPS } from "../src/settings/backups";
import type { ReadOnlyReason, Refusal, Warning } from "./vaultPage";

export const CONFIG = ".obsidian";
/** Obsidian writes this file whenever a tab or panel changes, and when it closes */
export const WORKSPACE = `${CONFIG}/workspace.json`;
const PLUGINS = `${CONFIG}/plugins`;

export interface VaultState {
  /** The folder of the plugin in the vault, also if it is not installed */
  dir: string;
  installed: string | null;
  refusal: Refusal | null;
  readOnly: ReadOnlyReason | null;
  warnings: Warning[];
  /** Whether there are settings, and whether they can be read */
  settings: "some" | "none" | "unreadable";
}

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => !!value && typeof value === "object" && !Array.isArray(value);

/** What a file holds: undefined if it is not there, null if it can't be understood */
async function readJson(storage: VaultStorage, path: string): Promise<Json | null | undefined> {
  if ((await storage.stat(path))?.type !== "file") return undefined;
  try {
    const value: unknown = JSON.parse(plainText(await storage.read(path)));
    return isObject(value) ? value : null;
  } catch (e) {
    if (e instanceof SyntaxError) return null;
    throw e;
  }
}

const numbers = (version: string) => /^(\d+)\.(\d+)\.(\d+)/.exec(version)?.slice(1).map(Number);

/** What the version installed in the vault means for this one */
// @tg: implements:: [[decisions#Web app keeps settings usable for the installed version]]
export function compareVersions(installed: string, own: string): "same" | "older" | "newerMinor" | "newer" | "unknownVersion" {
  const [a, b] = [numbers(installed), numbers(own)];
  if (!a || !b) return "unknownVersion";
  const at = a.findIndex((n, i) => n !== b[i]);
  if (at < 0) return "same";
  if (a[at] < b[at]) return "older";
  return at === 0 ? "newer" : "newerMinor";
}

/**
 * Whether the settings say how to write tasks in a way that this version does not know. It would read such tasks wrongly,
 * and write them back in another form
 */
// @tg: implements:: [[decisions#Web app keeps settings usable for the installed version]]
export function hasUnknownFormat(settings: Json): boolean {
  const { taskStatuses, fieldNames, emojiFields, goalNames, dayEmoji, subtaskIndent } = settings;
  if (dayEmoji !== undefined && !DAY_EMOJIS.includes(dayEmoji as never)) return true;
  if (subtaskIndent !== undefined && !SUBTASK_INDENTS.includes(subtaskIndent as never)) return true;
  const hasOtherKeys = (value: unknown, known: string[]) => value !== undefined && (!isObject(value) || Object.keys(value).some((key) => !known.includes(key)));
  if (hasOtherKeys(fieldNames, Object.keys(DEFAULT_SETTINGS.fieldNames))) return true;
  if (hasOtherKeys(goalNames, Object.keys(DEFAULT_SETTINGS.goalNames))) return true;
  if (hasOtherKeys(emojiFields, [...EMOJI_FIELDS])) return true;
  if (taskStatuses === undefined) return false;
  if (!Array.isArray(taskStatuses)) return true;
  const known = normalizeTaskStatuses(taskStatuses);
  return (taskStatuses as Partial<TaskStatusDef>[]).some((status) => {
    const same = known.find((s) => s.id === status?.id);
    return !same || same.type !== status.type || JSON.stringify(same.boxes) !== JSON.stringify(status.boxes);
  });
}

/** Where the plugin is: in the folder with its id, or in another one that holds it */
async function findPlugin(storage: VaultStorage, id: string): Promise<{ dir: string; manifest: Json | null | undefined }> {
  const usual = `${PLUGINS}/${id}`;
  const manifest = await readJson(storage, `${usual}/manifest.json`);
  if (manifest !== undefined) return { dir: usual, manifest };
  if (await storage.stat(PLUGINS)) {
    for (const { path, type } of await storage.list(PLUGINS)) {
      if (type !== "folder") continue;
      const other = await readJson(storage, `${path}/manifest.json`);
      if (other?.id === id) return { dir: path, manifest: other };
    }
  }
  return { dir: usual, manifest };
}

// @tg: implements:: [[decisions#Web app keeps settings usable for the installed version]]
export async function checkVault(storage: VaultStorage, own: { id: string; version: string }): Promise<VaultState> {
  const { dir, manifest } = await findPlugin(storage, own.id);
  const state: VaultState = { dir, installed: typeof manifest?.version === "string" ? manifest.version : null, refusal: null, readOnly: null, warnings: [], settings: "none" };

  const workspace = await storage.stat(WORKSPACE);
  if (workspace?.type === "file" && Date.now() - workspace.mtime < 60_000) state.warnings.push("recentlyUsed");

  if (manifest !== undefined) {
    const versions = state.installed === null ? "unknownVersion" : compareVersions(state.installed, own.version);
    if (versions === "newer" || versions === "unknownVersion") state.readOnly = versions;
    else if (versions !== "same") state.warnings.push(versions);
  }

  const settings = await readJson(storage, `${dir}/data.json`);
  if (settings && Object.keys(settings).length) {
    state.settings = "some";
    if (hasUnknownFormat(settings)) state.readOnly ??= "format";
    return state;
  }
  // The plugin would restore them from a backup, or take them over from its former id. That is left to Obsidian, where
  // the installed version does it
  for (let n = 1; n <= MAX_SETTINGS_BACKUPS; n++) {
    const backup = await readJson(storage, `${dir}/data.json.backup${n}`);
    if (backup && Object.keys(backup).length) return { ...state, refusal: "backup" };
  }
  if (settings === undefined && (await readJson(storage, `${PLUGINS}/shixu/data.json`)) !== undefined) return { ...state, refusal: "formerPlugin" };
  if (settings === undefined) state.warnings.push("noSettings");
  else {
    state.settings = "unreadable";
    state.readOnly ??= "settings";
  }
  return state;
}

