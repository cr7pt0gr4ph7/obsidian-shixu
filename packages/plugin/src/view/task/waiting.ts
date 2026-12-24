// Waiting for people in the view: the row mark, the people of a task, and the "Waiting for" board's cards
import { tr } from "@quiet-tasks/i18n";
import { today } from "@quiet-tasks/utilities/dates";
import { personOf, type Person } from "@quiet-tasks/task-store/blockers/dependencies";
import { isWaiting, waitingDays } from "@quiet-tasks/task-store/blockers/waiting";
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** The people a task waits for, each once */
export function peopleOf(ctx: TaskHost, task: TaskNode, list: ListInfo): (Person & { entry: string })[] {
  const seen = new Set<string>();
  const out: (Person & { entry: string })[] = [];
  for (const entry of task.waiting || []) {
    const p = personOf(ctx.store, entry, list.path);
    if (seen.has(p.key)) continue;
    seen.add(p.key);
    out.push({ ...p, entry });
  }
  return out;
}

/** "Alice, Bob · 9 d" ("today" on the first day; no age without a since date) */
// @tg: implements:: [[openspec:waiting-for#Waiting mark on rows]] {reviewed: "fp:81c1e2f4f7a2"}
export function waitingLabel(ctx: TaskHost, task: TaskNode, list: ListInfo): string {
  const names = peopleOf(ctx, task, list)
    .map((p) => p.display)
    .join(tr("common.listSeparator"));
  const days = waitingDays(task, today());
  if (days === null) return names;
  return `${names} · ${days === 0 ? tr("view.waitingToday") : tr("view.waitingDaysShort", { count: days })}`;
}

/** Whether two entries of waiting fields in `list` name the same person */
export function samePerson(ctx: TaskHost, list: ListInfo, a: string, b: string): boolean {
  return personOf(ctx.store, a, list.path).key === personOf(ctx.store, b, list.path).key;
}

/** A card of the "Waiting for" board: one person and the tasks that wait for them */
export interface WaitingCard {
  person: Person;
  rows: (TaskHit & { parent: TaskNode | null; days: number | null })[];
  /** Open tasks of the card: with "Hide completed" off, `rows` also holds completed and failed ones */
  open: number;
  /** Days the longest waiting open task has waited, or null when none has a since date */
  oldest: number | null;
}

/**
 * The cards of the "Waiting for" board: one per person an open task or subtask waits for (`accept` filters the tasks),
 * the longest waiting first, then by name; with "Hide completed" off also the completed tasks that name a person, and
 * people with only such tasks last. The rows of a card follow the sort mode; within "Priority first" and "Date first"
 * equal tasks are listed longest waiting first, those without a since date last
 */
// @tg: implements:: [[openspec:waiting-for#Waiting for board]]
// @tg: implements:: [[openspec:waiting-for#Order and completed tasks in Waiting for]]
// @tg: implements:: [[decisions#Waiting for follows the sort mode]]
export function waitingCards(
  ctx: QxViewContext,
  accept: (task: TaskNode, list: ListInfo, top: TaskNode) => boolean = () => true
): WaitingCard[] {
  const now = today();
  const hideDone = ctx.hideDone();
  const cards = new Map<string, WaitingCard>();
  for (const l of ctx.store.lists) {
    for (const top of l.tasks) {
      walkTasks([top], (t, parent) => {
        const open = isWaiting(t);
        if ((!open && (hideDone || isOpenStatus(t.status))) || !accept(t, l, top)) return;
        const days = waitingDays(t, now);
        for (const p of peopleOf(ctx, t, l)) {
          const card = cards.get(p.key) ?? { person: p, rows: [], open: 0, oldest: null };
          // A person with a note is shown with it, also when another task names them by a plain name
          if (!card.person.path && p.path) card.person = p;
          card.rows.push({ list: l, task: t, parent, days });
          if (open) {
            card.open++;
            if (days !== null && (card.oldest === null || days > card.oldest)) card.oldest = days;
          }
          cards.set(p.key, card);
        }
      });
    }
  }
  for (const c of cards.values()) {
    // "Manual" keeps the order of the files; the sort modes are stable, so the waiting time decides between equal tasks
    if (ctx.sortMode() !== "manual") c.rows.sort((a, b) => (b.days ?? -1) - (a.days ?? -1));
    c.rows = ctx.sortRows(c.rows);
  }
  return [...cards.values()].sort(
    (a, b) => Number(b.open > 0) - Number(a.open > 0) || (b.oldest ?? -1) - (a.oldest ?? -1) || a.person.name.localeCompare(b.person.name)
  );
}

/** Open waiting tasks and subtasks in every list (within the chosen context) */
// @tg: implements:: [[openspec:sidebar#Section counts]]
// @tg: implements:: [[decisions#Waiting for counts subtasks]]
export function waitingCount(ctx: QxViewContext): number {
  let n = 0;
  for (const l of ctx.store.lists) {
    for (const top of l.tasks) {
      if (!ctx.inActiveContext(top)) continue;
      walkTasks([top], (t) => {
        if (isWaiting(t)) n++;
      });
    }
  }
  return n;
}
