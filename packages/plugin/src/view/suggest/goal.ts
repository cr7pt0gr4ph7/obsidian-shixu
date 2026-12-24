import { App, setIcon } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { Goal } from "@quiet-tasks/task-store/goals";
import type { TaskStore } from "#obsidian-plugin/store";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import { PickerSuggest } from "@quiet-tasks/ui-obsidian/suggest/picker";
import { prefixFirst } from "@quiet-tasks/ui-obsidian/suggest/match";

/** A suggestion of a goal input: an active goal, or the "New goal" entry (with the typed name, if any) */
export type GoalChoice = { goal: Goal | null; name: string };

/** At most this many goals are suggested; the "New goal" entry comes after them */
const MAX_GOALS = 20;

/**
 * Goal input of the drawer, the "New task" dialog and the list dialog. While it has focus, the active goals that are
 * not chosen yet are suggested (all of them until the user types, then those whose name contains the text, prefix
 * matches first), followed by "New goal", which creates the goal at once. Enter with the name of an active goal typed
 * picks it; other text is cleared when the input is left.
 */
// @tg: implements:: [[openspec:goals#Goal suggestions]]
export class GoalSuggest extends PickerSuggest<GoalChoice> {
  /**
   * @param chosen Goals already chosen, which are not suggested
   * @param onPick Called with the goal the user chose (an active one, or one just created)
   */
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { chosen: () => Goal[]; onPick: (goal: Goal) => void }
  ) {
    super(app, inputEl, MAX_GOALS + 1);
    inputEl.addEventListener("change", () => (inputEl.value = ""));
    inputEl.addEventListener("blur", () => (inputEl.value = ""));
    this.onKeysWhileClosed((ev) => {
      if (ev.ctrlKey || ev.metaKey) return;
      ev.preventDefault();
      this.commitText();
    });
  }

  /** Picks the active goal named like the typed text (ignoring case); a goal already chosen is ignored */
  commitText() {
    const q = this.inputEl.value.trim().toLowerCase();
    this.inputEl.value = "";
    if (!q) return;
    const goal = this.store.activeGoals().find((g) => g.name.toLowerCase() === q);
    if (goal && !this.opts.chosen().includes(goal)) this.opts.onPick(goal);
  }

  protected getSuggestions(query: string): GoalChoice[] {
    const q = query.trim().toLowerCase();
    const chosen = new Set(this.opts.chosen());
    const free = this.store.activeGoals().filter((g) => !chosen.has(g));
    const goals = prefixFirst(free, q, (g) => g.name)
      .slice(0, MAX_GOALS)
      .map((goal) => ({ goal, name: goal.name }));
    // No "New goal" for the name of a goal that exists: Enter then picks it, or leaves it alone if it is chosen already
    if (q && this.store.goalByName(q)) return goals;
    return [...goals, { goal: null, name: query.trim() }];
  }

  renderSuggestion(choice: GoalChoice, el: HTMLElement) {
    el.addClass("qx-goal-suggestion");
    if (!choice.goal) {
      el.addClass("qx-goal-suggestion-new");
      setIcon(el.createSpan({ cls: "qx-goal-suggestion-ic" }), "plus");
      el.createSpan({ text: tr("goals.newGoal") });
      if (choice.name) el.createSpan({ cls: "qx-goal-suggestion-name", text: choice.name });
      return;
    }
    setIcon(el.createSpan({ cls: "qx-goal-suggestion-ic" }), "target");
    el.createSpan({ text: choice.goal.name });
  }

  selectSuggestion(choice: GoalChoice, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    this.close();
    this.inputEl.value = "";
    if (choice.goal) {
      this.opts.onPick(choice.goal);
      return;
    }
    if (choice.name) void this.create(choice.name);
    else new TextPromptModal(this.app, { title: tr("goals.newGoal"), onSubmit: (name) => this.create(name) }).open();
  }

  // @tg: implements:: [[openspec:goals#Goal names]]
  private async create(name: string) {
    const goal = await this.store.createGoal(name);
    if (goal) this.opts.onPick(goal);
  }
}
