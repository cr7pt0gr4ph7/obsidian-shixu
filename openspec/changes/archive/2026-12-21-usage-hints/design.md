## Context

Quiet Tasks has no notion of hints or of a stream of user actions. Changes to tasks go through
`TaskStore` (`postpone`, `moveTask`, `toggle`, `remove`, `setShelved`, the `batch*` methods), but
the store doesn't know *how* a change was made (a menu, the drawer, a drag, a swipe, the task's
circle), and that matters: completing three tasks with their circles is already fast, completing
them one by one through the menu is not. The "New task" dialog (`AddTask.svelte`) keeps its "Keep
open" state locally and is off whenever it opens. Lists are chosen by setting
`ctx.activeListName`, tags through `ctx.activeTag`, from the sidebar, "My favorites", the sidebar
search and the filter bar of "All". Pins are saved as `pinnedLists` and `pinnedTags`.

## Goals / Non-Goals

**Goals:**

- Show a hint about a faster way exactly when the user does something the slow way, and never to a
  user who already uses the faster way.
- Keep the hint logic in one module. Feature code only reports what happened with
  `plugin.hints.events.trigger(name, data)` and knows nothing about hints.
- Make a new hint a matter of one definition: an id, its text, the events that trigger it and the
  events that show it is not needed.
- Detectors are pure and testable with a fake clock.

**Non-Goals:**

- A tour or onboarding for new users, hints shown without a trigger, or a list of all hints in the
  settings.
- Remote telemetry. Nothing leaves the device; the event stream isn't saved.
- Hints for features of other plugins or of Obsidian.

## Constraints

