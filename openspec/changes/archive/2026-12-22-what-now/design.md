## Context

Quiet Tasks orders tasks on its boards by one of three sort modes and leaves the choice of the next task
to the user. Since the idea was first written down, most of what the screen needs has landed on
`v2`: estimates and the focus timer, contexts as named sets of tags, blocked and waiting tasks with
one rule for "actionable", deadlines next to dates, and commands for hotkeys. This change adds no
attribute to a task; it reads what is there.

The user decided on 2026-12-19: the screen is a layer inside the Quiet Tasks view; the day's manual order
is a setting with the values "Always first" and "Only as a tie-breaker"; "Later today" stays, with
two hours; skips are saved in `data.json`; on phones the entry is the first item of the `⋯` menu;
the time chips use tags now and estimates once they exist. Estimates exist by now, so the chips use
the estimate first and the tags as the fallback.

Constraints the design must respect:

- [[constraints#Obsidian keymap runs first]] and [[constraints#Input method editors]] bind the key
  `W`, the screen's own keys and its place in the order of Escape.
- [[constraints#Touch devices and small screens]] binds the layout on phones and how the task menu
  is reached there.
- [[constraints#Plugin settings sync as one file]] binds where skips are kept: anything in
  `data.json` can be overwritten by another device.
- [[constraints#Vault files change outside the plugin]] binds how long a suggestion can be trusted:
  the screen follows the store, and a skip must still find its task after a re-read.

No new constraint is needed.

## Goals / Non-Goals

**Goals:**

- One task and one reason, reachable with one key from any board and one command from anywhere.
- An order the user can predict and the screen can explain in a few words.
- Skipping without a trace in the vault: no file written, no postponed days added.
- Reuse what exists: contexts, estimates, the focus timer, the task menu, the detail drawer, undo.

**Non-Goals:**

- Learning from earlier choices, scores or weights.
- Suggesting subtasks, or waiting tasks that are due for a follow-up.
- Changing the three sort modes of the boards.
- A list of the day's chosen priorities, an "in progress" status and snoozing to another day: each
  would be one more rule or button once it exists.
- "What now?" in the today panel, the status bar and the plugin's API.

## Decisions

### What now as a layer of the view

The "What now?" screen is a layer inside the one Quiet Tasks view that covers the sidebar, the header and
the board. It is not a section, a modal or a view of its own.

The board below keeps its section, filters, selection and scroll position, so closing the screen
returns to exactly what was shown. The view's key handler, undo and the detail drawer serve the
screen as they serve a board.

<option outcome="chosen">

A layer of the Quiet Tasks view, with two new levels at the top of the Escape order (the drawer opened
from the screen, then the screen).

</option>

<option outcome="rejected">

An Obsidian modal: simpler and available without the view, but it dims the board instead of
replacing it, cannot hold the detail drawer and gets its own key handling.

</option>

<option outcome="rejected">

A "Now" section in the sidebar: easy to find, but the sidebar and header stay visible, which is the
clutter the screen is meant to take away, and Escape would have nothing to return to.

</option>

- motivated_by:: [[decisions#One view with sections]] {weight: primary}
- motivated_by:: [[constraints#Obsidian keymap runs first]]

### Suggestions ordered by rules, not scores

Candidates are ordered by a fixed list of rules, each deciding only between tasks the earlier rules
leave equal. The order is separate from the boards' sort modes.

Every rule is a reason that fits in two or three words, so the why line can name exactly what
decided. A user can predict the next suggestion from the task rows.

<option outcome="chosen">

Lexicographic rules: focused task, due time, near deadline, priority, postponed days, last day of a
multi-day task, manual order, time, file order.

</option>

<option outcome="rejected">

A weighted score (points for importance, urgency, each postponed day): it can balance signals, but
no short sentence explains why 37 beat 35, and the weights would need tuning or settings.

</option>

<option outcome="rejected">

Reusing "Priority first": no new order to learn, but it ignores the time of day, deadlines of dated
tasks, postponed days and the manual order, which are the signals that matter for "now".

</option>

<consequence kind="bad">

A fourth order exists next to the three sort modes. The first task of today's card and the first
suggestion can differ; the why line is what explains it.

</consequence>

- motivated_by:: [[view#Sort mode]]
- motivated_by:: [[data-model#Postponed counter]]

### Manual order as a setting

Whether the day's manual order (`[order::N]`) comes before every other rule or only breaks ties is
the setting "Day's manual order", initially "Only as a tie-breaker".

The user asked for a global setting between these two. The tie-breaker is the initial value because
order numbers stay on tasks after the sort mode leaves "Manual", so "Always first" could follow an
order the user no longer sees.

<option outcome="rejected">

Following the manual order only while the sort mode is "Manual": no setting, but the suggestions
would change when the user switches the sort of a board.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}

### Skips saved with the settings

Tasks skipped with "Not now" and "Later today" are saved in `data.json`, each with the day and, for
"Later today", the time it ends. They are dropped when the day changes.

The user chose `data.json` so that skips survive a restart, which matters on phones, where Obsidian
is closed often. They also reach the user's other devices. A skip written on one device can be lost
to a settings change on another; the only effect is that the task is offered again.

<option outcome="chosen">

In the settings file, outside the settings tab.

</option>

<option outcome="rejected">

Memory only: nothing new is stored, but every restart of Obsidian offers the skipped tasks again.

</option>

<option id="skips-on-device" outcome="rejected">

Device storage, as the running focus timer uses: survives a restart and cannot be overwritten by
sync, but a task skipped on the phone is offered again on the desktop. It remains the fallback if
skips turn out to be lost too often.

</option>

<option outcome="rejected">

A field on the task line (`[skipped::2026-12-22]`): exact and synced with the task, but every skip
would write a list file and leave a mark in the vault for a passing "not now".

</option>

<consequence kind="bad">

`data.json` now holds a third kind of state besides settings and view preferences. The text of
[[decisions#Plain Markdown as the only data store]] has to name it.

</consequence>

- -contradicts:: [[decisions#Plain Markdown as the only data store]] {reason: "skips are neither settings nor view preferences"}
- motivated_by:: [[constraints#Plugin settings sync as one file]]

### Skipped tasks found by content

A skip names its task by block id if the task has one, otherwise by list, title, date and created
date, the way the focus timer finds its task. The plugin writes no block id for a skip.

Task ids exist in memory only. Writing an id into the line would make skipping change the file.

<consequence kind="bad">

A skipped task without a block id that is renamed, moved or re-dated is offered again.

</consequence>

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}

### Skipping never changes the task

"Not now" and "Later today" change no task line, add nothing to the postponed count and are no undo
step. Moving a task to another day stays a deliberate act in the `⋯` menu.

A skip says "not at this moment", which is different from "not today". If skipping postponed the
task, a hesitant minute would raise the count that the screen itself uses as a reason.

<option outcome="rejected">

"Not now" as "Move to tomorrow": honest about the plan, but it turns a look at a task into a
change to it.

</option>

- motivated_by:: [[data-model#Postponed counter]]

### Top-level tasks with a next step

The screen suggests top-level tasks and marks the first open, actionable subtask as "Next step".
Subtasks are never suggested on their own, also when they have a date.

Boards, counts and the matrix place only top-level tasks; a subtask shown alone would lose the
task it belongs to.

- motivated_by:: [[decisions#Count top-level tasks in statistics]] {weight: primary}

### Length from the estimate, then from duration tags

For the time hint a task's length is its remaining estimate; without an estimate, the minutes of
its shortest duration tag; otherwise unknown. Tasks of unknown length are not hidden, only ranked
after those known to fit.

The estimate is the plugin's field for a planned length and is already entered in the drawer. Tags
such as `#5min` are how users mark short tasks without opening the drawer, and the user asked for
them. Hiding tasks of unknown length would empty the screen for anyone who estimates nothing.

<option outcome="rejected">

"Default task length" of the day planning settings for tasks without an estimate: every such task
would count as 30 minutes and vanish under "15 min".

</option>

<option outcome="rejected">

Recognizing any tag that looks like a duration without a setting: nothing to configure, but a tag
like `#2h` could mean something else, and other languages write durations differently.

</option>

- motivated_by:: [[data-model#Time fields]] {weight: primary}

### Context chips are the sidebar's choice

The context chips on the screen choose the same context the sidebar chooses, and the choice stays
after the screen closes.

One chosen context narrows every board and count. A second, screen-only context would be a filter
the user cannot see anywhere else.

- motivated_by:: [[decisions#Chosen context as a saved filter]] {weight: primary}

### A pause after Done

After "Done" the screen shows "Done. Another?" and waits. The next suggestion comes only on "Next".

The screen is meant to make starting easy, not to become a queue to clear. The pause is also where
"Undo" sits.

<option outcome="rejected">

Showing the next task at once: one click less, but finishing a task is answered with more work,
and a mis-click on "Done" is harder to notice.

</option>

## Risks / Trade-offs

- [The first suggestion differs from the top of "My day"] → the why line names the rule; the
  setting "Always first" makes the manual order decide.
- [Skips overwritten by sync] → the task is offered again; device storage is the recorded
  fallback ([[#^skips-on-device]]).
- [One more header button changes the collapse breakpoints] → measure the header again; the button
  collapses to its icon in the first step.
- [`W`, `L`, `→` and Space on the screen clash with a user's own hotkeys] → they are view keys
  inside the view's scope, like `N` and `F`; the command can get any hotkey.
- [Two "Later today" hours and three time chips are fixed] → not settings in this version; both
  are single values that can become settings without a change of behavior.
- [A waiting task with a follow-up date today is not suggested] → it stays on today's card with its
  mark; suggesting follow-ups is left out until the rule for "actionable" covers them.

## Open Questions

- Should "Day's manual order" start as "Only as a tie-breaker" (as written) or "Always first"?
- Should waiting tasks whose date is today be suggested as follow-ups?
