// TEMPORARY: carries the plugin's data over from its former id `shixu` (the plugin was named "Shixu").
// To remove it, delete this file, its one call in `QxPlugin.onload`, `test/ui/shixu-migration.test.ts`,
// `openspec/specs/shixu-migration/`, the decision "Shixu migration in one removable module" in `lat.md/decisions.md`
// with the links to it, and "Upgrading from Shixu" in the README. Nothing else knows the old names.
import { normalizePath, type Plugin } from "obsidian";
import { allEmojis, type EmojiField } from "@quiet-tasks/task-parser/fieldNames";
import { FOCUS_STORAGE_KEY } from "#obsidian-plugin/focus/timer";
import { pluginFolder } from "@quiet-tasks/task-store/history/file";

const OLD_PLUGIN_ID = "shixu";
const OLD_FOCUS_STORAGE_KEY = "shixu-focus";
/** Files in the plugin's folder besides the settings. The calendar cache is left out: feeds are fetched again */
const HISTORY_FILES = ["deleted-tasks.md", "activity-log.md"];

/** The fields that the former setting "Emoji shorthands" switched all at once; dates were always written as emojis */
const SHORTHAND_FIELDS: EmojiField[] = ["important", "urgent", "shelved", "goal", "blockedBy", "source", "link"];

/** The old settings with "Emoji shorthands" turned into the choice of each field it applied to */
// @tg: implements:: [[openspec:shixu-migration#Emoji shorthands of the former plugin]]
function withEmojiChoices({ emojiShorthands, ...settings }: Record<string, unknown>): Record<string, unknown> {
  if (emojiShorthands !== false || settings.emojiFields) return settings;
  return { ...settings, emojiFields: { ...allEmojis(true), ...Object.fromEntries(SHORTHAND_FIELDS.map((k) => [k, false])) } };
}

/**
 * On the first start under the new id (there are no settings yet), copy the settings, the deleted tasks file, the activity
 * log and this device's focus timer of the plugin with the old id. The old plugin's data is only read. Settings are saved
 * last, so an interrupted copy runs again. Never throws: what cannot be copied is logged and left behind.
 */
// @tg: implements:: [[openspec:shixu-migration#Data of the former plugin]]
// @tg: implements:: [[decisions#Shixu migration in one removable module]]
export async function migrateFromShixu(plugin: Plugin): Promise<void> {
  const { app, manifest } = plugin;
  try {
    if ((await plugin.loadData()) != null) return;
  } catch {
    return; // Settings exist but cannot be read
  }

  const adapter = app.vault.adapter;
  const oldDir = pluginFolder(app, { id: OLD_PLUGIN_ID });
  const newDir = pluginFolder(app, manifest);
  const oldSettings = normalizePath(`${oldDir}/data.json`);
  let settings: Record<string, unknown>;
  try {
    if (!(await adapter.exists(oldSettings))) return;
    const read: unknown = JSON.parse(await adapter.read(oldSettings));
    if (!read || typeof read !== "object") return;
    settings = withEmojiChoices(read as Record<string, unknown>);
  } catch (e) {
    console.error(`[Quiet Tasks] Could not read ${oldSettings}, its settings are not carried over:`, e);
    return;
  }

  for (const name of HISTORY_FILES) {
    try {
      const from = `${oldDir}/${name}`;
      const to = `${newDir}/${name}`;
      if (!(await adapter.exists(from)) || (await adapter.exists(to))) continue;
      if (!(await adapter.exists(newDir))) await adapter.mkdir(newDir);
      await adapter.write(to, await adapter.read(from));
    } catch (e) {
      console.error(`[Quiet Tasks] Could not copy ${name} from ${oldDir}:`, e);
    }
  }

  try {
    const storage = app as unknown as { loadLocalStorage?(k: string): unknown; saveLocalStorage?(k: string, v: unknown): void };
    const timer = storage.loadLocalStorage?.(OLD_FOCUS_STORAGE_KEY);
    if (timer && !storage.loadLocalStorage?.(FOCUS_STORAGE_KEY)) storage.saveLocalStorage?.(FOCUS_STORAGE_KEY, timer);
  } catch (e) {
    console.error("[Quiet Tasks] Could not carry over the focus timer:", e);
  }

  try {
    await plugin.saveData(settings);
  } catch (e) {
    console.error("[Quiet Tasks] Could not save the settings carried over:", e);
  }
}
