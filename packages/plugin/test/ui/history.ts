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

/** The buttons "Changes" and "Recently deleted" in the header of "Activity" */
export const historyViews = (h: Harness) => h.$$(".qx-header .qx-history-views button");

/** The view of "Activity" that is switched on, "Changes" or "Recently deleted"; empty in other sections */
export const shownHistoryView = (h: Harness) =>
  historyViews(h)
    .filter((b) => b.getAttribute("aria-pressed") === "true")
    .map((b) => b.textContent!.trim())
    .join();

/** Open a section from the sidebar ("Recently deleted": from the header of "Activity") and wait until its history file is read */
export async function openSection(h: Harness, label: string) {
  const history = label === "Activity" || label === "Recently deleted";
  await h.click(history ? activityButton(h) : h.railItem(label));
  if (label === "Recently deleted") await h.click(historyViews(h)[1]);
  await flush(h);
}
