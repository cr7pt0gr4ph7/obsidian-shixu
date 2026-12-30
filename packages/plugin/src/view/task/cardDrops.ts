// Drops that give tasks what a card stands for: a quadrant's priority, a column's repeat rule, a card's person, the
// shelf, a goal, a day or an hour. Each is one undo step, takes a dragged batch selection too, and names itself in the hint
// over the rows of the card
import { Notice } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { today, pad } from "@quiet-tasks/utilities/dates";
import { canonicalRepeat } from "@quiet-tasks/task-parser/text/repeat";
import { humanDate, humanRepeat } from "@quiet-tasks/task-views/dateLabels";
import { tr } from "@quiet-tasks/i18n";
import type { Goal } from "@quiet-tasks/task-store/goals";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { overdueTasks, reportChange, reportOverdueToToday, reportReschedule, rescheduleValue } from "#obsidian-plugin/view/hints/report";
import { runBatchOn, type BatchAction } from "./batchSelect";
import { clearDropMarks, confirmSubtasksToTopLevel, FROM_DAY, listeners, markDrop, MARKS, TASK } from "./dragBase";
import { setCardEffect, taskDropZone } from "./dropZone";
import { peopleOf, samePerson, type WaitingCard } from "./waiting";
import { isOpenStatus } from "#obsidian-plugin/statuses";

interface DropNotices {
  /** The notice after a single task */
  one?: () => string | null;
  /** The notice after a batch selection, for the number of tasks changed */
  many?: (n: number) => string;
  action?: BatchAction;
  /** Subtasks stay subtasks: nothing to confirm */
  keepsSubtasks?: boolean;
}

/** Run `change` on the dropped tasks: a batch selection after the question about its subtasks, with the notice for what changed */
export async function dropTasks(
  ctx: QxViewContext,
  taskId: string,
  group: string[] | null,
  change: (ids: string[]) => Promise<number>,
  { one, many, action, keepsSubtasks = false }: DropNotices = {}
): Promise<number> {
  if (!group) {
    const n = await change([taskId]);
    const text = n > 0 ? one?.() : null;
    if (text) new Notice(text);
    return n;
  }
  if (!keepsSubtasks && !(await confirmSubtasksToTopLevel(ctx, group))) return 0;
  let n = 0;
  await runBatchOn(ctx, group, async (ids) => (n = await change(ids)), many, { action });
  return n;
}

const tasksOf = (ctx: QxViewContext, ids: string[]): TaskNode[] => ids.flatMap((id) => ctx.store.find(id)?.task ?? []);

/** A matrix quadrant: the tasks get its priority */
// @tg: implements:: [[openspec:matrix-board#Changing priority by drag and drop]]
export function quadrantDrop(ctx: QxViewContext, quad: { title: string; imp: boolean; urg: boolean }): Attachment<HTMLElement> {
  const change = (t: TaskNode) => {
    t.important = quad.imp;
    t.urgent = quad.urg;
  };
  return taskDropZone(
    ctx,
    (id, group) =>
      void dropTasks(ctx, id, group, (ids) => ctx.store.applyDrop(ids, "edit", change, { toTopLevel: true }), {
        one: () => tr("view.movedToQuadrant", { title: quad.title }),
        many: (n) => tr("view.movedTasksToQuadrant", { count: n, title: quad.title }),
      }),
    { hint: () => tr("view.dropHintPriority", { title: quad.title }) }
  );
}

/**
 * A column of "Recurring": the tasks get its repeat rule. A finer rule of the column ("every month on the 15th" in
 * "Monthly") stays. "Custom" stands for no rule, so it takes nothing (`rule` null)
 */
// @tg: implements:: [[openspec:recurring-board#Dragging in Recurring]]
export function repeatDrop(ctx: QxViewContext, rule: string | null, label: string): Attachment<HTMLElement> {
  const replaced = (t: TaskNode) => (t.repeat && canonicalRepeat(t.repeat) !== rule ? t.repeat : null);
  const change = (t: TaskNode) => {
    if (canonicalRepeat(t.repeat) !== rule) t.repeat = rule;
  };
  return taskDropZone(ctx, (id, group) => void dropTasks(ctx, id, group, (ids) => ctx.store.applyDrop(ids, "edit", change, { toTopLevel: true })), {
    refuses: () => rule === null,
    hint: (ids) => {
      if (rule === null) return null;
      const old = new Set(tasksOf(ctx, ids).flatMap((t) => replaced(t) ?? []));
      if (!old.size) return tr("view.dropHintRepeat", { rule: label });
      return old.size === 1
        ? tr("view.dropHintRepeatReplaces", { rule: label, old: humanRepeat([...old][0]) })
        : tr("view.dropHintRepeatReplacesMany", { rule: label });
    },
  });
}

