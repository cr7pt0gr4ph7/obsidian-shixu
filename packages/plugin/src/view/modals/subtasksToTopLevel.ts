import { App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import SubtasksToTopLevel from "./SubtasksToTopLevel.svelte";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";

/** The subtasks a confirmation lists: title and the title of the current parent */
export interface SubtaskEntry {
  title: string;
  parent: string;
}

/**
 * Dialog shown before a dragged batch selection turns subtasks into top-level tasks. `ask()` resolves with whether to
 * go ahead and whether "Do not ask in the future" was checked; closing the dialog any other way cancels
 */
// @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
export class SubtasksToTopLevelModal extends SvelteModal {
  private answer: { ok: boolean; dontAsk: boolean } = { ok: false, dontAsk: false };
  private resolve: (a: { ok: boolean; dontAsk: boolean }) => void = () => {};

  constructor(app: App, private subtasks: SubtaskEntry[]) {
    super(app);
  }

  ask(): Promise<{ ok: boolean; dontAsk: boolean }> {
    return new Promise((resolve) => {
      this.resolve = resolve;
      this.open();
    });
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-subtasks-modal");
    this.titleEl.setText(tr("modal.subtasksToTopLevelTitle"));
    this.mountContent(SubtasksToTopLevel, {
      subtasks: this.subtasks,
      onAnswer: (ok: boolean, dontAsk: boolean) => {
        this.answer = { ok, dontAsk };
        this.close();
      },
    });
  }

  onClose() {
    super.onClose();
    this.resolve(this.answer);
  }
}
