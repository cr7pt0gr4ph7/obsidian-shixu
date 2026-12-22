> **Draft.** Worked out with the user on 2026-12-19 to 2026-12-22. The proposal and the design are
> recorded; the spec deltas and the tasks follow once the open questions below are settled. Do not
> implement before the user says so.

## Why

A task is open (`- [ ]`), completed (`- [x]`) or failed (`- [-]`). Work that has been started, that
waits for something or that is not yet clear looks like any other open task. Other plugins and themes
use more boxes for this (`- [/]`, `- [<]`, `- [?]`, …), and the plugin damages them: `- [/] x` is read
as an open task titled `[/] x`, and the next save of the list writes `- [ ] [/] x`.

## What Changes

**Statuses are defined by the user**

- A status has: the boxes it is read from (the first is the one written), a symbol shown in the
  row's circle, an ID, a label and a type.
- The type says what the status means to the plugin: Open, In progress, Waiting/Blocked, Completed,
  Failed, Non-task, Other. A box that no status defines has the type Unknown.
- The plugin comes with seven statuses:

  | ID | Box | Label | Type |
  | --- | --- | --- | --- |
  | `open` | `[ ]` | To do | Open |
  | `in-progress` | `[/]` | In progress | In progress |
  | `waiting` | `[&]` | Waiting | Waiting/Blocked |
  | `scheduled` | `[<]` | Scheduled | Open |
  | `unclear` | `[?]` | Unclear | Open |
  | `completed` | `[x]`, also reads `[X]` | Completed | Completed |
  | `failed` | `[-]` | Failed | Failed |

  The labels of these IDs are translated with the interface. A status the user adds has the label
  they type.
- A new settings page "Task statuses" lists the statuses; they can be added, changed, reordered and
  deleted there. It is opened from a new row below "Field names" in the settings tab.
- A box that no status defines is kept as written. Its task counts as open, and its circle shows
  the character of the box (`!`, `*`, `i`).

**Setting a status**

- A click on a row's circle completes the task, whatever open status it has; a click on a completed
  or failed task reopens it. This is as today.
- Holding the click on the circle, or a long press on it, opens a menu with all statuses. The task
  menu, the detail drawer and the batch bar offer the same choice.
- Marking a task as waiting for someone ("Waiting for…") also gives it the "Waiting" status, and
  "Answer received" sets it back to "To do". A `[waiting::…]` field typed in the file changes
  nothing else on the line.

**What a status means elsewhere**

- Open, In progress, Waiting/Blocked, Other and Unknown count as open: in counts, for overdue and
  auto-postpone, for subtask counts, for blockers and for "Hide completed". No date is written.
- Only a status of the type Completed writes `✅` and creates the next occurrence of a repeating
  task. Only the type Failed writes `❌`.
- "Smart" sort puts tasks in progress before other open tasks and waiting tasks after them.
- New quick filters "In progress" and "Waiting" on the list boards. "Waiting" shows tasks with a
  status of that type and tasks with a waiting field.
- The daily and weekly reports list tasks in progress under "Working on" and waiting tasks under
  "Waiting", before the other open tasks.
- Progress bars and statistics keep their numbers: done / total.

Not part of this change: kanban columns by status (change `kanban-columns`), importing the status
sets of themes, cleaning up task lines across the vault (deferred change `vault-data-cleanup`).

## Open Questions

- **Symbol.** How a symbol is entered: an icon name from Obsidian's icon set, SVG text pasted or
  loaded from a file, or also a plain character. The seven statuses above use built-in icon names.
  Proposed: icon name or SVG.
- **Hold on the circle on touch devices.** A long press on a row opens the task menu today.
  Proposed: a long press on the circle opens the status menu, on the rest of the row the task menu,
  which also offers the statuses. A right-click on the circle opens the status menu too.
- **Type Non-task.** What the plugin does with such a line. Proposed: it stays in its place in the
  file, and is left out of boards, counts, statistics and reports, as in the Tasks plugin.
- **Type Other.** How it differs from Open. Proposed: it counts as open everywhere, but is listed
  apart in the status menu and has no column of its own on a status board.
