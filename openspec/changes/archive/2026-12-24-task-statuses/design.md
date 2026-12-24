## Context

`TaskStatus` in `packages/plugin/src/store.ts` is `" " | "x" | "-"`. `TASK_LINE_RE` accepts the boxes `[ ]`, `[x]`,
`[X]` and `[-]`; any other box stays in the title, and saving the list writes `- [ ] [/] x`. The
view, the statistics and the API compare the status with these three characters in about 80 places.

## Statuses in other plugins

The default statuses of plugins that define any, read from their source on 2026-12-22 (Tasks 8.7.0,
Task Status 1.3.2, Task Genius 10.1.3, Checkbox Style Menu 1.5.0, BuJo Bullets 1.2.1). "–" means
the plugin does not define the box. The Minimal and Things themes use the set of Task Status without
the three pull request boxes.

| Box | Tasks | Task Status | Task Genius | Checkbox Style Menu | BuJo Bullets | Quiet Tasks (this change) |
| --- | --- | --- | --- | --- | --- | --- |
| `[ ]` | Todo | to-do | Not Started | To-do | Incomplete | To do |
| `[/]` | In Progress | incomplete | In Progress | Incomplete | – | In progress |
| `[x]` | Done | done | Completed | Done | Complete | Completed |
| `[X]` | – | – | Completed | – | – | read as Completed |
| `[-]` | Cancelled | canceled | Abandoned | Cancelled | Irrelevant | Failed |
| `[>]` | – | forwarded | In Progress | Forwarded | Migrated | unknown |
| `[<]` | – | scheduling | – | Scheduling | Scheduled | Scheduled |
| `[?]` | – | question | Planned | Question | – | Unclear |
| `[&]` | – | – | – | – | – | Waiting |
| `[!]` | – | important | – | Important | – | unknown |
| `[*]` | – | star | – | Star | – | unknown |
| `["]` | – | quote | – | Quote | – | unknown |
| `[l]` | – | location | – | Location | – | unknown |
| `[b]` | – | bookmark | – | Bookmark | – | unknown |
| `[i]` | – | information | – | Information | – | unknown |
| `[S]` | – | savings | – | Savings | – | unknown |
| `[I]` | – | idea | – | Idea | – | unknown |
| `[p]` | – | pros | – | Pro | – | unknown |
| `[c]` | – | cons | – | Con | – | unknown |
| `[f]` | – | fire | – | Fire | – | unknown |
| `[k]` | – | key | – | Key | – | unknown |
| `[w]` | – | win | – | Win | – | unknown |
| `[u]` | – | up | – | Up | – | unknown |
| `[d]` | – | down | – | Down | – | unknown |
| `[D]` `[P]` `[M]` | – | draft / open / merged pull request | – | – | – | unknown |
| `[o]` | – | – | – | – | Event | unknown |

Names other plugins use for what the plugin calls:

| Quiet Tasks | Other names |
| --- | --- |
| To do (type Open) | Todo, to-do, Not Started, Incomplete |
| In progress | In Progress, incomplete, Doing |
| Waiting (type Waiting/Blocked) | On hold (a status type of the Tasks plugin since 7.23.0, without a default box), Standby (Task States, `[*]`) |
| Scheduled | scheduling, Scheduling, Scheduled |
| Unclear | question, Question, Planned |
| Completed | Done, done, Complete |
| Failed | Cancelled, canceled, Abandoned, Irrelevant |

Status types of the Tasks plugin: `TODO`, `IN_PROGRESS`, `ON_HOLD`, `DONE`, `CANCELLED`, `NON_TASK`.
An unconfigured box is named "Unknown" there and has the type `TODO`. Only a change to `DONE` adds
the done date and creates the next occurrence.

Other plugins: Task Collector predefines only `[ ]`, `[x]` and `[X]`; Dataview treats only `[x]` and
`[X]` as completed; Task States has a scheme of its own (`[!]` PRIORITY, `[>]` PROGRESS, `[*]`
STANDBY, `[:]` NOTE).

## Goals / Non-Goals

**Goals:**

- A list file that uses boxes of other plugins is read and written without loss.
- Started and waiting work can be told apart from other open tasks, and set in one step.
- Users can define the statuses their vault uses.

**Non-Goals:**

- Importing the status sets of themes, and icons for their boxes.
- A status flow per status ("next status"), as the Tasks plugin has.
- Kanban columns (change `kanban-columns`).
- Rewriting boxes across the vault (deferred change `vault-data-cleanup`).

## Decisions

