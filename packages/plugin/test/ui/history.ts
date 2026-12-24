// Helpers for the UI tests of "Recently deleted" and "Activity" (the deleted tasks file and the activity log)
import { Harness, settle } from "./harness";

/** The deleted tasks file in a vault with the default configuration folder */
export const DEFAULT_DELETED = ".obsidian/plugins/quiet-tasks/deleted-tasks.md";
/** The activity log in a vault with the default configuration folder */
export const DEFAULT_LOG = ".obsidian/plugins/quiet-tasks/activity-log.md";

/** Let the writes to the list files and the history files, and the view's reading of the history files, finish */
export async function flush(h: Harness) {
  await h.store.whenSaved();
  await h.store.whenHistorySaved();
  await settle();
  await h.ctx.loadHistory();
  await settle();
}

/** A deleted tasks file with the given entries ([time, list, lines, parent?]) */
export function deletedFile(entries: [string, string, string[], string?][], heading = "# Deleted tasks"): string {
  const parts = [heading];
  for (const [time, list, lines, parent] of entries) {
    parts.push([`## ${time}`, `list:: ${list}`, ...(parent ? [`parent:: ${parent}`] : []), "", "```markdown", ...lines, "```"].join("\n"));
  }
  return parts.join("\n\n") + "\n";
}

/** Content of a history file, in the plugin's folder or in the vault */
export function historyFile(h: Harness, path: string): string | undefined {
  return h.vault.hiddenText(path) ?? h.vault.text(path);
}

/** The icon button "Activity" at the bottom of the sidebar */
export const activityButton = (h: Harness) => h.$(".qx-rail-foot .qx-rail-activity")!;

/** Open a section from the sidebar and wait until its history file is read */
export async function openSection(h: Harness, label: string) {
  await h.click(label === "Activity" ? activityButton(h) : h.railItem(label));
  await flush(h);
}
