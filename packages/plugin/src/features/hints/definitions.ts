// Usage hints: the hints themselves. Each one names the events that trigger it and the events that show the user
// already knows its feature; the manager (manager.ts) decides when a triggered hint is shown.

import { lang, tr } from "@quiet-tasks/i18n";
import { anyOf, countWithin, frequentSet, once, sequence, streak, times, type Detector, type HintParams } from "./detectors";
import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
import { shortcutKeys } from "@quiet-tasks/ui-obsidian/shortcuts";
import { eventOf, type HintEvent, type TaskChange } from "./events";

/** Where a hint is shown: in the Quiet Tasks view, or in the "New task" dialog */
export type HintPlacement = "view" | "newTaskDialog";

/** What a host tells a hint about the place it is shown in */
export interface HintEnv {
  /** The view's `⋯` menu holds the "Batch" button (phone header, or a header too narrow for it) */
  moreMenu?: boolean;
}

/** What a button of a hint can do; the plugin runs it (`runHintAction` in main.ts) */
export type HintAction = "enable-tab-indents" | "enable-auto-postpone" | "disable-auto-postpone";

/** A button of a hint's own */
export interface HintButton {
  action: HintAction;
  label: () => string;
  /** Icon before the label */
  icon?: string;
  /** In a confirmation: takes back what the button before did, so the card shows the hint itself again */
  back?: boolean;
  /** What the card says after a click instead of closing */
  confirmation?: HintConfirmation;
}

/** The second step of a card, in the same place: says what a button did and offers to take it back */
export interface HintConfirmation {
  /** The text in the interface language (plain text) */
  text: () => string;
  /** Buttons before "Got it" */
  actions: HintButton[];
  /** The events after which the text is no longer true: they close the card */
  endsOn: (ev: HintEvent) => boolean;
}

export interface HintDefinition {
  /** Saved in the settings: never rename one */
  id: string;
  /** The hint's text in the interface language (plain text) */
  text: (params: HintParams, env: HintEnv) => string;
  placement: HintPlacement;
  /** `data-hint-target` of the elements "Show me" highlights; none: no "Show me" */
  target?: string;
  /** Buttons of its own, before "Don't show again" */
  actions?: HintButton[];
  /** False where the hint doesn't apply now (disabled by the system, not saved) */
  available?: () => boolean;
  /** A fresh detector for the pattern that triggers the hint */
  trigger: () => Detector;
  /** A fresh detector for the actions that show the feature is known; none: the hint never retires that way */
  known?: () => Detector;
}

/** Changes batch mode offers (the batch bar or the task menu of a selection), with the values it offers them for */
const BATCH_CHANGES: Partial<Record<TaskChange, (value: string | undefined) => boolean>> = {
  complete: () => true,
  fail: () => true,
  reschedule: (v) => v === "today" || v === "tomorrow",
  move: (v) => !!v,
  delete: () => true,
  shelve: () => true,
  unshelve: () => true,
};

/** A change to one task that batch mode could have applied to several tasks at once (a click on the circle is as fast) */
function batchableChange(ev: HintEvent): boolean {
  const e = eventOf(ev, "task.changed");
  return !!e && e.data.via !== "circle" && e.data.via !== "swipe" && !!BATCH_CHANGES[e.data.change]?.(e.data.value);
}

/** The name of a change as the batch bar and the task menu show it */
function changeLabel(change: string, value: string | undefined): string {
  switch (change) {
    case "complete":
      return tr("common.complete");
    case "fail":
      return tr("view.markFailed");
    case "reschedule":
      return value === "today" ? tr("common.today") : tr("common.tomorrow");
    case "move":
      return tr("hints.moveTo", { list: value ?? "" });
    case "delete":
      return tr("common.delete");
    case "shelve":
      return tr("view.shelve");
    default:
      return tr("view.unshelve");
  }
}

