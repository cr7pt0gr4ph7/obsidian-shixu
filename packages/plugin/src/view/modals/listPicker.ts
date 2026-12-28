// The list picker of "Move to list…", "Move selected task to list…" and the capture of list items: Obsidian's fuzzy
// picker over the task lists
import { App, FuzzySuggestModal, Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import type { TaskStore } from "#obsidian-plugin/store";
import { titleText } from "#obsidian-plugin/features/external-apps/tasks";
import { createList, listNamed } from "#obsidian-plugin/view/suggest/list";

/** Lets the user pick one of `names` by typing; `onPick` runs with the chosen list, nothing happens on Escape */
// @tg: implements:: [[openspec:commands#List picker]] {reviewed: "fp:32d5220c441c"}
export class ListPickerModal extends FuzzySuggestModal<string> {
  constructor(
    app: App,
    protected readonly names: string[],
    protected readonly onPick: (name: string) => void,
    /** Text of the search field (default "Enter list name") */
    placeholder?: string
  ) {
    super(app);
    this.setPlaceholder(placeholder ?? tr("view.chooseListPlaceholder"));
    this.emptyStateText = tr("view.noMatchingList");
  }

  getItems(): string[] {
    return this.names;
  }

  getItemText(name: string): string {
    return name;
  }

  onChooseItem(name: string): void {
    this.onPick(name);
  }
}

/**
 * The list picker for moving `tasks` to one of `lists`. A line below the lists names the task, or tells how many there
 * are, and Shift+Enter moves to a new list named like the typed text
 */
// @tg: implements:: [[openspec:commands#New list from the list picker]]
export class MoveToListModal extends ListPickerModal {
  constructor(
    app: App,
    private readonly store: TaskStore,
    lists: readonly ListInfo[],
    tasks: readonly TaskNode[],
    onPick: (name: string) => void
  ) {
    super(
      app,
      lists.map((l) => l.name),
      onPick
    );
    const line = this.modalEl.createDiv("prompt-instructions").createDiv("prompt-instruction");
    const command = (text: string) => line.createSpan({ cls: "prompt-instruction-command", text });
    if (tasks.length === 1) {
      line.append(tr("view.movingTask") + " ");
      command(titleText(tasks[0].title));
    } else line.append(tr("view.movingTasks", { count: tasks.length }));
    line.append(" · ");
    command("shift ↵");
    line.createSpan({ text: tr("view.toCreateList") });

    this.scope.register(["Shift"], "Enter", (ev) => {
      if (ev.isComposing) return;
      const name = this.inputEl.value.trim();
      this.close();
      if (name) void this.moveToNew(name);
      else new TextPromptModal(app, { title: tr("common.newList"), onSubmit: (n) => this.moveToNew(n) }).open();
      return false;
    });
  }

  /** Moves to a new list; an offered list with that name is used instead, one that is not offered is refused */
  private async moveToNew(raw: string) {
    const existing = listNamed(this.store, raw);
    if (existing && !this.names.includes(existing)) {
      new Notice(tr("common.aListNamedAlreadyExists", { name: existing }));
      return;
    }
    const name = existing ?? (await createList(this.store, raw));
    if (name) this.onPick(name);
  }
}
