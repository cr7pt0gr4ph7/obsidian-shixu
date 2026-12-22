## MODIFIED Requirements

### Requirement: Drop indicators

While a task, a list or a memo is dragged, the place where it would land if released SHALL be
marked, on every board and in the light and dark themes: a line where it would be inserted between
rows or sidebar lists, an outline around a task row that a dragged subtask would join as its last
subtask (or a dragged top-level task, on the right half of a top-level task's line, see task-operations
"Making a task a subtask by drag and drop"), and a highlight on a day card, calendar day, list section, kanban column, matrix quadrant,
hour slot, sidebar list or memo category that takes the drop as a whole. Only the innermost place
under the pointer SHALL be marked, so at most one place is marked at a time. Places that refuse the
drop, and a dragged list's own sidebar entry or column, SHALL NOT be marked. Over its own row, a dragged
task SHALL show the line above that row, and dropping it there SHALL change nothing. The mark SHALL go
away when the pointer leaves the place, and when the item is dropped or the drag is cancelled.

In the body of a card whose open tasks have a manual order (the day cards of "My day" and "My week",
the list sections of "All" and of a single list, and kanban columns), a dragged task SHALL always land
between two of the card's open tasks, never on the card as a whole: outside a row it goes before the
first open task whose middle is below the pointer, after the last open task (the line below it, or on
the list's end zone) when there is none, or at the top of a body without open tasks. The card's header
still takes a drop on the card as a whole. A dragged subtask SHALL be refused in such a body outside
the rows.

In the same way, within a task row that shows its subtasks but outside the row's own line, a dragged
task (a subtask, or a top-level task, see task-operations "Dropping a task among subtasks") SHALL always
land between two of the shown subtasks, never on the task itself: before the first subtask whose middle
is below the pointer, or after the last one, at the end of the task's subtasks. On a subtask's own line,
the upper half SHALL place a dragged task before it and the lower half after it.

#### Scenario: Subtask over another day card
- **GIVEN** "My day" with today's task `A` with the subtask `a` and tomorrow's task `C` with the subtask `c`, both expanded
- **WHEN** the user drags `a` over the row of `c`, then over the row of `C`, then over an empty part of tomorrow's card
- **THEN** a line is shown above `c`, then `C` is outlined, then tomorrow's card is highlighted, each time with no other mark

#### Scenario: Today's card in the dark theme
- **GIVEN** the dark theme and a task of tomorrow
- **WHEN** the user drags it over today's card in "My day"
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

#### Scenario: Memo category
- **WHEN** the user drags a memo over the category "Ideas"
- **THEN** "Ideas" is highlighted until the memo leaves it

### Requirement: Dragging a batch selection

In batch mode, a row SHALL be dragged as described in "Dragging tasks". When the row's task menu acts on the
whole selection (see "Task menu of a batch selection": the row is selected, and so is at least one other row),
the drag SHALL carry every selected task, and every selected row SHALL be shown as dragged. A selected subtask
whose task (or a task above it) is selected too SHALL count as not selected: it moves with that task, under it.
Otherwise the drag SHALL carry only that row, as outside batch mode, and batch mode SHALL stay on. A drop of the
selection SHALL apply to all its tasks as described in task-operations ("Dragging a batch selection"), as one
undo step. After a drop on the board, batch mode SHALL stay on and the same tasks SHALL stay selected, so the
selection can be dragged on; after a drop on a list in the sidebar, batch mode SHALL end, as after a batch action.

Where the selection would be placed among top-level tasks (a list in the sidebar, a list section or column, a
row, gap or end zone of a list board), selected subtasks become top-level tasks. Before that, a dialog SHALL ask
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
