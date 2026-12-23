## MODIFIED Requirements

### Requirement: Drop indicators

While a task, a list or a memo is dragged, the place where it would land if released SHALL be
marked, on every board and in the light and dark themes: a line where it would be inserted between
rows, sidebar lists, contexts, list sections or kanban columns, an outline around a task row that a dragged subtask would join as its last
subtask (or a dragged top-level task, on the right half of a top-level task's line, see task-operations
"Making a task a subtask by drag and drop"), and a highlight on a day card, calendar day, list section, kanban column, matrix quadrant,
hour slot, hour or "All day" strip of the timeline, sidebar list or memo category that takes the drop as a whole. Only the innermost place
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
- **THEN** `c` is planned for today as the last of today's tasks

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

### Requirement: Batch selection per view

With the setting "Batch selection" on "Per view" (the default; see settings, "Customizations"), in batch mode each
view SHALL have a selection of its own: each section ("All", "My day", "My week", "My month",
"Schedule", "Matrix", "Unscheduled", "Recurring", "Waiting for") and each list opened on its own. Selecting a task in one view SHALL
NOT select it in another view that shows it too. Switching to another view and back while batch mode stays on SHALL
keep the view's selection, and its Shift+click anchor, as they were. Leaving batch mode SHALL clear the selection of
every view, so turning it on again starts with nothing selected anywhere.

The bar's "n selected" and the batch actions, from the bar, from the task menu of a selected row or by dragging the
selection (see "Dragging a batch selection"), SHALL cover
only the selected tasks that are rows of the current board's cards, collapsed cards and collapsed groups of completed
tasks included, and the selected subtasks of such rows at any depth, also under a collapsed task. A selected task
that the board no longer shows (because it was rescheduled with the usual task menu, or a filter or search hides it)
SHALL stay selected, but SHALL NOT be counted or changed until the board shows it again. A task deleted with the
usual task menu SHALL leave the selection of every view.

#### Scenario: Selection kept when switching views
- **GIVEN** batch mode is on in "All" with the tasks `a` and `b` selected
- **WHEN** the user switches to "My day" and back to "All"
- **THEN** `a` and `b` are still checked and the bar shows "2 selected"

#### Scenario: Each view selects on its own
- **GIVEN** batch mode is on, and the task `a`, planned for today, is selected in "All"
- **WHEN** the user switches to "My day"
- **THEN** `a` is not checked there and the bar shows "0 selected"

#### Scenario: Leaving batch mode clears every view
- **GIVEN** batch mode is on with a task selected in "All" and another in "My day"
- **WHEN** the user leaves batch mode, turns it on again and visits both views
- **THEN** no task is selected in either view

#### Scenario: Actions skip tasks the board no longer shows
- **GIVEN** batch mode is on in "All" with the tasks `apple` and `bread` selected
- **WHEN** the user searches for "apple"
- **THEN** the bar shows "1 selected", and "Complete" completes only `apple`

#### Scenario: Dragging skips tasks the board no longer shows
- **GIVEN** batch mode is on in "All" with the tasks `apple pie`, `apple tart` and `bread` of `Home` selected, and a search for "apple"
- **WHEN** the user drags `apple pie` onto the list `Work` in the sidebar
- **THEN** `apple pie` and `apple tart` move to `Work` and `bread` stays in `Home`

#### Scenario: Hidden tasks count again once shown
- **GIVEN** batch mode is on in "All" with the tasks `apple` and `bread` selected, and a search for "apple"
- **WHEN** the user clears the search
- **THEN** `bread` is checked again and the bar shows "2 selected"

#### Scenario: Collapsed cards and tasks still count
- **GIVEN** batch mode is on in "All" with a task `p` and its subtask `s` selected
- **WHEN** the user collapses `p` and then the section of its list
- **THEN** the bar still shows "2 selected" and a batch action changes both

### Requirement: Global batch selection

With the setting "Batch selection" on "All views", batch mode SHALL keep one selection for all views: a task checked
in one view SHALL be checked in every other view that shows it, and switching views SHALL keep the selection and the
Shift+click anchor. The bar's "n selected" and the batch actions, from the bar, from the task menu of a selected row
or by dragging the selection, SHALL cover every selected task, also those the current board doesn't show. While
batch mode is on and a task is selected, the header SHALL show a chip "N tasks selected" ("1 task selected" for
one) next to the batch button, also where the button is folded into the menu. Leaving batch mode SHALL clear the
selection. Changing the setting SHALL clear the selection in both scopes; batch mode stays as it is.

#### Scenario: One selection for all views
- **GIVEN** the setting "Batch selection" is "All views", batch mode is on, and the task `a`, planned for today, is selected in "All"
- **WHEN** the user switches to "My day"
- **THEN** `a` is checked there and the bar shows "1 selected"

