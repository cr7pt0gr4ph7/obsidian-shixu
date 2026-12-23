## ADDED Requirements

### Requirement: Leaving batch mode

Batch mode SHALL end when the user leaves it: with the "Batch" button or "Exit batch mode" in the `⋯` menu, the command
"Toggle batch mode", or Escape (see main-view "Escape key"). Nothing else SHALL end it, except a selection dropped on the
sidebar (see "Dragging a batch selection"): not a batch action, applying or cancelling the batch details, cutting,
copying or pasting, switching the view or its layout, nor a task opened by a script or a link. Sections and layouts
without batch mode SHALL show no checkboxes and no batch bar until the user switches back.

#### Scenario: Batch mode outlasts a dialog
- **GIVEN** batch mode with `a` and `c` selected
- **WHEN** the user clicks "Edit details" in the batch bar and leaves the dialog with "Apply", "Cancel" or Escape
- **THEN** batch mode is on with `a` and `c` selected

#### Scenario: Leave batch mode
- **GIVEN** batch mode with `a` selected, after a batch action
- **WHEN** the user clicks "Batch" again
- **THEN** batch mode is off and nothing is selected

#### Scenario: Task opened by a script
- **GIVEN** batch mode with `a` selected
- **WHEN** a script opens the task `b`
- **THEN** the detail drawer shows `b`, and batch mode stays on with `a` selected

## MODIFIED Requirements

### Requirement: Task menu of a batch selection

In batch mode, when more than one of the tasks the batch actions apply to (see "Batch selection per view") is selected, the task menu (see "Task menu") of a selected row SHALL apply
its actions to every selected task, not just to that row: "Mark complete" and "Mark failed" (when an open task is selected; both change only the open
tasks), "Reopen" (when a completed or failed task is selected; it changes only those), "Move to today", "Move to
tomorrow", in "My day" and "My week" "Move to shelf" or, when every selected task is shelved, "Move out of shelf",
"Postpone one week", "Move to list" with a submenu of the lists that do not already hold every selected task, "Edit details"
(see task-operations "Editing several tasks at once"), "Cut" and "Copy" (see task-clipboard "Clipboard controls"), and "Delete". With no open task selected, "Move to
yesterday" SHALL take the place of "Move to tomorrow" and "Postpone one week" SHALL be disabled (see "Completion date
from the task menu"). "Open file" SHALL be left out. The batch bar's `⋯` opens the same menu (see task-operations "Batch bar menu"). As with the batch bar's actions, each action SHALL be one
undo step, after it batch mode SHALL stay on with the same tasks selected, except deleted ones, and a notice SHALL report how many tasks were changed. The menu of a row
that is not selected, or that is the only selected row, SHALL be the usual task menu and act only on that row; batch
mode SHALL stay on and the selection SHALL stay as it is, except that a deleted task is no longer selected.

#### Scenario: Reschedule the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `a` and chooses "Move to tomorrow"
- **THEN** `a` and `c` get tomorrow's date, `b` keeps its date, a notice reports 2 tasks moved to tomorrow, and batch mode stays on with `a` and `c` selected

#### Scenario: Menu items of a batch selection
- **GIVEN** batch mode with an open and a completed task selected
- **WHEN** the user right-clicks one of them
- **THEN** the menu offers "Mark complete", "Mark failed", "Reopen", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Edit details", "Cut", "Copy" and "Delete", and no "Open file"

#### Scenario: Mark the selection as failed in one undo step
- **GIVEN** batch mode with two open tasks selected
- **WHEN** the user chooses "Mark failed" in the menu of one of them, then undoes once
- **THEN** both tasks were marked failed, and after the undo both are open again

#### Scenario: Menu of a row outside the selection
- **GIVEN** batch mode with the task `a` selected and `b` not
- **WHEN** the user right-clicks `b` and chooses "Move to tomorrow"
- **THEN** only `b` gets tomorrow's date, `a` stays selected and batch mode stays on

#### Scenario: Menu of the only selected row
- **GIVEN** batch mode with only the task `a` selected
- **WHEN** the user right-clicks `a`
- **THEN** the usual task menu opens, with "Edit details" and "Open file"; choosing "Move to tomorrow" gives `a` tomorrow's date, and `a` stays selected and batch mode stays on

#### Scenario: Copy the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected
- **WHEN** the user right-clicks `a` and chooses "Copy"
- **THEN** the clipboard holds the lines of `a` and `c`, a notice reports 2 tasks and batch mode stays on

### Requirement: Dragging a batch selection

In batch mode, a row SHALL be dragged as described in "Dragging tasks". When the row's task menu acts on the
whole selection (see "Task menu of a batch selection": the row is selected, and so is at least one other row),
the drag SHALL carry every selected task, and every selected row SHALL be shown as dragged. A selected subtask
whose task (or a task above it) is selected too SHALL count as not selected: it moves with that task, under it.
Otherwise the drag SHALL carry only that row, as outside batch mode, and batch mode SHALL stay on. A drop of the
selection SHALL apply to all its tasks as described in task-operations ("Dragging a batch selection"), as one
undo step. After a drop on the board, batch mode SHALL stay on and the same tasks SHALL stay selected, so the
selection can be dragged on; after a drop on a list, a tag or "My day" in the sidebar, batch mode SHALL end.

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