- **Settings are the only state outside the vault** ([[decisions#Plain Markdown as the only data store]]):
  hint statuses are saved in `data.json`; no extra file. Binds the hint state model.
- **Settings tab from setting definitions** ([[decisions#Settings tab from setting definitions]]):
  the toggle and the reset button are one setting definition with a toggle and an extra button, so
  Obsidian 1.13 renders and searches it and older versions get it from the compatibility rendering.
- **Obsidian's `Notice`** disappears after a timeout, can't be placed in a view or dialog and has no
  buttons of its own. Binds the hint card: it is a component of the view and of the dialog.
- **Obsidian's keymap** handles keys on `window` before the plugin
  (see `docs/agents/testing-in-obsidian.md`): the card must not take keys such as Escape from an
  open dialog. It has no keyboard shortcut of its own; its buttons are focusable.

## Decisions

### Features report events, hints interpret them

Feature code calls `plugin.hints.events.trigger(name, data)` with a plain description of what
happened (`"task.changed"`, `{ change: "reschedule", value: "tomorrow", via: "menu", taskId }`).
It never asks whether a hint should show and never names a hint. All pattern logic lives in
`src/hints/`.

- motivated_by: the hint rules will be tuned often; feature code should not change when they do,
  and one event can feed several hints (a list choice feeds the favorites hint now and may feed
  others later).
- Rejected: calling `plugin.hints.show("batch-actions")` from the feature code after counting
  there. It spreads counters and thresholds over many components and can't see patterns that cross
  components (a drag in one card, a menu action in another).
- Rejected: deriving everything from `TaskStore`'s change events. They lack *how* a change was made
  and say nothing about navigation or dialogs.

<consequence kind="good">New hints usually need no new events.</consequence>
<consequence kind="risk">An event missing at one call site makes a hint blind to that path; the UI
tests drive each path the hints count.</consequence>

### A typed event map behind a string API

```ts
interface HintEventMap {
  "task.changed": { taskId: string; taskKey: string; change: TaskChange; value?: string; via: ChangeVia };
  "batch.entered": {};
  "batch.action": { action: TaskChange; value?: string; count: number };
  "newTask.opened": {};
  "newTask.created": { keepOpen: boolean; asDone: boolean };
  "newTask.closed": { created: number };
  "newTask.keepOpenToggled": { on: boolean };
  "nav.selected": { kind: "list" | "tag"; name: string; pinned: boolean;
                    via: "sidebar" | "favorites" | "search" | "filterbar"; available: number };
  "favorites.pinned": { kind: "list" | "tag"; name: string; pinned: boolean };
  "favorites.loaded": { count: number };
}
type TaskChange = "complete" | "fail" | "reopen" | "reschedule" | "move" | "delete" | "shelve" | "unshelve";
type ChangeVia = "menu" | "drawer" | "drag" | "key" | "circle";

class HintEvents {
  trigger<K extends keyof HintEventMap>(name: K, data: HintEventMap[K]): void;
}
```

`trigger` stamps each event with the time and hands it to the manager synchronously; it never
throws into the caller (a failing detector is logged and skipped). `available` in `nav.selected`
is the number of lists and tags the sidebar offers, so the favorites hint can tell a small set
from "a much larger list" without reading the store. `value` of `move` is the target list name;
of `reschedule`, `today`, `tomorrow`, `week` or `date`. `taskKey` is the task's list and title: task ids change
when a list is read again (e.g. after an undo), so "different tasks" is decided by the key. Changes are reported
right before they happen, while the task still has its old state (a move within the task's own list is no move).
Code without a reference to the plugin (the view, the store) reports through `hintEvents.trigger(...)` from
`src/hints/index.ts`, which forwards to the loaded plugin's manager and does nothing without one.

- Rejected: an untyped `trigger(name: string, data: object)`. The map catches typos and wrong data
  at compile time and documents the catalog in one place.
- Rejected: Obsidian's `Events` (`workspace.trigger`). It is global to the app, untyped, and other
  plugins could emit or listen.

### A hint is a definition with two detectors

```ts
interface HintDefinition {
  id: string;                       // saved in data.json; never renamed
  text: (params: HintParams, env: HintEnv) => string;  // plain text from the locale, with params such as list names
  placement: "view" | "newTaskDialog";
  target?: string;                  // data-hint-target of the element "Show me" pulses
  available?: (env: HintEnv) => boolean;  // false: disabled by the system for now
  trigger: () => Detector;          // fresh state per session
  known: () => Detector;
}
interface Detector {
  feed(ev: HintEvent): Match | null; // Match = { params?: HintParams }
}
```

Detectors are small state machines built from a few reusable kinds in `src/hints/detectors.ts`:

- `once(name, where?)`: the first matching event.
- `streak({ match, key, distinct, count, maxGap, breakOn })`: `count` matching events in a row whose
  `key` is equal and whose `distinct` value (e.g. the task id) differs, each within `maxGap` of the
  previous one. An event that `breakOn` accepts, or a matching one with another key, restarts the
  streak; every other event is ignored, so unrelated actions in between don't break it.
- `sequence([...steps], { within })`: steps in order, each a predicate, with a time limit.
- `frequentSet({ match, key, window, maxAge, minHits, minSize, maxSize, share, minSwitches, small })`:
  over the last `window` matching events no older than `maxAge`, finds the smallest set of the most
  frequent keys (from `minSize` to `maxSize` of them) that each occur at least `minHits` times and
  together make up at least `share` of the window, with at least `minSwitches` changes between
  different members of the set; `small(size, event)` checks the set against what could be chosen. This is the fuzzy part: selections
  outside the set may come in between, up to `1 - share` of the window.

- motivated_by: the three first hints need exactly a streak, a sequence and a frequent set; any
  later hint should be expressible with these or one new kind.
- Rejected: a general pattern language (regular expressions over events). More power than the
  hints need, and harder to read and test than three named detectors.

### Hint statuses: two saved facts and one session fact

Saved per hint id in `settings.hints.state`:

```ts
interface SavedHintState {
  disabled?: "user" | "known" | "exhausted"; // "Don't show again" / feature used / shown too often
  shownCount?: number;                       // times shown, over all sessions
  lastShown?: string;                        // ISO date and time
}
```

The status the requirement names is derived:

| Status | Derived from |
| --- | --- |
| Enabled | not disabled, `available` true, global toggle on |
| Disabled by the system | `available(env)` false (not saved), or `disabled` is `known` or `exhausted` |
| Disabled by the user | `disabled` is `user` |
| Never shown | `shownCount` absent or 0 |
| Shown in a past session | `shownCount` > 0 and not shown in this session |
| Shown in the current session | the manager's in-memory set of hints shown since the plugin loaded |

A session is one load of the plugin. Ids of hints that no longer exist are kept in the saved state
(harmless, and a hint may return) but removed by "Reset hints". Unknown `disabled` values are read
as absent.

- motivated_by: [[decisions#Plain Markdown as the only data store]].
- Rejected: saving the event history so patterns can span sessions. It would put a log of the
  user's actions into `data.json`, which syncs, for little gain: the patterns are about minutes.
- Rejected: one boolean "dismissed". It can't tell "the user said no" from "the user already knows",
  and only the first should be shown as the user's choice if we ever list hints.

### The manager decides when a match becomes a card

`HintManager` (`src/hints/manager.ts`) holds the definitions, one pair of detector instances per
hint and the per-session state. For every event it feeds the `known` detector of every hint that
isn't disabled, then the `trigger` detector of every hint that is enabled. A `known` match sets
`disabled: "known"` and saves; if that hint's card is showing, it closes. A `trigger` match makes the
hint *due* with its params, and the manager shows it if the pacing allows (below) and a host for its
placement is open; otherwise it stays due until a host opens or the session ends (a due hint is not
saved).

Hosts register themselves: the view registers a `view` host while it is open, `AddTask.svelte` a
`newTaskDialog` host while it is open. A host shows one card at a time and says whether it can
show one now (the view's host: not while a dialog covers the view).

Pacing:

- one card at a time, over all hosts;
- each hint at most once per session;
- at least 3 minutes after a card closed before the next one shows;
- the global toggle off: no card shows, but `known` detectors keep running (open question);
- after the third showing ended with "Got it", the hint is `exhausted` (open question).

Card buttons: "Got it" closes the card. "Don't show again" closes it and sets `disabled: "user"`.
"Show me" (only with `target`) adds a pulse class to the elements with
`data-hint-target="<target>"` for two seconds and keeps the card. The card has a close button
that acts like "Got it". A card stays until closed, until the hint becomes known, or until its host
closes; a hint whose card was shown counts as shown even when its host closes it.

- Rejected: showing a card for a due hint right away even without the right host (e.g. the
  keep-open hint as a notice after the dialog closed). It would explain a toggle the user can't see.
- Rejected: a hint queue that survives the session. A hint about what the user did yesterday is
  noise.

### The hint card is part of the view and the dialog

`HintCard.svelte` renders the lightbulb icon, the text (plain text: the locale files allow markup only in
settings descriptions) and the buttons. The view
host floats it at the bottom right of the board, above the batch bar and clear of the add row; on
phones it spans the bottom above Obsidian's toolbar. The dialog host shows it as a callout under the
dialog's button row, next to the "Keep open" toggle, which is also its "Show me" target.

- Rejected: Obsidian's `Notice` (see Constraints).
- Rejected: a modal. A hint must never interrupt what the user is doing.

### The first three hints

**`batch-actions`** (placement `view`, target `batch-button`, on phones the `⋯` menu button)

- Trigger: `streak` over `task.changed` with `via` other than `circle`, `change` one of the batch
  actions (`complete`, `fail`, `reschedule` with `today` or `tomorrow`, `move`, `delete`, `shelve`,
  `unshelve`), key `change + value`, distinct `taskKey`, `count: 3`, `maxGap: 60 s`, broken by
  `batch.entered` and `batch.action`. Params: the action as shown in the batch bar ("Tomorrow",
  "Move to Work").
- Known: `once("batch.action", count >= 2)`.
- Text: "Tip: to apply “Tomorrow” to several tasks at once, click “Batch”, select the tasks and
  pick the action once." (on phones: "… choose “Batch edit” in the ⋯ menu …").
- Completion with the circle is left out: it is one click per task, as fast as batch mode.
  Rescheduling to another date is left out because batch mode offers only "Today" and "Tomorrow".

**`new-task-keep-open`** (placement `newTaskDialog`, target `keep-open`)

- Trigger: `sequence` of `newTask.created` (keepOpen off) → `newTask.closed` → `newTask.opened` →
  `newTask.created` (keepOpen off) → `newTask.closed` → `newTask.opened`, each step within 60 s of
  the previous one. It fires on the third opening, so the card is in the dialog the user is about to
  fill in. A `task.changed` event or a `newTask.closed` with `created: 0` restarts it.
- Known: `once("newTask.keepOpenToggled", on)`, or two `newTask.created` events without a
  `newTask.closed` between them.
- Text: "Tip: turn on “Keep open” (∞) to create several tasks in a row without reopening this dialog."

**`pin-favorites`** (placement `view`, no target)

- Trigger: `frequentSet` over `nav.selected` with `pinned: false` and `via` not `favorites`, key
  `kind + name`, `window: 12` selections within 20 minutes, `minHits: 3`, `maxSize: 3`,
  `share: 0.6`, `minSwitches: 4`, `small`: at least `max(8, 3 × set size)` lists and tags available. Selections of pinned entries
  are left out of the window rather than counted as noise. Params: the names of the set, lists by
  name, tags with `#`.
- Known: `once("favorites.pinned", pinned)`, or `favorites.loaded` with `count > 0` (the plugin
  sends it once after loading the settings, so users who pinned before hints existed are known).
- Text: "Tip: you often switch between “Work”, “Home” and “#errands”. Pin them to “My favorites” (right-click
  → Pin to favorites) to keep them at the top of the sidebar."

### Setting row with a toggle and a reset button

"Show usage hints" is the last row of "General": a toggle (`settings.hints.enabled`, default on) and,
next to it, an extra button "Reset hints". The button opens the existing `ConfirmModal` with the
title "Reset hints?", the message "Hints you dismissed or turned off will be shown again when they
apply." and "Reset" (not danger-styled: nothing is lost that matters). Confirming clears
`settings.hints.state`, the session's shown set and the due hints, and recreates every detector;
the toggle keeps its value. Turning the toggle off closes an open card.

- Rejected: a separate "Hints" heading for two controls.
- Rejected: resetting without asking, as the user asked for a confirmation; also the button sits
  right next to a toggle and is easy to hit by mistake.

## Risks / Trade-offs

- **Missed call sites** make a hint blind to one path. → Each `trigger` call gets a component or unit
  test; the event catalog lists the call sites.
- **Annoyance** if thresholds are too low. → Conservative first values, the pause between hints,
  once per session, "Don't show again" and the global toggle; thresholds live in the definitions so
  they are easy to tune.
- **Event volume:** `nav.selected` and `task.changed` fire often. → Detectors are O(1) per event
  except `frequentSet`, which keeps at most 12 entries.
- **Wrong "known"**: two creations in one dialog opening already mark keep-open as known, which is
  right since that only happens with the toggle on.

## Migration Plan

New setting with defaults; nothing to migrate. Existing installs start with every hint new, except
the favorites hint for users who already pinned something.