// @tg: implements:: [[openspec:usage-hints#Batch actions hint]]
const batchActions: HintDefinition = {
  id: "batch-actions",
  placement: "view",
  target: "batch",
  text: (p, env) => tr(env.moreMenu ? "hints.batchActionsMenu" : "hints.batchActions", { change: changeLabel(p.change, p.value) }),
  trigger: () =>
    streak({
      match: batchableChange,
      key: (ev) => {
        const e = eventOf(ev, "task.changed")!;
        return `${e.data.change}:${e.data.value ?? ""}`;
      },
      // Undo can give the task it restores a new id (see "Task identity from content" in lat.md/decisions.md); it ends
      // the series, so a task changed, undone and changed again counts once
      distinct: (ev) => eventOf(ev, "task.changed")!.data.taskId,
      count: 3,
      maxGap: 60_000,
      // Any other change interrupts the series, and so do batch mode and undo
      breakOn: (ev) =>
        ev.name === "batch.entered" || ev.name === "batch.action" || ev.name === "undo.done" || (ev.name === "task.changed" && !batchableChange(ev)),
      params: (events) => {
        const e = eventOf(events[0], "task.changed")!;
        return { change: e.data.change, value: e.data.value ?? "" };
      },
    }),
  // No "known" detector: the hint shows also to users who used batch mode before, since they may not think of it
  // for the change at hand (a "known" saved by earlier versions is ignored)
};

const allSelected = (ev: HintEvent, via: string) => eventOf(ev, "card.allSelected")?.data.via === via;

// @tg: implements:: [[openspec:usage-hints#Card header hint]]
const cardHeader: HintDefinition = {
  id: "card-header-select",
  placement: "view",
  text: () => tr("hints.cardHeaderSelect", { key: shortcutKeys("Mod") }),
  available: () => !isCoarsePointer(),
  trigger: () =>
    times(
      3,
      anyOf(
        once((ev) => allSelected(ev, "menu")),
        // Once per time batch mode was turned on: a click on a header selects a card only outside batch mode. "Select all"
        // in a menu can turn it on itself and counts on its own, so it starts the sequence over
        sequence([(ev) => ev.name === "batch.entered", (ev) => allSelected(ev, "checkbox")], {
          within: Infinity,
          resetOn: (ev) => allSelected(ev, "menu"),
        })
      )
    ),
  known: () => once((ev) => allSelected(ev, "header")),
};

/** The "New task" dialog creating a task with "Keep open" off */
const createdOnce = (ev: HintEvent) => eventOf(ev, "newTask.created")?.data.keepOpen === false;
const closed = (ev: HintEvent) => ev.name === "newTask.closed";
const opened = (ev: HintEvent) => ev.name === "newTask.opened";

// @tg: implements:: [[openspec:usage-hints#Keep open hint]]
const keepOpen: HintDefinition = {
  id: "new-task-keep-open",
  placement: "newTaskDialog",
  target: "keep-open",
  text: () => tr("hints.keepOpen"),
  // Fires on the third opening in a row, so the hint is in the dialog the user is about to fill in
  trigger: () =>
    sequence([createdOnce, closed, opened, createdOnce, closed, opened], {
      within: 60_000,
      resetOn: (ev) => ev.name === "task.changed" || eventOf(ev, "newTask.closed")?.data.created === 0,
    }),
  known: () =>
    anyOf(
      once((ev) => eventOf(ev, "newTask.keepOpenToggled")?.data.on === true),
      // Two tasks in one opening of the dialog only happen with "Keep open" on
      sequence([(ev) => ev.name === "newTask.created", (ev) => ev.name === "newTask.created"], {
        within: Infinity,
        resetOn: (ev) => closed(ev) || opened(ev),
      })
    ),
};