- **Type Unknown.** Whether the user can define how unknown boxes look (one entry on the settings
  page with a label and a symbol) or whether they always show their character.
- **Plugin API.** `ShixuTaskStatus` is `"open" | "done" | "failed"`. Proposed: it keeps these three
  words for the types and gains `statusId` for the exact status.

## Capabilities

### New Capabilities

- `task-statuses`: the statuses, their types and what each type means; the default statuses; the
  settings page; the status menu.

### Modified Capabilities

- `task-file-format`: "Task lines" (every single character is a box; unknown boxes are kept),
  "Writing task lines".
- `task-operations`: "Completing, failing and reopening", "Next occurrence of repeating tasks",
  "Automatic postponing of overdue tasks", "Batch actions".
- `task-rows`: "Row content" (the circle's symbol), "Row actions" (hold on the circle), "Task menu",
  "Batch mode".
- `task-detail`: the status choice in the drawer.
- `list-boards`: "Quick filters".
- `waiting-for`: marking a task as waiting and "Answer received" set the status.
- `statistics-and-reports`: "Daily report", "Weekly report".
- `settings`: the row that opens "Task statuses".
- `localization`: the labels of the default statuses.

## Impact

- Requirements added or modified: [[openspec:task-file-format#Task lines]],
  [[openspec:task-file-format#Writing task lines]],
  [[openspec:task-operations#Completing, failing and reopening]],
  [[openspec:task-operations#Next occurrence of repeating tasks]],
  [[openspec:task-operations#Automatic postponing of overdue tasks]],
  [[openspec:task-rows#Row content]], [[openspec:task-rows#Task menu]],
  [[openspec:list-boards#Quick filters]], [[openspec:statistics-and-reports#Daily report]],
  [[openspec:statistics-and-reports#Weekly report]], and the new capability `task-statuses`.
- Decisions and constraints that bind the area:
  - [[decisions#Read leniently, write canonically]]: today's reading of `- [/] x` breaks its
    lossless round trip; this change restores it. `[X]` is still written as `[x]`.
  - [[constraints#Tasks plugin task format]] (strength "should"): `[ ]`, `[/]`, `[x]` and `[-]`
    mean the same as in the Tasks plugin. `[&]` is a box of Shixu's own; the Tasks plugin reads it
    as an unknown to-do.
  - [[decisions#Tasks plugin emoji syntax with inline fields]]: the status dates stay `✅` and `❌`.
  - [[decisions#Auto-postpone overdue tasks]] and [[decisions#Shelving keeps the date]]: a status of
    the type Waiting/Blocked does not exempt a task; a waiting field still does.
  - [[decisions#Next occurrence as a new copy]]: the copy starts with the status `open`.
  - [[decisions#Count top-level tasks in statistics]]: unchanged.
  - [[decisions#Task identity from content]]: the status is part of a task's signature, so a status
    changed in the file gives the task a new id, as completing it in the file does today.
  - [[decisions#Settings never rewrite list files]]: changing or deleting a status changes no file;
    its box becomes unknown and stays as written.
  - [[decisions#Menu button for every context menu]]: the status menu is also reachable from the
    task menu, so the circle needs no `⋯` button.
  - [[constraints#Touch devices and small screens]]: the long press on the circle.
- lat.md sections touched: [[data-model#Task status]], [[task-lifecycle#Closing and reopening]],
  [[task-lifecycle#Rescheduling#Auto-postpone]], [[view#Task row]], [[view#Detail drawer]],
  [[settings]], and new decisions in `decisions.md` (see the design).
- Code: `TASK_LINE_RE`, `parseTaskLine`, `serializeTask` and `TaskStatus` in `src/store.ts`; about
  80 places that compare `status` with `" "`, `"x"` or `"-"`; `TaskRow`, `TaskDetail`, the task
  menu, the batch bar, the quick filters, `smartSort`, `src/stats.ts`, `src/api.ts`, the settings
  and the settings tab, English and Chinese texts, styles.
- New settings: the list of statuses. List files change only where the user sets a status.