1. **Statuses are defined by the user, each with a type.** A status has boxes, a symbol, an ID, a
   label and a type; the plugin's behavior depends on the type only.
   - motivated_by [[constraints#Vault files change outside the plugin]]: vaults already hold boxes
     the plugin cannot foresee.
   - *Rejected:* a fixed set of four (open, in progress, completed, failed). Small, but every other
     box would stay a mark the plugin cannot name or set.
   - *Rejected:* a fixed set of five with "waiting". The same limit, and no agreed box for it.
   - *Consequence (bad):* a settings page with validation, and type-based rules in every place that
     compares a status today.

2. **Eight types: Open, In progress, Waiting/Blocked, Completed, Failed, Non-task, Other, Unknown.**
   Unknown is the type of a box no status defines; it cannot be chosen for a status.
   - The first six match the Tasks plugin's `TODO`, `IN_PROGRESS`, `ON_HOLD`, `DONE`, `CANCELLED`
     and `NON_TASK`, so a status set can be carried over.
   - *Rejected:* "On hold" as the name of the third type. The plugin already has "Waiting for" and
     "Blocked by" (`waiting-for`, `task-dependencies`), and users look for those words.
   - *Rejected:* no type for unknown boxes (treat them as Open without a name). They must be told
     apart in the status menu and on the settings page.

3. **The names "Completed" and "Failed" stay.**
   - "Completed" is the word of the interface ("Completed (n)", "Hide completed") and of
     [[data-model#Task status]].
   - *Rejected:* "Done", as in Tasks, Task Status and Checkbox Style Menu. "Done" already means
     "completed, not failed" in progress bars and statistics; a second meaning would confuse.
   - *Rejected:* "Complete" (BuJo Bullets): reads as a command next to the button "Complete".
   - "Failed" is the plugin's word for `[-]` with a `❌` date.
   - *Rejected:* "Cancelled" / "canceled" (Tasks, Task Status, Checkbox Style Menu). Closest to
     what other tools show for the same line, but it would rename a status users know, and "failed"
     also covers a task that was tried and not achieved.
   - *Rejected:* "Abandoned" (Task Genius), "Irrelevant" (BuJo Bullets): narrower than what the
     status is used for.
   - A user who prefers another word changes the label; the ID and the box stay.

4. **Seven default statuses; "Waiting" is written `[&]`.** See the proposal for the table.
   - `[ ]`, `[/]`, `[x]` and `[-]` mean the same in every plugin surveyed.
   - `[<]` "Scheduled" and `[?]` "Unclear" have the type Open: they describe an open task, not a
     step of the work. "Scheduled" matches BuJo Bullets and the "scheduling" of the theme sets.
   - *Rejected for "Unclear":* "Question" (theme sets): names the mark, not the task's state.
     "Planned" (Task Genius): the opposite meaning.
   - *Rejected for "Waiting":* `[h]`, the "on hold" example of the Tasks plugin's documentation; no
     plugin defines it. `[<]` and `[?]`: taken by other meanings. `[>]`: "forwarded" or "migrated"
     in most plugins, "In Progress" in Task Genius. No default at all: the status the "Waiting for…"
     action sets would be missing.
   - *Consequence (bad):* no theme draws an icon for `[&]`; in the editor it looks like a checked
     box. `[?]` tasks of Task Genius users show as "Unclear", not "Planned".

5. **Unknown boxes are kept and show their character.** Any single character in the box is read;
   the box is written back unchanged; the task counts as open.
   - motivated_by [[decisions#Read leniently, write canonically]].
   - *Rejected:* a preset import of theme sets in this change. Showing the character covers the
     need; presets can follow.
   - *Rejected:* writing unknown boxes as `[ ]`. It destroys what another plugin wrote.

6. **A click completes; holding opens the status menu.**
   - *Rejected:* a click cycles To do → In progress → Completed. Completing an open task, the most
     common action, would take two clicks.
   - *Rejected:* a "next status" per status as in the Tasks plugin: one more thing to configure for
     little gain while the menu is one hold away.
   - A click sets the first status of the type Completed; on a completed or failed task the first
     of the type Open.

7. **The "Waiting for…" action sets the status; the file is not kept in step.** Setting people in
   the plugin gives the task the first status of the type Waiting/Blocked; "Answer received" sets
   the first of the type Open. A field or a box typed in the file is left as it is.
   - motivated_by [[decisions#Settings never rewrite list files]] in spirit: the plugin changes a
     line only where the user acts on it.
   - *Rejected:* field and status always independent. Two marks for one fact after every action.
   - *Rejected:* deriving the status from the field on every read. It rewrites lines the user did
     not touch. Bringing old lines in step is left to the deferred change `vault-data-cleanup`.

8. **A waiting status is auto-postponed like any open task and sorts last among them.** Only the
   waiting field exempts a task, as recorded for `waiting-for`.
   - *Rejected:* exempting the status too, as for shelved tasks: a task set to "Waiting" by hand has
     no "since" date and nobody to follow up with, so it should stay in view on today.
   - *Consequence (risk):* a task with the field (set in the file) and one with only the status
     behave differently under auto-postpone.

9. **Non-task lines are left out; Other is open but never overdue.** A line of the type Non-task
   is kept in the file and shown nowhere, as in the Tasks plugin. A task of the type Other counts
   as open, is never overdue and is not auto-postponed: marks such as "idea" have no deadline.
   - *Rejected for Non-task:* a row that is shown but not counted; plain text between the tasks.
   - *Rejected for Other:* the same rules as Open, told apart only in the status menu.

10. **A symbol is an icon name or SVG text.** The default statuses use icon names.
    - *Rejected:* icon names only (no symbols of the user's own); a plain character or emoji as a
      third form (unknown boxes already show their character).
    - *Consequence (risk):* SVG text must be sanitized before it is shown.

11. **A long press or right-click on the circle opens the status menu.** The rest of the row keeps
    the task menu.
    - *Rejected:* one menu for the whole row with the statuses at its top.
    - constrained by [[constraints#Touch devices and small screens]].

12. **In the plugin API, `status` is the status ID.** `statusType` names the type; `setStatus` takes
    an ID.
    - *Rejected:* keeping `"open" | "done" | "failed"` for the types and adding `statusId`: no
      script breaks, but the API would use other words ("done") than the interface and the settings.
    - *Consequence (bad):* scripts that compare `status` with `"done"` must change to `"completed"`
      or to `statusType`.

## Risks / Trade-offs

- Many comparisons of `status` change at once → a helper per question (`isOpen`, `isClosed`,
  `typeOf`) first, with no change of behavior, then the new statuses.
- SVG text as a symbol must be sanitized before it is shown → strip scripts, event attributes and
  external references.
- A deleted status leaves its box unknown → the settings page says how many tasks use a status.
