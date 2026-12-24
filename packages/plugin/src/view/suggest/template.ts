import { App, setIcon } from "obsidian";
import { StableInputSuggest } from "./placement";
import type { TaskStore } from "../../store";
import { matchTemplates, taskTemplates, templateQuery, type TaskTemplate } from "../../features/templates/templates";

/**
 * Task template suggestions of a title input ("New task" dialog, "Add task" field): a text that starts with `/` lists
 * the task templates whose name contains every word typed after it (`/` alone: all of them), read from the vault each
 * time. With no match nothing is shown and the text stays an ordinary title. `showAll` opens all of them whatever the
 * text, for the dialog's "Template" button.
 */
// @tg: implements:: [[openspec:templates#Template suggestions]]
// @tg: [[constraints#Vault files change outside the plugin]]
export class TemplateSuggest extends StableInputSuggest<TaskTemplate> {
  private isOpen = false;
  private lastSelectEvent: Event | null = null;
  private all = false;

  constructor(
    app: App,
    private inputEl: HTMLInputElement,
    private store: TaskStore,
    private onPick: (template: TaskTemplate) => void
  ) {
    super(app, inputEl);
  }

  /** Whether the suggestions handle this key press (they are open, or it just picked one): Enter and Escape are theirs */
  consumes(ev: KeyboardEvent): boolean {
    return this.isOpen || this.lastSelectEvent === ev;
  }

  /** Open the suggestions of all task templates, whatever the input holds */
  showAll() {
    this.all = true;
    this.inputEl.focus();
    this.inputEl.dispatchEvent(new Event("input"));
  }

  open() {
    super.open();
    this.isOpen = true;
    this.inputEl.addClass("is-suggesting");
  }

  close() {
    super.close();
    this.isOpen = false;
    this.inputEl.removeClass("is-suggesting");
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
