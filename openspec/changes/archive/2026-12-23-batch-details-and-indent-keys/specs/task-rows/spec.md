## MODIFIED Requirements

### Requirement: Task menu of a batch selection

In batch mode, when more than one of the tasks the batch actions apply to (see "Batch selection per view") is selected, the task menu (see "Task menu") of a selected row SHALL apply
its actions to every selected task, not just to that row: "Mark complete" and "Mark failed" (when an open task is selected; both change only the open
tasks), "Reopen" (when a completed or failed task is selected; it changes only those), "Move to today", "Move to
tomorrow", in "My day" and "My week" "Move to shelf" or, when every selected task is shelved, "Move out of shelf",
"Postpone one week", "Move to list" with a submenu of the lists that do not already hold every selected task, "Edit details"
(see task-operations "Editing several tasks at once"), "Cut" and "Copy" (see task-clipboard "Clipboard controls"), and "Delete". With no open task selected, "Move to
yesterday" SHALL take the place of "Move to tomorrow" and "Postpone one week" SHALL be disabled (see "Completion date
from the task menu"). "Open file", "Move up",
"Move down" and "Paste" SHALL be left out, and goals are edited in the details. The batch bar's `⋯` opens the same menu (see task-operations "Batch bar menu"). As with the batch bar's actions, each action SHALL be one
undo step, after it batch mode SHALL end and a notice SHALL report how many tasks were changed. The menu of a row
that is not selected, or that is the only selected row, SHALL be the usual task menu and act only on that row; batch
mode SHALL stay on and the selection SHALL stay as it is, except that a deleted task is no longer selected.

#### Scenario: Reschedule the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `a` and chooses "Move to tomorrow"
- **THEN** `a` and `c` get tomorrow's date, `b` keeps its date, a notice reports 2 tasks moved to tomorrow and batch mode ends

#### Scenario: Menu items of a batch selection
- **GIVEN** batch mode with an open and a completed task selected
- **WHEN** the user right-clicks one of them
- **THEN** the menu offers "Mark complete", "Mark failed", "Reopen", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Edit details", "Cut", "Copy" and "Delete", and no "Open file", "Move up", "Move down" or "Paste"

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
- **THEN** the clipboard holds the lines of `a` and `c`, a notice reports 2 tasks and batch mode ends
