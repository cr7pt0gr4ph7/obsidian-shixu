## MODIFIED Requirements

### Requirement: Making a task a subtask by drag and drop

On every board, where "Drop on the right half of a task to make it a subtask" applies (see settings
"Customizations"), the row of a top-level task SHALL be split in two halves while another task is dragged
over it (see task-rows "Drop area hints"). A task (a top-level task or a subtask) dropped anywhere on the
right half of the row SHALL become a subtask of that task, with its own subtasks, note and attributes,
also when that task is in another list: on the row's own line its last subtask, and among the row's shown
subtasks at the place marked there (see "Dropping a task among subtasks"). On the left half of the row's
line, a top-level task SHALL keep the line's current meaning (reordering within a list or day, moving to a
list or rescheduling, or the card or quadrant around the row), and a subtask SHALL become a top-level task
right before that task: in that task's list on a list board, in its own list right after the top-level
task it belonged to on a day card (rescheduled to that day and placed in the day's order), and in that
task's list on other boards. The task a task lands in SHALL be expanded, and for a completed task also its
completed subtasks. A dragged batch selection SHALL be moved the same way, in display order, unless it holds
the task under the pointer; before its subtasks become top-level tasks, the dialog of task-rows "Dragging a
batch selection" SHALL ask. A task SHALL NOT be dropped into itself, and the move SHALL be undoable in one
step. Where the setting does not apply, the row is not split and the whole line keeps its current meaning.

#### Scenario: Drop on the right half
- **GIVEN** the list `Home` shows the tasks p with the subtask a, and q with a note
- **WHEN** the user drags q onto the right half of p's line
- **THEN** `Home.md` lists p with the subtasks a and q, q keeps its note, and p is expanded

#### Scenario: Anywhere on the right half
- **GIVEN** the list `Home` shows the tasks p and q
- **WHEN** the user drags q onto the right half of p's row, outside its line
- **THEN** q is the last subtask of p

#### Scenario: Subtask on the left half
- **GIVEN** the list `Home` shows p with the subtask a, and q
- **WHEN** the user drags a onto the left half of q's line
- **THEN** a is a top-level task right before q, and no dialog is shown

#### Scenario: Subtask on the left half in My day
- **GIVEN** "My day" shows today's task q and tomorrow's task p with the subtask a, all in `Home`
- **WHEN** the user drags a onto the left half of q's line
- **THEN** a is a top-level task right after p in `Home.md`, due today and placed before q in today's order

#### Scenario: Drop on the left half
- **GIVEN** the list `Home` shows the tasks p and q
- **WHEN** the user drags q onto the left half of p's line
- **THEN** q is placed before p and stays a top-level task

#### Scenario: Into a task of another list
- **GIVEN** today's task p in the list `Home` and today's task q in the list `Work`
- **WHEN** the user drags q onto the right half of p's line in "My day"
- **THEN** q is written under p in `Home.md` and removed from `Work.md`

#### Scenario: Batch selection on the right half
- **GIVEN** batch mode with the tasks q and r selected, and the task p not selected
- **WHEN** the user drags q onto the right half of p's line
- **THEN** q and r become the last subtasks of p, in that order, and batch mode stays on

#### Scenario: Setting off
- **GIVEN** "Drop on the right half of a task to make it a subtask" is "Off"
- **WHEN** the user drags q onto the right half of p's line in a list
- **THEN** q is placed before p and stays a top-level task
- **WHEN** the user drags a subtask onto the left half of p's line
- **THEN** it becomes the last subtask of p

#### Scenario: Undo nesting a task
- **GIVEN** a task was made a subtask by a drop on the right half of another task
- **WHEN** the user undoes the last action
- **THEN** both tasks are top-level tasks in their previous places again
