## ADDED Requirements

### Requirement: Dropping a task among subtasks

On every board, a top-level task dragged among the shown subtasks of an expanded task SHALL be placed there
as a dragged subtask is (see "Manual order of subtasks" and task-rows "Drop indicators"): on a subtask's
line before it (upper half) or after it (lower half), and elsewhere in the expanded task outside its own
line between two of the shown subtasks. It SHALL become a subtask of that task at the marked place, with its
own subtasks, note and attributes (also a day order, a shelf or a date, which take effect again if it
becomes a top-level task again), also when the task is in another list. The task SHALL be expanded, as for a
moved subtask, and the move SHALL be undoable in one step. A dragged batch selection with top-level tasks
SHALL be placed there the same way. A task SHALL NOT be dropped among its own subtasks.

#### Scenario: Top-level task on a subtask
- **GIVEN** the list `Home` shows p with the subtasks x and y, expanded, and the task q with a note
- **WHEN** the user drags q onto the upper half of y's line
- **THEN** p's subtasks are x, q and y, and q keeps its note

#### Scenario: From another list
- **GIVEN** the expanded task p in `Home` with the subtask x, and the task w in `Work`
- **WHEN** the user drags w onto x
- **THEN** w is written before x under p in `Home.md` and removed from `Work.md`; undo puts it back in one step

#### Scenario: Selection among subtasks
- **GIVEN** batch mode with the subtask s of p and the top-level task b selected, and the expanded task q with the subtask r
- **WHEN** the user drags s onto the upper half of r's line
- **THEN** q's subtasks are s, b and r, and batch mode stays on

#### Scenario: Not among its own subtasks
- **GIVEN** the expanded task p with the subtasks x and y
- **WHEN** the user drags p onto y
- **THEN** nothing changes

## MODIFIED Requirements

### Requirement: Manual order of subtasks

On every board, a dragged subtask dropped onto another subtask SHALL be placed before it (on the upper
half of its line) or after it (on the lower half), under that subtask's parent, and a subtask dropped onto
a top-level task row's line SHALL become the last subtask of that task: on the right half of the line
where "Drop on the right half of a task to make it a subtask" applies (the left half then makes it a
top-level task, see "Making a task a subtask by drag and drop"), else on the whole line. Dropped elsewhere
among a task's shown subtasks, it SHALL be placed between two of them (see task-rows "Drop indicators").
The parent can be the same task, another task or a task in another list; the subtask keeps its own
subtasks, note and attributes. The parent it lands in SHALL be expanded, and for a completed subtask
also the parent's completed subtasks. A subtask SHALL NOT be dropped into its own subtasks, and the
move SHALL be undoable in one step. Top-level tasks dropped on rows keep their list and day order
behavior, except on the right half of a top-level task's line (see "Making a task a subtask by drag and
drop") and among the shown subtasks of a task (see "Dropping a task among subtasks"). A subtask SHALL NOT
become a top-level task by drag and drop, except on the left half of a top-level task's line: end zones,
list sections, kanban columns, card bodies and lists in the sidebar SHALL NOT accept it (the task menu and
the drawer's list selector still move it to a list).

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
