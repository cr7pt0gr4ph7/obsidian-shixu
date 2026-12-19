## Context

"My day" (`DayBoard.svelte`) and "My week" (`WeekBoard.svelte`) render a stack of day cards with
full task rows; both take their days' tasks from `rowsForDay` in `boards/days.ts` and leave shelved
tasks to `ShelfCard.svelte`. "Schedule" (`ScheduleBoard.svelte`) renders one day as an "All day / no
time" area of task rows and 17 hour rows (07:00 to 23:00) whose events are small chips; a drop on an
hour calls `store.update` with the shown date and the full hour.

The header (`Header.svelte`) shows the layout switch only for "All"; it toggles the setting
`boardLayout` (`list` / `kanban`). A drop on a day card calls `store.postpone`, which sets the date,
updates the postponed count and unshelves, but leaves a multi-day task's start date alone. A task
has a start time only; durations are a later idea.

The user decided that the timeline is reached through the list/board toggle on "My day" and on "My
week", each remembering its own choice, and that "Schedule" stays as it is.

## Goals / Non-Goals

**Goals:**

- See 1, 3 or 7 days ("My day") or a week ("My week") as columns with a shared hour axis.
- Move a task to another day and hour with one drag.
- No new section and no new kind of control: the existing layout switch, date navigation and day
  span buttons do the work.
- Usable on phones for reading and tapping.

**Non-Goals:**

- Changing "Schedule" or the list layouts.
- Durations: events take one line in their hour, not a height by length. Resizing bars or events.
- A configurable first and last hour, or first day of the week.
- Batch mode, group headers, the day progress bar, collapsing days and manual reordering in the
  board layout. They stay in the list layout.
- Dragging on touch devices.
- Dropping a task on the "Shelved tasks" card to shelve it (the task menu does that).

## Decisions

1. **The timeline is the "Board" layout of "My day" and "My week".** The layout switch of "All"
   appears on both boards with the same labels and icon. The board shows exactly the days the list
   shows, so ‹, ›, "Today" / "This week" and the day span buttons keep their meaning, and "3 or 7
   days" needs no control of its own.
   - motivated_by:: [[decisions#One view with sections]] (a layout of existing sections, sharing
     filters, undo and the drawer).
   - *Alternative:* a "Day" / "Week" toggle on "Schedule". It would need no shelf, but changes the
     time range rather than the layout and changes what ‹ and › do. Rejected by the user.
   - *Alternative:* a new sidebar section "Week timeline". Rejected: one more section showing the
     same tasks.

2. **One setting per board.** `dayLayout` and `weekLayout` (`"list"` | `"board"`, default
   `"list"`) next to `boardLayout`, which keeps its meaning for "All".
   - *Alternative:* share `boardLayout`. Switching "All" to the kanban would turn "My week" into a
     timeline. Rejected.

3. **One timeline component for both boards.** A `TimelineBoard.svelte` takes the list of days and
   their headings from the board that uses it. Placement of tasks into the strip and the hours is a
   pure helper in `boards/`, also used by `ScheduleBoard.svelte` for its one day, so the clamping
   to 07:00 and 23:00 and the order within an hour have one implementation.

4. **Chips, not task rows.** A column can be 120 pixels wide; a task row with meta information,
   subtasks and inline editing does not fit. Untimed tasks are chips (circle, title), events add
   the time. Details stay one click away in the drawer.
   - motivated_by:: [[decisions#Cheap setup per task row]] and
     [[decisions#First paint before all rows]] (seven days of rows would be the heaviest board).
   - Consequence: no selection checkboxes and no group headers, hence no "Batch" and "Groups" in
     the board layout. Switching to it ends batch mode.
   - The task menu stays reachable: right-click, long-press, and a `⋯` button on hover or focus.
     motivated_by:: [[decisions#Menu button for every context menu]].

5. **A grid whose hour rows grow.** The board is one CSS grid: a fixed column for the hour labels,
   one column per day (`minmax(120px, 1fr)`), one row for the headings, one for the strip and one
   per hour. A cell stacks its events; the grid makes the row as tall as its fullest cell, so hours
   stay aligned across days and nothing is hidden behind a "+n". The labels are sticky on the left
   and the headings on top; the grid scrolls sideways inside the board when the columns need more
   than its width.
   - *Alternative:* fixed-height hours with a "+n" popover. Closer to what durations will need, but
     adds a popover and hides tasks. Deferred to the durations change, which replaces the cell
     content with positioned blocks while the columns, strip and drop targets stay.

6. **The strip is capped at three chips per day.** Today's column collects overdue tasks and could
   push the hours off the screen. "+n more" expands all days at once so the row stays one height;
   the state is kept like collapsed groups (until the view is reopened). A single column has the
   whole width and shows everything.

7. **Untimed multi-day tasks are bars; timed ones repeat in their hour.** A bar spans grid columns
   in the strip, above the chips. A timed multi-day task appears at its hour on each of its days,
   as "Schedule" and the day cards show it today.

8. **Drops go through one store operation.** A new `TaskStore` method takes the task, the drop
   day, an optional hour, and the day the task was dragged from. It sets the date and time, shifts
   a multi-day task's start date by the same number of days, applies the postponed rules of
   `postpone` and unshelves, in one undo step. The dragged-from day is put into the drag data by
   the timeline; drags from the shelf card carry none.
   - Keeping the minutes when the hour is unchanged lets the user move a 10:20 task to another day
     without losing the minutes, and makes a drop on its own cell a no-op.
   - A drop on the strip removes the time, so dragging is enough to turn an event into an all-day
     task.
   - Shifting the whole range differs from the day cards of the list layout, where a drop changes
     only the date and the start date stays. The list layout is left as it is; aligning it is a
     follow-up question for the user.

9. **Shelf below the grid.** The board layout renders `ShelfCard.svelte` and the "Matches in other
   views" list below the timeline, as the list layout does below its cards.
   - motivated_by:: [[decisions#Shelving keeps the date]] (a shelved task has a date but belongs
     to no day column).

10. **Phones scroll sideways.** No separate phone layout and no reduced number of days: the same
    grid with sticky hour labels. The layout switch moves into the `⋯` menu with the other header
    controls.

## Constraints

- [[constraints#Touch devices and small screens]] constrains "Timeline drops" and "Timeline in
  narrow panes": HTML drag and drop does not work with touch, and the window can be under 400
  pixels wide, so the board must be usable without dragging and must scroll sideways.
- A task has no duration in the file format ([[constraints#Tasks plugin task format]]); the
  timeline can only place a task at its start time.

## Risks / Trade-offs

- A busy hour makes its row tall for the whole week → accepted for now; durations will bring fixed
  hours.
- Seven columns beside the sidebar and an open detail drawer are narrow → the 120 pixel minimum and
  sideways scrolling keep titles readable.
- "My day" with "Today only" in the board layout is close to "Schedule" → accepted; "Schedule" has
  full task rows in its untimed area and shows shelved tasks, the board does not.
- Two rescheduling behaviors for multi-day tasks (board: shift, list: date only) → documented in
  the spec; to be aligned if the user wants.
- Pull request 36 changes `Header.svelte` → implement on top of it.

## Open Questions

- Should a drop on a day card in the list layout also shift a multi-day task's whole range?
