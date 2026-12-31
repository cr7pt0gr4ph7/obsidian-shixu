// Actions on a goal: its menu (open, new task, edit, rename, state changes, delete) and extending its period
import { Menu, Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { parseDate, today } from "@quiet-tasks/utilities/dates";
import { periodOf, type Goal } from "@quiet-tasks/task-store/goals";
import { goalWorkItems } from "@quiet-tasks/task-views/goalStats";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import { GoalDialogModal } from "./goalDialog";
import { showMenu } from "@quiet-tasks/ui-obsidian/menu";
import { hostSupports } from "#obsidian-plugin/hostFeatures";

/** Open the goal note in Obsidian */
export function openGoalNote(ctx: QxViewContext, goal: Goal) {
  ctx.openFile(goal.path);
}

/** "New task" with the goal chosen */
export function newTaskForGoal(ctx: QxViewContext, goal: Goal) {
  ctx.openContextAddModal({ goals: [goal] });
}

/** Set a goal's state (one undo step) */
export function setGoalState(ctx: QxViewContext, goal: Goal, state: Goal["state"]) {
  void ctx.store.setGoalProps(goal, { state });
}

/**
 * "Extend": a goal with a period property moves to the year, quarter or month that holds today; a goal with an end
 * date asks for a new one
 */
// @tg: implements:: [[openspec:goals#End of a goal's period]]
export function extendGoal(ctx: QxViewContext, goal: Goal) {
  if (goal.period) {
    void ctx.store.setGoalProps(goal, { period: periodOf(goal.period.kind, today()).key });
    return;
  }
  new TextPromptModal(ctx.app, {
    title: tr("goals.newEndDate"),
    inputType: "date",
    initial: today(),
    onSubmit: (value) => {
      if (!parseDate(value)) {
        new Notice(tr("goals.invalidDate"));
        return;
      }
      void ctx.store.setGoalProps(goal, { end: value });
    },
  }).open();
}

/** "Rename goal": asks for the new name */
// @tg: implements:: [[openspec:goals#Renaming a goal]]
export function promptRenameGoal(ctx: QxViewContext, goal: Goal) {
  new TextPromptModal(ctx.app, {
    title: tr("goals.renameGoal"),
    initial: goal.name,
    onSubmit: async (name) => {
      await ctx.store.renameGoal(goal, name);
    },
  }).open();
}

/** "Delete goal": asks for confirmation, naming the number of linked tasks */
// @tg: implements:: [[openspec:goals#Deleting a goal]]
export function confirmDeleteGoal(ctx: QxViewContext, goal: Goal) {
  const count = goalWorkItems(ctx.store).get(goal)?.length ?? 0;
  new ConfirmModal(ctx.app, {
    title: tr("goals.deleteGoal"),
    message: tr("goals.deleteConfirm", { name: goal.name, count }),
    confirmText: tr("common.delete"),
    danger: true,
    onConfirm: async () => {
      await ctx.store.deleteGoal(goal);
      new Notice(tr("goals.deleted", { name: goal.name }));
    },
  }).open();
}

/** The goal menu: right-click, the `⋯` button or a long press on a goal card */
// @tg: implements:: [[openspec:goals#Goal menu]]
export function openGoalMenu(ctx: QxViewContext, ev: MouseEvent | { x: number; y: number }, goal: Goal) {
  const menu = new Menu();
  if (hostSupports("openNotes")) menu.addItem((m) => m.setTitle(tr("goals.openNote")).setIcon("file-text").onClick(() => openGoalNote(ctx, goal)));
  menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(() => newTaskForGoal(ctx, goal)));
  menu.addItem((m) => m.setTitle(tr("goals.editGoal")).setIcon("edit-3").onClick(() => new GoalDialogModal(ctx.app, ctx.store, goal).open()));
  menu.addItem((m) => m.setTitle(tr("goals.renameGoal")).setIcon("pencil").onClick(() => promptRenameGoal(ctx, goal)));
  menu.addSeparator();
  if (goal.state === "active") {
    menu.addItem((m) => m.setTitle(tr("goals.markReached")).setIcon("trophy").onClick(() => setGoalState(ctx, goal, "reached")));
    menu.addItem((m) => m.setTitle(tr("goals.markDropped")).setIcon("circle-slash").onClick(() => setGoalState(ctx, goal, "dropped")));
  } else {
    menu.addItem((m) => m.setTitle(tr("goals.reactivate")).setIcon("rotate-ccw").onClick(() => setGoalState(ctx, goal, "active")));
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("goals.deleteGoal")).setIcon("trash-2").onClick(() => confirmDeleteGoal(ctx, goal)));
  showMenu(menu, ev);
}
