import { Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";

/**
 * Shows "Saving changes to tasks…" as an Obsidian notice while writes to the list and memo files take long, and hides it
 * when they are done. `busy` comes from the task store's `"writing"` event (see `writeActivity.ts`).
 * Returns the function to call on each change; calling it with `false` also cleans up when the plugin unloads.
 */
// @tg: implements:: [[openspec:main-view#Progress indicator for slow saves]]
export function savingNotice(): (busy: boolean) => void {
  let notice: Notice | null = null;
  return (busy) => {
    if (busy && !notice) {
      const frag = document.createDocumentFragment();
      const row = frag.appendChild(document.createElement("div"));
      row.className = "qx-saving-notice";
      const spinner = row.appendChild(document.createElement("span"));
      spinner.className = "qx-saving-spinner";
      spinner.setAttribute("aria-hidden", "true");
      row.appendChild(document.createElement("span")).textContent = tr("view.savingChanges");
      // Duration 0: the notice stays until the writes are done, not for a fixed time
      notice = new Notice(frag, 0);
      notice.noticeEl.setAttribute("role", "status");
    } else if (!busy && notice) {
      notice.hide();
      notice = null;
    }
  };
}
