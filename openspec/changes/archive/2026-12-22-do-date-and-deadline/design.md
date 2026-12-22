## Context

A task has one planning date, kept as `due` in the model and written as `📅` or `⏳` depending on
"Date emoji"; both are read as the same date. Every board, sort, filter, count, auto-postpone and the
repeat rule use it. The start date (`🛫`) is the first day of a multi-day task that ends on the date.
This change adds a second date, the deadline, without changing what the first one means.

Facts checked in the sources of the other plugins (2026-12-19):

- The Tasks plugin reads `📅`, `📆` and `🗓` (each with an optional U+FE0F) as its due date and writes
  `📅`; it reads `⏳`/`⌛` as scheduled. When a line has two due dates, it keeps the first one in the
  line and drops the other when it rewrites the task.
- Dataview's task shorthands are `🗓` due, `⏳` scheduled, `🛫` start, `➕` created, `✅` completion.

## Goals / Non-Goals

**Goals:**
- Say "do it on this day, it is due on that day" on one task, in the file and in the view.
- Existing files and settings behave as before; a deadline never moves on its own.

**Non-Goals:**
- A marker on the deadline's day in the boards, "completed late" in reports, list deadlines.
- Changing the start date, or hiding tasks until a day (snooze).

## Decisions

### Deadline as a second date with its own emoji

A task has a date (the day it is planned for; `📅` or `⏳` by the setting, unchanged) and optionally a
deadline, written `🗓️`. Decided by the user.

- motivated_by: [[lat.md/decisions#Decisions#Tasks plugin emoji syntax with inline fields]] (emoji
  markers where a common one exists; `🗓` is Dataview's `due`).
- motivated_by: [[lat.md/decisions#Decisions#Auto-postpone overdue tasks]] (the date keeps moving, so
  the deadline needs a place that does not).
- Rejected: `📅` always the deadline and `⏳` always the day (the Tasks plugin's meaning). Every
  default-setting file would stop auto-postponing.
- Rejected: a deadline only when both `⏳` and `📅` are on the line. A lone `📅` stays ambiguous and a
  deadline without a day cannot be written.
- Rejected: an inline field `[deadline::…]`. No other task tool reads it as a due date.
- In the model the existing field keeps its name and meaning (`due` = the date); the new field is
  `deadline`. Renaming `due` is left for a later refactoring.

### The date follows the setting also next to a deadline

A task with both dates writes its date with the selected emoji: `📅 2026-12-08 🗓️ 2026-12-11` by
default. Decided by the user, against the alternative of always writing the date as `⏳` when a
deadline is present.

- contradicts (known): [[lat.md/constraints#Constraints#Tasks plugin task format]] for users of `📅`:
  the Tasks plugin sees two due dates, shows the first (the date) and drops the deadline if it
  rewrites the task. To be recorded as an `<exception>` of the constraint.
- Consequence: the description of "Date emoji" recommends `⏳` for vaults that use the Tasks plugin.

### `📅` beside `⏳` is the deadline when `⏳` is selected

The Tasks plugin turns `⏳ … 🗓️ …` into `⏳ … 📅 …` when it edits a task. With `⏳` selected, a `📅`
next to a `⏳`, on a line without `🗓️`, is read as the deadline and written back as `🗓️`. Decided by
the user, who also asked to record the opposite (keep `📅` in the title, one rule for both settings)
as the deferred change `no-due-emoji-as-deadline`.

- motivated_by: [[lat.md/decisions#Decisions#Read leniently, write canonically]].
- Rejected for now: leaving the `📅` in the title, as today. A deadline edited in the Tasks plugin
  would turn into title text.

### Deadline-only tasks sit on their deadline

A task with a deadline and neither date nor start date is placed, sorted, filtered and counted by
its deadline, is not unscheduled, and is not auto-postponed; a passed deadline shows on today. Moving
it to a day gives it a date and keeps the deadline. "Unscheduled" can list these tasks with a toggle.
Decided by the user.

- motivated_by: [[lat.md/data-model#Data model#Task dates#Overdue task]] (overdue tasks show on today).
- Rejected: showing them in "Unscheduled" only. They would be invisible on the planning boards until
  planned.
- Rejected: letting a move change the deadline. A drag could then change a real deadline.
- The sidebar count of "Unscheduled" and the matrix's "No date" exclude them whatever the toggle says,
  so the count does not depend on a view preference.

### The row mark, and no second entry on the boards

The deadline is shown as a mark in the row only; the task appears once, on its date. The warning
period is the setting "Warn before a deadline" (default 2 days, 0 = off). Decided by the user.

### Repeats keep the distance

The next occurrence moves the date by the rule and puts the deadline the same number of days from
it; a deadline-only task repeats from its deadline. The idea "richer repeat rules" may refine which
date a rule counts from.

- motivated_by: [[lat.md/decisions#Decisions#Next occurrence as a new copy]].

### Quick-add keywords count only next to a date

`due`, `by`, `deadline`; `截止` (before or after), `前`, `之前` (after); `bis`, `fällig (am)`, `frist`.
A keyword without a date directly next to it stays in the title, which keeps `by` usable.

## Risks / Trade-offs

- [Tasks plugin drops a deadline for `📅` users] → hint in the setting; recorded exception.
- [`🗓️` with U+FE0F is not read by Dataview's shorthand] → check Dataview's source before
  implementing the writer; if it needs the bare `🗓`, write that and keep reading both.
- [`by` / `bis` / `前` taken out of a title by mistake] → only directly next to a recognized date;
  scenarios cover the negative cases.
- [A lone `🗓️` in an existing file changes from title text to a deadline] → intended; such lines come
  from Dataview users and mean a due date.
- [Users expect a drop to move a deadline-only task's deadline] → the row then shows both dates, so
  the result is visible; undo restores it.

## Migration Plan

No file migration. Lines without `🗓️` read as before, except `📅` beside `⏳` with `⏳` selected. The
new setting and the toggle get their defaults when missing from `data.json`.

## Open Questions

- Does Dataview read `🗓️` with the variation selector? (See risks.)
- Should the date input in the drawer and dialog be relabelled from "Due date", now that "due" names
  the deadline? The specs keep "due date" for the input; a new label would be its own small change.