// @tg: implements:: [[openspec:usage-hints#Pin to favorites hint]]
const pinFavorites: HintDefinition = {
  id: "pin-favorites",
  placement: "view",
  text: (p) => tr("hints.pinFavorites", { names: p.names }),
  trigger: () =>
    frequentSet({
      // Choices of pinned entries, and choices made in "My favorites", are left out
      match: (ev) => {
        const e = eventOf(ev, "nav.selected");
        return !!e && !e.data.pinned && e.data.via !== "favorites";
      },
      key: (ev) => {
        const e = eventOf(ev, "nav.selected")!;
        return e.data.kind === "tag" ? `#${e.data.name}` : e.data.name;
      },
      window: 12,
      maxAge: 20 * 60_000,
      minHits: 3,
      minSize: 2,
      maxSize: 3,
      share: 0.6,
      minSwitches: 4,
      small: (size, ev) => (eventOf(ev, "nav.selected")?.data.available ?? 0) >= Math.max(8, 3 * size),
      params: (keys) => ({ names: new Intl.ListFormat(lang(), { type: "conjunction" }).format(keys.map((k) => `“${k}”`)) }),
    }),
  known: () =>
    anyOf(
      once((ev) => eventOf(ev, "favorites.pinned")?.data.pinned === true),
      once((ev) => (eventOf(ev, "favorites.loaded")?.data.count ?? 0) > 0)
    ),
};

// @tg: implements:: [[openspec:usage-hints#Swipe hint]]
// @tg: implements:: [[decisions#The hint follows taps on circles]]
const swipeRows: HintDefinition = {
  id: "swipe-rows",
  placement: "view",
  text: () => tr("hints.swipe"),
  // Touch devices only; rows where swipes don't apply (the setting off, batch mode, ...) report `swipeable: false`
  available: () => isCoarsePointer(),
  trigger: () =>
    countWithin({
      match: (ev) => eventOf(ev, "row.circleCompleted")?.data.swipeable === true,
      distinct: (ev) => eventOf(ev, "row.circleCompleted")!.data.taskId,
      count: 3,
      within: 10 * 60_000,
    }),
  known: () => once((ev) => ev.name === "row.swiped"),
};

// @tg: implements:: [[openspec:usage-hints#Keys while typing hint]]
const typingKeys: HintDefinition = {
  id: "typing-keys",
  placement: "view",
  text: () => tr("hints.typingKeys"),
  actions: [{ action: "enable-tab-indents", label: () => tr("hints.enableTabIndents") }],
  available: () => !isCoarsePointer(),
  trigger: () => once((ev) => eventOf(ev, "addRow.subtaskAdded")?.data.tabIndents === false),
  known: () => once((ev) => eventOf(ev, "keys.tabIndents")?.data.on === true),
};

// @tg: implements:: [[openspec:usage-hints#Auto-postpone hint]]
// @tg: implements:: [[decisions#The auto-postpone hint confirms in its card]]
const autoPostpone: HintDefinition = {
  id: "auto-postpone",
  placement: "view",
  text: () => tr("hints.autoPostpone", { setting: tr("settings.autoPostponeOverdueTasks") }),
  actions: [
    {
      action: "enable-auto-postpone",
      label: () => tr("hints.enableAutoPostpone"),
      confirmation: {
        text: () => tr("hints.autoPostponeOn", { setting: tr("settings.autoPostponeOverdueTasks"), group: tr("settings.general") }),
        actions: [{ action: "disable-auto-postpone", label: () => tr("activity.revert"), icon: "undo-2", back: true }],
        endsOn: (ev) => eventOf(ev, "autoPostpone.changed")?.data.on === false,
      },
    },
  ],
  trigger: () =>
    countWithin({
      match: (ev) => eventOf(ev, "overdue.movedToToday")?.data.autoPostpone === false,
      distinct: (ev) => eventOf(ev, "overdue.movedToToday")!.data.taskId,
      count: 3,
      within: 10 * 60_000,
      // Undo can give the task it restores a new id, so a task moved, undone and moved again would count twice
      resetOn: (ev) => ev.name === "undo.done",
    }),
  // Not "on when the settings were loaded": the setting is on by default, so that would retire the hint for everyone
  known: () => once((ev) => eventOf(ev, "autoPostpone.changed")?.data.on === true),
};

/** Every hint, in the order they are considered when several are due at once */
export const HINTS: HintDefinition[] = [autoPostpone, batchActions, cardHeader, keepOpen, pinFavorites, swipeRows, typingKeys];
