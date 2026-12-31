import { App, setIcon } from "obsidian";
import { PickerSuggest } from "@quiet-tasks/ui-obsidian/suggest/picker";
import type { TaskStore } from "#obsidian-plugin/store";
import { matchTemplates, taskTemplates, templateQuery, type TaskTemplate } from "@quiet-tasks/task-templates/templates";

/**
 * Task template suggestions of a title input ("New task" dialog, "Add task" field): a text that starts with `/` lists
 * the task templates whose name contains every word typed after it (`/` alone: all of them), read from the vault each
 * time. With no match nothing is shown and the text stays an ordinary title. `showAll` opens all of them whatever the
 * text, for the dialog's "Template" button.
 */
// @tg: implements:: [[openspec:templates#Template suggestions]]
// @tg: [[constraints#Vault files change outside the plugin]]
export class TemplateSuggest extends PickerSuggest<TaskTemplate> {
  private all = false;

  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private onPick: (template: TaskTemplate) => void
  ) {
    super(app, inputEl, 100);
  }

  /** Open the suggestions of all task templates, whatever the input holds */
  showAll() {
    this.all = true;
    // Taking the focus asks for the suggestions, too; asking twice would drop the first answer, the one with every template
    if (this.inputEl.ownerDocument.activeElement === this.inputEl) this.inputEl.dispatchEvent(new Event("input"));
    else this.inputEl.focus();
  }

  protected async getSuggestions(query: string): Promise<TaskTemplate[]> {
    const all = this.all;
    this.all = false;
    const words = all ? [] : templateQuery(query);
    if (!words) return [];
    return matchTemplates(await taskTemplates(this.store), words);
  }

  renderSuggestion(template: TaskTemplate, el: HTMLElement) {
    el.addClass("qx-template-suggestion");
    setIcon(el.createSpan({ cls: "qx-template-suggestion-ic" }), "layout-template");
    el.createSpan({ cls: "qx-template-suggestion-name", text: template.name });
  }

  selectSuggestion(template: TaskTemplate, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    this.close();
    this.onPick(template);
  }
}
