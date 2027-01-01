// What the view does with templates: "Save as template…" in the task and list menus, the new list prompt with its
// template selector, and the pickers of the commands "New task from template…" and "Open template…"
import { App, FuzzySuggestModal, Notice, setIcon, type FuzzyMatch } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import { listTitle } from "@quiet-tasks/task-store/lists/folders";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { listStarter, listTemplates, listTemplateText, taskTemplates, taskTemplateText, templateFile, type TaskTemplate } from "@quiet-tasks/task-templates/templates";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import { NewListModal } from "./modals/newList";

/** Collects the placeholders without a value while a template is used, to `show` them in one notice afterwards */
// @tg: implements:: [[openspec:templates#Placeholders without a value]]
export function placeholderProblems() {
  const found = new Map<string, string>();
  return {
    onProblem: (placeholder: string, message: string) => void found.set(placeholder, message),
    show: () => {
      if (found.size) new Notice([tr("templates.placeholdersLeft"), ...[...found].map(([placeholder, message]) => `${placeholder}: ${message}`)].join("\n"), 10_000);
    },
  };
}

/** Ask for a name and save the task with its subtasks as a task template; the task is not changed */
// @tg: implements:: [[openspec:templates#Saving a task as a template]]
// @tg: implements:: [[openspec:task-rows#Task menu]]
export function promptSaveTaskTemplate(app: App, store: TaskStore, task: TaskNode) {
  new TextPromptModal(app, {
    title: tr("templates.saveAsTemplate"),
    placeholder: tr("templates.templateName"),
    initial: task.title,
    onSubmit: async (name) => {
      const saved = await store.createTemplate("task", name, (clean) => taskTemplateText(task, clean));
      if (saved) new Notice(saved === "exists" ? tr("templates.exists", { name: name.trim() }) : tr("templates.saved", { name: saved }));
    },
  }).open();
}

/** Ask for a name and save the whole list as a list template; the list is not changed */
// @tg: implements:: [[openspec:templates#Saving a list as a template]]
// @tg: implements:: [[openspec:task-lists#List menu]]
export function promptSaveListTemplate(app: App, store: TaskStore, list: ListInfo) {
  new TextPromptModal(app, {
    title: tr("templates.saveAsTemplate"),
    placeholder: tr("templates.templateName"),
    initial: listTitle(list.name),
    onSubmit: async (name) => {
      const saved = await store.createTemplate("list", name, (clean) => listTemplateText(store, list, clean));
      if (saved) new Notice(saved === "exists" ? tr("templates.exists", { name: name.trim() }) : tr("templates.saved", { name: saved }));
    },
  }).open();
}

/**
 * The name prompt of a new list, with the list templates to choose from; `onCreated` gets the new list's name. `folder`: the
 * folder of lists it goes into, and its typed name is relative to
 */
// @tg: implements:: [[openspec:task-lists#Creating lists]]
// @tg: implements:: [[openspec:templates#New list from a template]]
export async function promptNewListWithTemplates(app: App, store: TaskStore, onCreated?: (name: string) => void, folder?: string) {
  const templates = await listTemplates(store);
  new NewListModal(app, {
    templates,
    folder,
    onSubmit: async (typed, from) => {
      const name = folder ? `${folder}/${typed}` : typed;
      if (store.list(name)) {
        new Notice(tr("common.aListNamedAlreadyExists", { name }));
        return;
      }
      const problems = placeholderProblems();
      const { weekStartsOn } = store.getSettings();
      const starter = from ? listStarter(store, from.template, { day: from.start, created: store.createdDate(), weekStartsOn, onProblem: problems.onProblem }) : undefined;
      const created = await store.addList(name, starter);
      if (!created) {
        new Notice(tr("common.aListNamedAlreadyExists", { name }));
        return;
      }
      new Notice(tr("view.createdList", { name: created }));
      problems.show();
      onCreated?.(created);
    },
  }).open();
}

/** A template in the pickers of the commands */
interface PickedTemplate {
  name: string;
  path: string;
  kind: "task" | "list";
  task?: TaskNode;
}

/** Obsidian's picker over templates, each marked with its kind */
class TemplatePickerModal extends FuzzySuggestModal<PickedTemplate> {
  constructor(
    app: App,
    private readonly items: PickedTemplate[],
    private readonly onPick: (t: PickedTemplate) => void,
    placeholder: string,
    private readonly showKind: boolean
  ) {
    super(app);
    this.setPlaceholder(placeholder);
    this.emptyStateText = tr("templates.noMatching");
  }

  getItems(): PickedTemplate[] {
    return this.items;
  }

  getItemText(t: PickedTemplate): string {
    return t.name;
  }

  renderSuggestion(match: FuzzyMatch<PickedTemplate>, el: HTMLElement) {
    el.addClass("qx-template-suggestion");
    const ic = el.createSpan({ cls: "qx-template-suggestion-ic" });
    if (match.item.kind === "list") setIcon(ic, "list-todo");
    else setIcon(ic, "layout-template");
    el.createSpan({ cls: "qx-template-suggestion-name", text: match.item.name });
    if (this.showKind) el.createSpan({ cls: "qx-template-suggestion-kind", text: tr(match.item.kind === "task" ? "templates.taskKind" : "templates.listKind") });
  }

  onChooseItem(t: PickedTemplate): void {
    this.onPick(t);
  }
}

/** "New task from template…": pick a task template, then `open` the "New task" dialog with it */
// @tg: implements:: [[openspec:commands#New task from template command]]
export async function pickTaskTemplate(app: App, store: TaskStore, open: (template: TaskTemplate) => void) {
  const templates = await taskTemplates(store);
  if (!templates.length) {
    new Notice(tr("templates.noTaskTemplates"));
    return;
  }
  const items = templates.map((t) => ({ name: t.name, path: t.path, kind: "task" as const, task: t.task }));
  new TemplatePickerModal(app, items, (t) => open({ name: t.name, path: t.path, task: t.task! }), tr("templates.chooseTaskTemplate"), false).open();
}

/** "Open template…": pick any template and open its file in the editor */
// @tg: implements:: [[openspec:templates#Opening a template]]
export async function pickTemplateToOpen(app: App, store: TaskStore) {
  const tasks = await taskTemplates(store);
  const lists = await listTemplates(store);
  const items: PickedTemplate[] = [
    ...tasks.map((t) => ({ name: t.name, path: t.path, kind: "task" as const })),
    ...lists.map((t) => ({ name: t.name, path: t.path, kind: "list" as const })),
  ];
  if (!items.length) {
    new Notice(tr("templates.noTemplates"));
    return;
  }
  new TemplatePickerModal(
    app,
    items,
    (t) => {
      const f = templateFile(store, t.path);
      if (f) void app.workspace.getLeaf(false).openFile(f);
    },
    tr("templates.chooseTemplate"),
    true
  ).open();
}
