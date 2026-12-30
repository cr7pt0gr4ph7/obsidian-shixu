// Usage hints: the events features report. Feature code describes what happened; it never names a hint.

/** A change to a single task, or the action of a batch */
export type TaskChange = "complete" | "fail" | "reopen" | "reschedule" | "move" | "delete" | "shelve" | "unshelve" | "edit" | "duplicate" | "status";

/** How a single task was changed */
export type ChangeVia = "menu" | "drawer" | "drag" | "key" | "circle" | "swipe";

/** Where a list or tag was chosen */
export type NavVia = "sidebar" | "favorites" | "search" | "filterbar";

/**
 * Every event the plugin reports, by name, with its data. `value` of a `reschedule` is `today`, `tomorrow`, `week`
 * or `date`; of a `move`, the target list's name.
 */
export interface HintEventMap {
  /** One task was changed, one at a time (not through batch mode) */
  "task.changed": { taskId: string; change: TaskChange; value?: string; via: ChangeVia };
  /**
   * The user moved a task to today that automatic postponing would have moved, alone or in a batch; `autoPostpone`: the
   * setting "Move overdue tasks to today" is on
   */
  "overdue.movedToToday": { taskId: string; autoPostpone: boolean };
  /** The setting "Move overdue tasks to today" was changed */
  "autoPostpone.changed": { on: boolean };
  /** An open task was completed by tapping its circle on a task row; `swipeable`: swipes apply to that row now */
  "row.circleCompleted": { taskId: string; swipeable: boolean };
  /** A task row was swiped: completing or reopening the task, or opening its tray */
  "row.swiped": { taskId: string; action: "complete" | "reopen" | "tray" };
  /** The last change was undone (lists are read again; a task whose date or status changed back gets a new id) */
  "undo.done": Record<string, never>;
  /** Batch mode was turned on */
  "batch.entered": Record<string, never>;
  /**
   * All tasks of a card were selected at once: with the checkbox in its header, "Select all" in its menu, or a click with
   * Shift or Ctrl on its header (`header`), which turns batch mode on too
   */
  "card.allSelected": { via: "checkbox" | "menu" | "header" };
  /** A batch action ran on `count` selected tasks */
  "batch.action": { action: TaskChange; value?: string; count: number };
  /** The "New task" dialog opened */
  "newTask.opened": Record<string, never>;
  /** A task was created in the "New task" dialog */
  "newTask.created": { keepOpen: boolean; asDone: boolean };
  /** The "New task" dialog closed after `created` tasks were created in it */
  "newTask.closed": { created: number };
  /** "Keep open" was turned on or off in the "New task" dialog */
  "newTask.keepOpenToggled": { on: boolean };
  /** A subtask was added in an "Add subtask" field on the board; `tabIndents`: Tab changes its level there */
  "addRow.subtaskAdded": { tabIndents: boolean };
  /** The settings were loaded, or the setting "Tab and Shift+Tab indent tasks" was changed */
  "keys.tabIndents": { on: boolean };
  /** A list or tag was chosen; `available` is the number of lists and tags the sidebar offers */
  "nav.selected": { kind: "list" | "tag"; name: string; pinned: boolean; via: NavVia; available: number };
  /** A list or tag was pinned to or unpinned from "My favorites" */
  "favorites.pinned": { kind: "list" | "tag"; name: string; pinned: boolean };
  /** The settings were loaded with `count` pinned lists and tags */
  "favorites.loaded": { count: number };
}

export type HintEventName = keyof HintEventMap;

/** An event as detectors see it: its name, data and the time it was reported (ms since the epoch) */
export type HintEvent = { [K in HintEventName]: { name: K; data: HintEventMap[K]; time: number } }[HintEventName];

/** The event `ev` narrowed to the name `name`, or null */
export function eventOf<K extends HintEventName>(ev: HintEvent, name: K): { name: K; data: HintEventMap[K]; time: number } | null {
  return ev.name === name ? (ev as { name: K; data: HintEventMap[K]; time: number }) : null;
}

/**
 * The entry point for feature code: `events.trigger(name, data)`. It stamps the event with the time and hands it to
 * the listener synchronously; an error in the listener is logged and never reaches the caller.
 */
// @tg: implements:: [[decisions#Features report events, hints interpret them]]
export class HintEvents {
  constructor(
    private listener: (ev: HintEvent) => void,
    private now: () => number = () => Date.now()
  ) {}

  trigger<K extends HintEventName>(name: K, data: HintEventMap[K]): void {
    try {
      this.listener({ name, data, time: this.now() } as HintEvent);
    } catch (e) {
      console.error(`[Quiet Tasks] Usage hints failed on the event "${name}":`, e);
    }
  }
}