/**
 * A card of "Waiting for": the tasks wait for its person instead of the person whose card they were dragged from; the
 * other people a task waits for stay. The since date stays while somebody else is still waited for, and is today when
 * the only person is replaced
 */
// @tg: implements:: [[openspec:waiting-for#Dragging in Waiting for]]
export function personDrop(ctx: QxViewContext, card: WaitingCard): Attachment<HTMLElement> {
  const key = card.person.key;
  /** The person `t` stops waiting for: the one of the card the drag started in, else the only one it waits for */
  const replaced = (t: TaskNode, list: Parameters<typeof peopleOf>[2]) => {
    const people = peopleOf(ctx, t, list);
    const from = ctx.contentEl.querySelector(".qx-task.is-dragging")?.closest<HTMLElement>(".qx-waiting-card")?.dataset.person;
    if (from === key) return null;
    return people.find((p) => p.key === from) ?? (people.length === 1 && people[0].key !== key ? people[0] : null);
  };
  return taskDropZone(
    ctx,
    (id, group) => {
      // The card's own spelling of the person, as one of its tasks has it
      const row = card.rows[0];
      const entry = peopleOf(ctx, row.task, row.list).find((p) => p.key === key)?.entry ?? card.person.name;
      // Before anything changes: the drag's own mark is gone by the time a question is answered
      const old = new Map((group ?? [id]).map((x) => [x, ctx.store.find(x)] as const).map(([x, h]) => [x, h && replaced(h.task, h.list)]));
      void dropTasks(ctx, id, group, (ids) =>
        ctx.store.applyDrop(
          ids,
          "waiting",
          (t, list) => {
            const gone = old.get(t.id);
            const left = (t.waiting || []).filter((w) => !gone || !samePerson(ctx, list, w, gone.entry));
            if (!left.length) t.since = today();
            t.waiting = left.some((w) => samePerson(ctx, list, w, entry)) ? left : [...left, entry];
          },
          { toTopLevel: true }
        )
      );
    },
    {
      hint: (ids) => {
        const name = card.person.display;
        const old = new Map(
          ids.flatMap((id) => {
            const h = ctx.store.find(id);
            const p = h && replaced(h.task, h.list);
            return p ? [[p.key, p.display] as const] : [];
          })
        );
        return old.size === 1 ? tr("view.dropHintWaitInstead", { name, old: [...old.values()][0] }) : tr("view.dropHintWait", { name });
      },
    }
  );
}

/** The shelf: the tasks are shelved and keep everything else */
// @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
export function shelfDrop(ctx: QxViewContext): Attachment<HTMLElement> {
  return taskDropZone(
    ctx,
    (id, group) =>
      void dropTasks(ctx, id, group, (ids) => ctx.store.applyDrop(ids, "shelve", (t) => void (t.shelved = true), { toTopLevel: true }), {
        action: { action: "shelve" },
      }).then((n) => {
        if (n && !group) reportChange(id, "shelve", "drag");
      }),
    { hint: () => tr("view.moveToShelf") }
  );
}

/** A goal card: the tasks are linked to the goal, and stay where they are */
// @tg: implements:: [[openspec:goals#Dropping tasks on a goal card]]
export function goalDrop(ctx: QxViewContext, goal: Goal): Attachment<HTMLElement> {
  return taskDropZone(
    ctx,
    (id, group) => {
      const text = (n: number) => tr("goals.linkedTasks", { count: n, name: goal.name });
      void dropTasks(ctx, id, group, (ids) => ctx.store.batchAddGoal(ids, goal), { one: () => text(1), many: text, keepsSubtasks: true });
    },
    { hint: () => null }
  );
}

/** Whether all of the tasks are completed or failed, and whether some are */
function closedOnes(ctx: QxViewContext, ids: string[]): { all: boolean; some: boolean } {
  const tasks = tasksOf(ctx, ids);
  const n = tasks.filter((t) => !isOpenStatus(t.status)).length;
  return { all: n > 0 && n === tasks.length, some: n > 0 };
}

/** The hint of a drop on a day: the date, or for completed tasks the completion date */
export const dayHint = (ctx: QxViewContext, ids: string[], date: string): string | null => {
  if (!closedOnes(ctx, ids).all) return tr("view.dropHintDay", { date: humanDate(date) });
  return date > today() ? null : tr("view.dropHintCompletionDate", { date: humanDate(date) });
};

