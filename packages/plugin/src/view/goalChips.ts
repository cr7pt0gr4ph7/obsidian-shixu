// Goal chips and pills: how a goal link of a task line is shown (name, dimmed state, tooltip)
import { tr } from "#obsidian-plugin/i18n";
import type { Goal } from "#obsidian-plugin/features/goals/goals";
import type { TaskStore } from "#obsidian-plugin/store";
import type { ListInfo, TaskNode } from "#obsidian-plugin/tasks/model";

export interface GoalChip {
  /** The link text, unique within the line */
  key: string;
  name: string;
  goal: Goal | null;
  /** A reached, dropped or unknown goal */
  dim: boolean;
  /** The tooltip of a dimmed chip: the goal's state, or that its note is missing */
  tip?: string;
}

/** The chips of a task line's goal links, in their order */
// @tg: implements:: [[openspec:goals#Goal chips on task rows]]
export function goalChips(store: TaskStore, t: TaskNode, list: ListInfo): GoalChip[] {
  if (!t.goals?.length) return [];
  return store.goalLinks(t, list).map(({ link, name, goal }) => ({
    key: link,
    name,
    goal,
    dim: !goal || goal.state !== "active",
    tip: !goal
      ? tr("goals.noGoalNote", { name })
      : goal.state === "reached"
        ? tr("goals.chipReached", { name })
        : goal.state === "dropped"
          ? tr("goals.chipDropped", { name })
          : undefined,
  }));
}

/** Chips for goals chosen in a dialog (all known goals) */
export function chosenGoalChips(goals: Goal[]): GoalChip[] {
  return goals.map((goal) => ({ key: goal.path, name: goal.name, goal, dim: goal.state !== "active" }));
}
