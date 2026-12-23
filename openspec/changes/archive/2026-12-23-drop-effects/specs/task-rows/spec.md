## MODIFIED Requirements

### Requirement: Dragging tasks

On devices with a fine pointer, task rows SHALL be draggable; drop targets are lists in the sidebar,
tags and "My day" in the sidebar, list sections and columns, rows and end zones of list boards, day cards and
calendar days, the headings, hours and "All day" strips of the timeline, the hours and the "All day / no time" area of
"Schedule", matrix quadrants, the columns of "Recurring" (except "Custom"), the cards of "Waiting for", the
"Shelved tasks" card and the cards of goals that are not past, and for subtasks every task row. A subtask dropped on
a day, an hour, a quadrant, a column of "Recurring", a card of "Waiting for" or the shelf SHALL become a top-level
task (see task-operations "Drops that set what a card stands for"). A list (its sidebar entry, section or column)
SHALL refuse a subtask, except on the left half of a top-level task's line (see task-operations "Making a task a
subtask by drag and drop"). While a task is dragged over a
target, the target SHALL be highlighted (see "Drop indicators"). Dragging SHALL be disabled on touch devices.
In batch mode rows SHALL stay draggable; a selected row drags the whole selection (see "Dragging a batch
selection").

#### Scenario: Touch device
- **GIVEN** a device with a coarse pointer
- **THEN** task rows are not draggable and long-press opens the menu

#### Scenario: Drop target highlight
- **GIVEN** a device with a fine pointer
- **WHEN** the user drags a task over the list `Home` in the sidebar
- **THEN** the entry of `Home` is highlighted until the task leaves it or is dropped

#### Scenario: Dragging in batch mode
- **GIVEN** batch mode is on
- **THEN** task rows are draggable

#### Scenario: Drop targets
- **GIVEN** a device with a fine pointer
- **THEN** a dragged task can be dropped on a list, a tag or "My day" in the sidebar, a list section or column, a row or end zone of a list board, the right half of a top-level task's row, a day card, a calendar day, a heading, an hour or "All day" strip of the timeline, an hour or the "All day / no time" area of "Schedule", a matrix quadrant, a column of "Recurring", a card of "Waiting for", the "Shelved tasks" card or a goal card

### Requirement: Drop indicators

While a task, a list or a memo is dragged, the place where it would land if released SHALL be
marked, on every board and in the light and dark themes: a line where it would be inserted between
rows, sidebar lists, contexts, list sections or kanban columns, an outline around a task row that a dragged subtask would join as its last
subtask (or a dragged top-level task, on the right half of a top-level task's line, see task-operations
"Making a task a subtask by drag and drop"), and a highlight on a day card, calendar day, list section, kanban column, matrix quadrant,
hour slot, "All day / no time" area of "Schedule", heading, hour or "All day" strip of the timeline, column of "Recurring",
card of "Waiting for", shelf, goal card, sidebar list, tag or "My day", or memo category that takes the drop as a whole. Only the innermost place
under the pointer SHALL be marked, so at most one place is marked at a time. Places that refuse the
drop, and a dragged list's own sidebar entry or column, SHALL NOT be marked. Over its own row, a dragged
task SHALL show the line above that row, and dropping it there SHALL change nothing. The mark SHALL go
away when the pointer leaves the place, and when the item is dropped or the drag is cancelled.

The line of a dragged list SHALL be on the side of the list under the pointer where the dragged one lands:
before it (above a sidebar entry or section, left of a kanban column) when the list is moved up, after it when
it is moved down, also below the last one. As that side can be out of view, the heading of the section or
column SHALL be tinted as well. While it is dragged, a task, list, context or memo SHALL be dimmed where it is,
but not the line above it.

A task dropped where it already is (on its own list in the sidebar, its own date in "My month", its own quadrant,
or the date and time it has in "Schedule") SHALL stay unchanged, with no notice and no undo step.

In the body of a card whose open tasks have a manual order (the day cards of "My day" and "My week",
the list sections of "All", of a single list and of "Unscheduled", and kanban columns), a dragged task SHALL always land
between two of the card's open tasks, never on the card as a whole: outside a row it goes before the
first open task whose middle is below the pointer, after the last open task (the line below it, or on the list's end zone, which for a kanban column is the foot with its "Add task" line) when there is none, or at the top of a body without open tasks. The card's header
still takes a drop on the card as a whole. In the body of a day card a dragged subtask SHALL land in the same
way, as a top-level task of that day; in the body of a list section or kanban column it SHALL be refused outside
the rows.

In the same way, within a task row that shows its subtasks but outside the row's own line, a dragged
task (a subtask, or a top-level task, see task-operations "Dropping a task among subtasks") SHALL always
land between two of the shown subtasks, never on the task itself: before the first subtask whose middle
is below the pointer, or after the last one, at the end of the task's subtasks. On a subtask's own line,
the upper half SHALL place a dragged task before it and the lower half after it.

#### Scenario: Subtask over another day card
- **GIVEN** "My day" with today's task `A` with the subtask `a` and tomorrow's task `C` with the subtask `c`, both expanded
- **WHEN** the user drags `a` over the row of `c`, then over the row of `C`, then over the header of tomorrow's card
- **THEN** a line is shown above `c`, then `C` is outlined, then tomorrow's card is highlighted, each time with no other mark

#### Scenario: Today's card in the dark theme
- **GIVEN** the dark theme and a task of tomorrow
- **WHEN** the user drags it over the header of today's card in "My day"
- **THEN** today's card is outlined in the accent color

#### Scenario: Calendar day
- **WHEN** the user drags a task over December 21 in the calendar of "My month"
- **THEN** that day is outlined until the task leaves it

#### Scenario: One mark at a time
- **GIVEN** the list `Home` in "All" with the open tasks `a` and `b`
- **WHEN** the user drags `a` across the section of `Home` onto its end zone
- **THEN** only the end zone shows a line, and the section of `Home` is not highlighted

#### Scenario: Back from a row to a quadrant
- **GIVEN** a subtask dragged in the matrix
- **WHEN** the user drags it over a task row in quadrant Ⅳ and then over an empty part of quadrant Ⅳ
- **THEN** the row is outlined, then quadrant Ⅳ is highlighted

#### Scenario: Own row
- **WHEN** the user drags the task `a` over its own row
- **THEN** a line is shown above `a`, nothing else is marked, and dropping it there changes nothing

#### Scenario: Between rows in a card body
- **GIVEN** today's card in "My day" shows the open tasks `a` and `b`, and tomorrow's card the task `c`
- **WHEN** the user drags `c` into today's card body above `a`, then into the gap between `a` and `b`, then below `b` onto the "Add task" line
- **THEN** a line is shown above `a`, then above `b`, then below `b`, and today's card is never highlighted
- **WHEN** the user drops it there
- **THEN** `c` is due today as the last of today's tasks

#### Scenario: Between subtasks
- **GIVEN** the expanded task `p` with the subtasks `x` and `y`, and the subtask `s` of another task
- **WHEN** the user drags `s` into `p` between `x` and `y`, then over the lower half of `y`
- **THEN** a line is shown above `y`, then below `y`, and `p` is never marked
- **WHEN** the user drops it there
- **THEN** `s` is the last subtask of `p`

#### Scenario: Right half of a task's line
- **GIVEN** the list `Home` shows the tasks `p` and `q`
- **WHEN** the user drags `q` over the left half of the line of `p`, then over its right half
- **THEN** a line is shown above `p`, then `p` is outlined, each time with no other mark

#### Scenario: Top-level task among subtasks
- **GIVEN** the expanded task `p` with the subtask `x`
- **WHEN** the user drags the top-level task `q` over the subtasks of `p`, below `x`
- **THEN** a line is shown below `x`
- **WHEN** the user drops it there
- **THEN** `q` is the last subtask of `p`

#### Scenario: Refused place
- **WHEN** the user drags a subtask over the list `Home` in the sidebar
- **THEN** `Home` is not highlighted

#### Scenario: List dragged down
- **GIVEN** the lists A, B, C in the manual order
- **WHEN** the user drags A over C in the sidebar
- **THEN** a line is shown below C, and dropping A there makes the order B, C, A
- **WHEN** the user drags A over B, which now comes before it
- **THEN** a line is shown above B

#### Scenario: Side of a column or section
- **GIVEN** the lists A, B, C in "All"
- **WHEN** the user drags the header of the column A over the column B, or the sidebar entry of A over the section B in the list layout
- **THEN** a line is shown to the right of the column B, or below the section B, and B is not outlined

#### Scenario: Dropped where it already is
- **GIVEN** the task `a 📅 2026-12-05` in the list `Home`, in quadrant Ⅳ
- **WHEN** the user drops it on `Home` in the sidebar, on December 5 in the calendar of "My month", or on quadrant Ⅳ
- **THEN** `Home.md` is not changed, no notice is shown and there is nothing to undo

#### Scenario: Memo category
- **WHEN** the user drags a memo over the category "Ideas"
- **THEN** "Ideas" is highlighted until the memo leaves it

#### Scenario: Subtask between the tasks of a day
- **GIVEN** "My day" with today's task `q` and tomorrow's task `p` with the subtask `s`
- **WHEN** the user drags `s` below `q` in today's card
- **THEN** a line is shown below `q`, and today's card is not highlighted

### Requirement: Drop area hints

While a task (or a batch selection) is dragged over the own line of a top-level task row that is split for
that drag (see task-operations "Making a task a subtask by drag and drop"), two hints SHALL be shown over
that line: over its left half what a drop there does, and "Insert as sub-task" over its right half, the
one under the pointer highlighted. Over the left half the hint SHALL be "Insert as top-level task" where the task
gets the place before that row (list boards, the kanban column "All" included, and day cards), else it SHALL name
the effect of the card around the row:

- a matrix quadrant: "Set priority: Important, not urgent", with the quadrant's name;
- a column of "Recurring": "Repeat: Weekly", with the column's name, followed by "(replaces Daily)" when the task has
  another repeat rule that is replaced, or "(replaces their rules)" when a selection has several of them; no hint in
  "Custom", which takes nothing;
- a card of "Waiting for": "Wait for Bob", or "Wait for Bob instead of Alice" when a person is replaced;
- the "Shelved tasks" card: "Move to shelf";
- a day of "My month": "Move to Fri", with the date; the "All day / no time" area of "Schedule": "Move to Today, no
  time", with the shown day;
- for a completed task on any day that is not after today: "Set completion date to Yesterday", with the date.

They SHALL be shown only while the pointer is on the line
(`.qx-task-line`), not over the rest of the row such as its shown subtasks, and not over a subtask's line,
the dragged task's own line, or a line where the setting does not apply. They SHALL NOT keep the row from
taking the drop, and SHALL go away when the pointer leaves the line, and when the task is dropped or the
drag is cancelled.

#### Scenario: Hints over the hovered line
- **GIVEN** the list `Home` shows the tasks `p` and `q`
- **WHEN** the user drags `q` over the left half of the line of `p`, then over its right half
- **THEN** "Insert as top-level task" and "Insert as sub-task" are shown over the line, first the former highlighted, then the latter
- **WHEN** the user drops `q` there
- **THEN** the hints go away and `q` is the last subtask of `p`

#### Scenario: Only over the line
- **GIVEN** the expanded task `p` with the subtask `x`, and the task `q`
- **WHEN** the user drags `q` over the subtasks of `p`, over the line of `x`, or over its own line
- **THEN** no hints are shown

#### Scenario: Dragged subtask
- **WHEN** the user drags the subtask `x` over the line of the task `q`
- **THEN** both hints are shown, "Insert as top-level task" highlighted on the left half in a list

#### Scenario: No hints where the setting is off
- **GIVEN** "Drop on the right half of a task to make it a subtask" is "Off"
- **WHEN** the user drags a task over another task's line
- **THEN** no hints are shown

#### Scenario: What the card does
- **WHEN** the user drags a task over the left half of a row in the quadrant "Important, not urgent", on December 11 of "My month", on the shelf, or in the "All day / no time" area of "Schedule"
- **THEN** the left hint reads "Set priority: Important, not urgent", "Move to Fri", "Move to shelf" or "Move to Today, no time"

#### Scenario: Existing rule replaced
- **GIVEN** the daily task `a` and the weekly tasks `b` and `c`
- **WHEN** the user drags `a` over the left half of `b` in "Recurring", then `c`
- **THEN** the left hint reads "Repeat: Weekly (replaces Daily)", then "Repeat: Weekly"

#### Scenario: Place in a day's order
- **GIVEN** today's task `b`, tomorrow's open task `a` and tomorrow's completed task `c` in "My day"
- **WHEN** the user drags `a` over the left half of `b`, then `c`
- **THEN** the left hint reads "Insert as top-level task", then "Set completion date to Today"

### Requirement: Dragging a batch selection

In batch mode, a row SHALL be dragged as described in "Dragging tasks". When the row's task menu acts on the
whole selection (see "Task menu of a batch selection": the row is selected, and so is at least one other row),
the drag SHALL carry every selected task, and every selected row SHALL be shown as dragged. A selected subtask
whose task (or a task above it) is selected too SHALL count as not selected: it moves with that task, under it.
Otherwise the drag SHALL carry only that row, as outside batch mode, and batch mode SHALL stay on. A drop of the
selection SHALL apply to all its tasks as described in task-operations ("Dragging a batch selection"), as one
undo step. After a drop on the board, batch mode SHALL stay on and the same tasks SHALL stay selected, so the
selection can be dragged on; after a drop on a list, a tag or "My day" in the sidebar, batch mode SHALL end, as after a batch action.

Where the selection would be placed among top-level tasks (a list in the sidebar, a list section or column, a
row, gap or end zone of a list board, a day, an hour, a quadrant, a column of "Recurring", a card of "Waiting for" or the
shelf), selected subtasks become top-level tasks. Before that, a dialog SHALL ask
"Turn subtasks into top-level tasks?", saying that the drag contains N subtasks that will be turned into
top-level tasks, and list them, each with the title of its task. Up to 7 subtasks SHALL be listed in full; with
more, the first 5 SHALL be listed and then "and N more", which shows the full list when clicked. The dialog SHALL
offer "Turn subtasks into top-level tasks" (focused, so Enter chooses it) and "Cancel", and a checkbox "Do not ask
in the future". "Cancel", Escape or closing the dialog SHALL change nothing and leave batch mode and the selection
as they are. Going ahead with the checkbox checked SHALL turn off the setting "Ask before dragged subtasks become
top-level tasks" (see settings, "Customizations"); while it is off the dialog SHALL NOT be shown. The same
dialog SHALL ask before a selection dropped on the left half of a top-level task's line turns subtasks into
top-level tasks (see task-operations "Making a task a subtask by drag and drop"). On a task row that takes
subtasks (see "Dragging tasks"), a selection of nothing but subtasks SHALL be dropped as subtasks, as a single
subtask is; on a subtask row and among the shown subtasks of a task, a selection with top-level tasks SHALL be
too (see task-operations "Dropping a task among subtasks").

#### Scenario: Drag the selection to another list
- **GIVEN** batch mode in the list board with the tasks `a` and `c` of `Home` selected and `b` not
- **WHEN** the user drags `a` onto the section of `Work`
- **THEN** `a` and `c` are at the end of `Work` in this order, `b` stays in `Home`, a notice reports 2 tasks moved, and batch mode stays on with `a` and `c` selected

#### Scenario: Drag the selection on
- **GIVEN** the selection of the previous scenario, dropped on `Work`
- **WHEN** the user drags `c` onto the section of `Errands`
- **THEN** `a` and `c` move on to `Errands`

#### Scenario: Drag the selection to a list in the sidebar
- **GIVEN** batch mode with the tasks `a` and `c` of `Home` selected
- **WHEN** the user drags `a` onto `Work` in the sidebar
- **THEN** `a` and `c` are at the end of `Work`, and batch mode ends

#### Scenario: Drag an unselected row in batch mode
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user drags `b` onto the section of `Work`
- **THEN** only `b` moves, and batch mode stays on with `a` and `c` selected

#### Scenario: Selected subtask with its selected task
- **GIVEN** batch mode with the task `p`, its subtask `s` and the task `b` selected
- **WHEN** the user drags `b` onto the section of `Work`
- **THEN** no dialog is shown, and `p` (with `s` under it) and `b` are moved to `Work`

#### Scenario: Confirm turning subtasks into top-level tasks
- **GIVEN** batch mode with the task `b` and the subtask `s` of the unselected task `p` selected
- **WHEN** the user drags `b` onto the section of `Work`
- **THEN** a dialog lists `s` with `p`; after "Turn subtasks into top-level tasks", `b` and `s` are top-level tasks at the end of `Work`

#### Scenario: Cancel turning subtasks into top-level tasks
- **GIVEN** the dialog of the previous scenario
- **WHEN** the user clicks "Cancel"
- **THEN** nothing moves, and batch mode stays on with `b` and `s` selected

#### Scenario: Long list of subtasks
- **GIVEN** a dragged selection with 9 subtasks whose tasks are not selected
- **WHEN** the dialog opens
- **THEN** it lists the first 5 and "and 4 more"; clicking that lists all 9

#### Scenario: Do not ask in the future
- **GIVEN** the dialog is open
- **WHEN** the user checks "Do not ask in the future" and clicks "Turn subtasks into top-level tasks"
- **THEN** the subtasks are moved, the setting "Ask before dragged subtasks become top-level tasks" is off, and the next such drag moves them without asking

#### Scenario: Selection of subtasks dropped on a task
- **GIVEN** batch mode with the subtasks `s1` and `s2` of `p` selected
- **WHEN** the user drags `s1` onto the line of the task `q`
- **THEN** `s1` and `s2` are the last subtasks of `q`, without a dialog