#### Scenario: Actions change tasks of other views
- **GIVEN** the setting "Batch selection" is "All views", and batch mode is on with the task `a`, planned for today, selected in "My day" and the undated task `b` selected in "All"
- **WHEN** the user clicks "Complete" in "My day"
- **THEN** both `a` and `b` are completed and the notice reads "Completed 2 tasks"

#### Scenario: Count in the header
- **GIVEN** the setting "Batch selection" is "All views" and batch mode is on
- **WHEN** the user selects two tasks
- **THEN** the header shows "2 tasks selected" next to the batch button, and no chip while nothing is selected

#### Scenario: No header count per view
- **GIVEN** the setting "Batch selection" is "Per view" and batch mode is on with two tasks selected
- **THEN** the header shows no "tasks selected" chip

#### Scenario: Changing the setting clears the selection
- **GIVEN** batch mode is on with a task selected
- **WHEN** the user changes "Batch selection" from "Per view" to "All views", or back
- **THEN** batch mode stays on and no task is selected

### Requirement: Select all tasks of a card

In batch mode the header of every card that shows task rows (a day card, the "Shelved tasks" card, a list section, a kanban or
recurring column, a matrix quadrant, a card of "Waiting for", the schedule's all-day section) SHALL show a checkbox. It SHALL
be checked when all top-level rows the card shows are selected (subtasks don't count, see "Batch selection of subtasks"), indeterminate when only some are, and
unchecked when none are. Clicking it SHALL select all of these rows, or deselect them all when all
were selected, without collapsing or expanding the card. It SHALL have the size of the row checkboxes
and be lined up with them, with as much space after it as a row leaves between its checkbox and its title. A collapsed card SHALL keep its checkbox, which selects the rows the card
shows when expanded. Completed tasks in a collapsed or not yet loaded completed group SHALL NOT be
selected. Cards outside
batch mode SHALL show no such checkbox, and neither SHALL cards without rows, except matrix quadrants (see
matrix-board). "My month" and the schedule offer no
"Batch" button but keep batch mode when the user switches to them, so their cards show it too.

#### Scenario: Select a whole day
- **GIVEN** batch mode is on in "My week" with three tasks on Sunday and one on Saturday
- **WHEN** the user clicks the checkbox in Sunday's header
- **THEN** Sunday's three rows are checked, Saturday's row is not and the bar shows "3 selected"

#### Scenario: Deselect a whole card
- **GIVEN** batch mode is on and all rows of a list section are selected
- **WHEN** the user clicks the section header's checkbox
- **THEN** none of its rows is selected and its checkbox is unchecked

#### Scenario: Partly selected card
- **GIVEN** batch mode is on and one of a card's two rows is selected
- **THEN** the card's checkbox is indeterminate
- **WHEN** the user clicks it
- **THEN** both rows are selected and the checkbox is checked

#### Scenario: Selection across cards
- **GIVEN** a task appears in two day cards of "My month"
- **WHEN** the user selects all of the first card
- **THEN** the task is selected in both cards, so the second card's checkbox shows its state

#### Scenario: Hidden rows stay unselected
- **GIVEN** batch mode is on and a list section has open tasks and a collapsed completed group
- **WHEN** the user clicks the section header's checkbox
- **THEN** only the open tasks are selected, and the section stays expanded

#### Scenario: Collapsed card
- **GIVEN** batch mode is on and a day card with a task is collapsed
- **THEN** its header still shows the checkbox
- **WHEN** the user clicks it
- **THEN** the task is selected, the card stays collapsed, and the task's row is checked once the card is expanded

#### Scenario: Select all tasks of a person
- **GIVEN** batch mode is on in "Waiting for" and two tasks wait for `Alice` and one for `Bob`
- **WHEN** the user clicks the checkbox in the heading of `Alice`
- **THEN** the bar shows "2 selected" and the heading of `Alice` shows the chip "2 tasks selected"

#### Scenario: Select all shelved tasks
- **GIVEN** batch mode is on in "My day" with two shelved tasks and one task planned for today
- **WHEN** the user clicks the checkbox in the header of "Shelved tasks"
- **THEN** both shelved rows are checked, today's row is not, and the card stays expanded

#### Scenario: Not outside batch mode
- **GIVEN** batch mode is off
- **THEN** no card header shows a checkbox, and none shows one for a card without tasks in batch mode

#### Scenario: Lined up with the rows
- **GIVEN** batch mode is on, on a desktop or a phone
- **THEN** each card's header checkbox is as large as the row checkboxes below it and starts at the same horizontal position
- **AND** the space between the header checkbox and what follows it equals the space between a row's checkbox and its title
