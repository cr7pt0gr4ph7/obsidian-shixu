import { App } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import type { Goal } from "#obsidian-plugin/features/goals/goals";
import type { TaskStore } from "#obsidian-plugin/store";
import { SvelteModal } from "#obsidian-plugin/view/modals/svelteModal";
import GoalDialog from "./GoalDialog.svelte";

/** "New goal" (without `goal`) or "Edit goal": the name, the period, a target and its unit */
// @tg: implements:: [[openspec:goals#New goal dialog]]
export class GoalDialogModal extends SvelteModal {
  constructor(
    app: App,
    private store: TaskStore,
    private goal: Goal | null = null,
    private onCreated?: (goal: Goal) => void
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-goal-modal");
    this.titleEl.setText(this.goal ? tr("goals.editGoal") : tr("goals.newGoal"));
    this.mountContent(GoalDialog, { store: this.store, goal: this.goal, onCreated: this.onCreated, close: () => this.close() });
  }
}
