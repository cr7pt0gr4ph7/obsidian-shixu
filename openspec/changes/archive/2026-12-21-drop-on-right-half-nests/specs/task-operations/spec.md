## ADDED Requirements

### Requirement: Making a task a subtask by drag and drop

On every board, where "Drop on the right half of a task to make it a subtask" applies (see settings
"Customizations"), a top-level task dropped on the right half of another top-level task's line SHALL
become the last subtask of that task, with its own subtasks, note and attributes, also when that task
is in another list. The left half of the line SHALL keep its current meaning (reordering within a list
or day, moving to a list or rescheduling, or the card or quadrant around the row). The task it lands in
SHALL be expanded, and for a completed task also its completed subtasks. A dragged batch selection
SHALL be moved the same way, in display order, unless it holds the task under the pointer. A task SHALL
NOT be dropped into itself, and the move SHALL be undoable in one step. Where the setting does not
apply, the whole line keeps its current meaning.

#### Scenario: Drop on the right half
- **GIVEN** the list `Home` shows the tasks p with the subtask a, and q with a note
- **WHEN** the user drags q onto the right half of p's line
- **THEN** `Home.md` lists p with the subtasks a and q, q keeps its note, and p is expanded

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

#### Scenario: Undo nesting a task
- **GIVEN** a task was made a subtask by a drop on the right half of another task
- **WHEN** the user undoes the last action
- **THEN** both tasks are top-level tasks in their previous places again

## MODIFIED Requirements

### Requirement: Manual order of subtasks

On every board, a dragged subtask dropped onto another subtask SHALL be placed before it (on the upper
half of its line) or after it (on the lower half), under that subtask's parent, and a subtask dropped onto
a task row's line SHALL become the last subtask of that task. Dropped elsewhere among a task's shown
subtasks, it SHALL be placed between two of them (see task-rows "Drop indicators").
The parent can be the same task, another task or a task in another list; the subtask keeps its own
subtasks, note and attributes. The parent it lands in SHALL be expanded, and for a completed subtask
also the parent's completed subtasks. A subtask SHALL NOT be dropped into its own subtasks, and the
move SHALL be undoable in one step. Top-level tasks dropped on rows keep their list and day order
behavior, except on the right half of a top-level task's line (see "Making a task a subtask by drag and
drop"). A subtask SHALL NOT become a top-level task by drag and drop: list rows, end zones, list
sections, kanban columns and lists in the sidebar SHALL NOT accept it (the task menu and the
drawer's list selector still move it to a list).

#### Scenario: Reorder subtasks of a task
- **GIVEN** today's task p with the subtasks a, b, c
- **WHEN** the user drags c onto a
- **THEN** p's subtasks are written and shown as c, a, b

#### Scenario: Move a subtask to another task
- **GIVEN** today's tasks p with the subtasks a, b and q with the subtask x, both expanded
- **WHEN** the user drags a onto x
- **THEN** p keeps the subtask b and q has the subtasks a, x

#### Scenario: Drop a subtask on a task
- **GIVEN** today's tasks p with the subtask a and q in another list, without subtasks
- **WHEN** the user drags a onto q
- **THEN** a is written under q in q's list, removed from p's list, and q is expanded

#### Scenario: Drop a completed subtask on a task
- **GIVEN** today's tasks p with the completed subtask a, shown, and q with the open subtask x, collapsed
- **WHEN** the user drags a onto q
- **THEN** q's subtasks and its completed subtasks are expanded, showing x and a

#### Scenario: Not into its own subtasks
- **GIVEN** today's task p with the subtask a, which has the subtask a1
- **WHEN** the user drags a onto a1
- **THEN** nothing changes

#### Scenario: In a list board
- **GIVEN** the list `Home` shows p with the subtasks a, b, and q
- **WHEN** the user drags b onto a, then a onto q
- **THEN** `Home.md` lists p with the subtask b, then q with the subtask a

#### Scenario: Not to the top level
- **GIVEN** the list `Home` shows p with the subtask a, and the list `Work` in the sidebar
- **WHEN** the user drags a onto the end zone of `Home`, the section of `Home` or the list `Work`
- **THEN** no target is highlighted and nothing changes

#### Scenario: Undo a subtask move
- **GIVEN** a subtask was moved to another task by drag and drop
- **WHEN** the user undoes the last action
- **THEN** both tasks have their previous subtasks again