/**
 * Tasks dropped on a day as a whole: open ones are rescheduled, completed ones completed on that day (see
 * `TaskStore.dropOnDay`), with a notice. On a later day a completed task can't have been completed: a notice says so
 */
// @tg: implements:: [[openspec:planning-boards#Month reports and drops]]
// @tg: implements:: [[openspec:task-operations#Dropping a completed task on a day]]
export async function dropOnDay(ctx: QxViewContext, taskId: string, group: string[] | null, date: string, { byCompletion = false } = {}) {
  const ids = group ?? [taskId];
  const closed = closedOnes(ctx, ids);
  if (closed.all && date > today()) return void new Notice(tr("view.completedNotLater"));
  const due = ctx.store.find(taskId)?.task.due;
  const overdue = overdueTasks(ctx.store, [taskId]).length > 0;
  const done = tr("view.completionDateSet", { date });
  const n = await dropTasks(ctx, taskId, group, (sel) => ctx.store.dropOnDay(sel, date, byCompletion), {
    one: () => (closed.all ? done : tr("view.rescheduledTo", { date: humanDate(date) })),
    many: (count) => (closed.all ? done : tr("view.rescheduledTasksTo", { count, date: humanDate(date) })),
    action: closed.all ? undefined : { action: "reschedule", value: rescheduleValue(date) },
  });
  if (n && !group && !closed.all && due !== date) reportReschedule(ctx.store, taskId, date, "drag", overdue);
}

/**
 * An hour of a day in the timeline or in "Schedule" (`hour`), the day's "All day" strip or area (`hour` null) or its
 * heading in the timeline ("keep": the time stays): the dropped tasks are moved there (see TaskStore.dropInTimeline)
 * and a notice names the new day and time. `markEl` picks the element that shows the drop mark (default: the target
 * itself); in "Schedule", which shows one day (`schedule`), the notice names the time alone
 */
// @tg: implements:: [[openspec:planning-boards#Timeline drops]]
// @tg: implements:: [[openspec:planning-boards#Schedule interactions]]
// @tg: implements:: [[openspec:planning-boards#Shelf in the board layout]]
export function timelineDropTarget(
  ctx: QxViewContext,
  day: string,
  hour: number | null | "keep",
  { markEl, schedule = false }: { markEl?: (el: HTMLElement) => HTMLElement | null; schedule?: boolean } = {}
): Attachment<HTMLElement> {
  return listeners((el, on) => {
    const target = () => markEl?.(el) ?? el;
    const named = hour === null ? setCardEffect(el, { hint: () => tr("view.dropHintNoTime", { date: humanDate(day) }) }) : undefined;
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK)) return;
      ev.preventDefault();
      ev.stopPropagation();
      markDrop(ctx, target(), "is-drag-over");
    });
    on("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node | null)) target().classList.remove(...MARKS);
    });
    on("drop", (ev) => {
      clearDropMarks(ctx);
      const taskId = ev.dataTransfer?.getData(TASK);
      if (!taskId) return;
      ev.preventDefault();
      ev.stopPropagation();
      const fromDay = ev.dataTransfer?.getData(FROM_DAY) || (schedule ? day : null);
      void dropAtHour(ctx, taskId, ctx.draggingGroup, day, hour, fromDay, schedule);
    });
    return named;
  });
}

async function dropAtHour(ctx: QxViewContext, taskId: string, group: string[] | null, day: string, hour: number | null | "keep", fromDay: string | null, schedule: boolean) {
  const ids = group ?? [taskId];
  const date = humanDate(day);
  const due = ctx.store.find(taskId)?.task.due;
  const overdue = overdueTasks(ctx.store, ids);
  const hourStr = typeof hour === "number" ? `${pad(hour)}:00` : null;
  const one = () => {
    const time = ctx.store.find(taskId)?.task.time;
    if (time) return schedule ? tr("view.scheduledFor", { hourStr: time }) : tr("view.rescheduledToTime", { date, time });
    return tr("view.rescheduledTo", { date });
  };
  const n = await dropTasks(ctx, taskId, group, (sel) => ctx.store.dropInTimeline(sel, day, hour, fromDay), {
    one,
    many: (count) => (hourStr ? tr("view.scheduledTasksFor", { count, hourStr }) : tr("view.rescheduledTasksTo", { count, date })),
  });
  if (!n) {
    if (closedOnes(ctx, ids).all && day > today()) new Notice(tr("view.completedNotLater"));
    return;
  }
  const newDue = ctx.store.find(taskId)?.task.due;
  if (!group && newDue && newDue !== due) reportReschedule(ctx.store, taskId, newDue, "drag", overdue.length > 0);
  if (group && day === today()) reportOverdueToToday(ctx.store, overdue);
}
