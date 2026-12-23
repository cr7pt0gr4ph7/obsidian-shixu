## ADDED Requirements

### Requirement: Drops that set what a card stands for

A task dropped on a card that stands for something SHALL get that: the priority of a matrix quadrant (matrix-board
"Changing priority by drag and drop"), the repeat rule of a column of "Recurring" (recurring-board "Dragging in
Recurring"), the person of a card of "Waiting for" (waiting-for "Dragging in Waiting for"), the day of a calendar day
or day card (planning-boards), a place on the shelf (planning-boards "Shelved tasks card"), or the goal of a goal card
(goals "Dropping tasks on a goal card"). A drop on the left half of a row's line in such a card SHALL do the same as a
drop on the card, and its hint SHALL name it (see task-rows "Drop area hints"). Except on day cards, which have a manual
order, the drop SHALL NOT place the task before that row and SHALL NOT switch the sort mode.

A subtask SHALL become a top-level task by such a drop, in its own list right after the top-level task it belonged to,
except on a goal card, which links it where it is. A task that already is what the card stands for SHALL stay
unchanged, without an undo step. Each drop SHALL be one undo step.

#### Scenario: Subtask on a card
- **GIVEN** the matrix sorted by priority shows the task `p` with the subtask `s`, and `q` in "Important, not urgent"
- **WHEN** the user drops `s` on the left half of the line of `q`
- **THEN** `s` is a top-level task right after `p`, important and not urgent, the sort mode is unchanged, and one undo makes it a subtask of `p` again

#### Scenario: Selection with subtasks
- **GIVEN** batch mode in the matrix with a subtask and a task selected
- **WHEN** the user drops them on another quadrant
- **THEN** the dialog of task-rows "Dragging a batch selection" asks first; after going ahead both are top-level tasks with the quadrant's priority

### Requirement: Dropping a completed task on a day

A completed task dropped on a day SHALL be completed on that day: its completion date SHALL become that day, so the
task appears there, with the notice "Completion date set to <date>". On the day cards of "My day" and "My week", in the
timeline, in "Schedule" and on "My day" in the sidebar, which show a completed task on its planned day, its planned
dates SHALL move to that day as well, keeping the length of a multi-day task; in "My month", which shows it on its
completion date, they SHALL stay. A completed task has no place in the manual order of a day, so it is not put
before the row it was dropped on. It SHALL NOT be counted as postponed.

A day after today SHALL be refused, as the task can't have been completed then: nothing changes and the notice "A
completed task can't move to a later day" is shown. Of a dropped batch selection with open tasks, the completed tasks
SHALL stay unchanged there while the open ones are rescheduled.

#### Scenario: Earlier day in My week
- **GIVEN** the task `c 📅 2026-12-05 ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it on the card of 2026-12-03
- **THEN** it reads `📅 2026-12-03 ✅ 2026-12-03`, the card of that day shows it, the notice reads "Completion date set to 2026-12-03", and one undo restores it

#### Scenario: Later day
- **WHEN** the user drops a completed task on tomorrow's card
- **THEN** nothing changes and the notice "A completed task can't move to a later day" is shown

#### Scenario: My month
- **GIVEN** the task `c 📅 2026-12-05 ✅ 2026-12-05` in "My month"
- **WHEN** the user drops it on 2026-12-03
- **THEN** it reads `📅 2026-12-05 ✅ 2026-12-03` and is shown on 2026-12-03

#### Scenario: Selection with completed tasks
- **GIVEN** batch mode in "My day" with an open and a completed task of today selected
- **WHEN** the user drops them on tomorrow's card
- **THEN** the open task is rescheduled to tomorrow and the completed one is unchanged

#### Scenario: Multi-day task
- **GIVEN** the completed task `c 🛫 2026-12-04 📅 2026-12-05 ✅ 2026-12-05`
- **WHEN** the user drops it on the card of 2026-12-02 in "My week"
- **THEN** it reads `🛫 2026-12-01 📅 2026-12-02 ✅ 2026-12-02`

### Requirement: Notice of the switch to manual sorting

When a drag or a keyboard move switches the sort mode to "Manual", the notice "Sort mode: Manual" SHALL be shown. No
notice SHALL be shown when the sort mode is "Manual" already.

#### Scenario: Drop that switches
- **GIVEN** a list sorted by priority
- **WHEN** the user drops a task on the row of another one, then a second task
- **THEN** the sort mode is "Manual" and the notice "Sort mode: Manual" was shown once

## MODIFIED Requirements

### Requirement: Manual order within a day

In "My day" and "My week", dropping a task onto another open task of the same day SHALL place it
before that task, and dropping it onto the day card SHALL place it at the end of that day. An open
task of another day, or a shelved task, dropped onto an open task of a day card SHALL be rescheduled
to that day as a drop on the card does (with its notice; for a completed task see "Dropping a completed task on a
day") and placed before that task, undoable in one
step. A task dropped elsewhere in a day card's body is placed between two of its open tasks in the same
way (see task-rows "Drop indicators"). A subtask dropped on the card or in its body SHALL become a top-level task
of the day in that place, right after the top-level task it belonged to in the file. The day's open tasks SHALL then be numbered 1..n in the new order with `[order::n]`, only tasks
whose number changed SHALL be rewritten, and the sort mode SHALL switch to "Manual".

#### Scenario: Reorder a day
- **GIVEN** today's open tasks are shown as a, b, c
- **WHEN** the user drags c onto a
- **THEN** c gets `[order::1]`, a `[order::2]`, b `[order::3]` and the day is shown as c, a, b

#### Scenario: Drop on the day card
- **GIVEN** today's open tasks are shown as a, b, c
- **WHEN** the user drops a on today's card
- **THEN** b gets `[order::1]`, c `[order::2]`, a `[order::3]` and the day is shown as b, c, a

#### Scenario: Only changed numbers rewritten
- **GIVEN** today's open tasks a `[order::1]`, b `[order::2]` and c `[order::3]`
- **WHEN** the user drags c onto b
- **THEN** a keeps `[order::1]` unchanged, c gets `[order::2]` and b `[order::3]`

#### Scenario: In My week
- **GIVEN** Wednesday's open tasks are shown as a, b in "My week"
- **WHEN** the user drags b onto a
- **THEN** b gets `[order::1]`, a `[order::2]` and the sort mode is "Manual"

#### Scenario: Drop on a task of another day
- **GIVEN** today's open tasks are shown as a, b and tomorrow's as c
- **WHEN** the user drags c onto b
- **THEN** c is due today, a gets `[order::1]`, c `[order::2]`, b `[order::3]`, the day is shown as a, c, b and the notice says it was rescheduled to today

#### Scenario: Undo a drop on a task of another day
- **GIVEN** tomorrow's task c was dropped onto today's task b
- **WHEN** the user undoes once
- **THEN** c is due tomorrow again and no task of today has a changed `[order::n]`

#### Scenario: Subtask in a gap of a day card
- **GIVEN** "My day" with today's task q and tomorrow's task p with the subtask s
- **WHEN** the user drops s below q in today's card
- **THEN** s is a top-level task right after p in its list, due today and placed after q, and one undo makes it a subtask of p again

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
become a top-level task of a list by drag and drop, except on the left half of a top-level task's line: end zones,
list sections, kanban columns and lists in the sidebar SHALL NOT accept it (the task menu and
the drawer's list selector still move it to a list). Dropped on what is not a list, such as a day or a quadrant,
it becomes a top-level task there (see "Drops that set what a card stands for").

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

### Requirement: Making a task a subtask by drag and drop

On every board, where "Drop on the right half of a task to make it a subtask" applies (see settings
"Customizations"), the row of a top-level task SHALL be split in two halves while another task is dragged
over it (see task-rows "Drop area hints"). A task (a top-level task or a subtask) dropped anywhere on the
right half of the row SHALL become a subtask of that task, with its own subtasks, note and attributes,
also when that task is in another list: on the row's own line its last subtask, and among the row's shown
subtasks at the place marked there (see "Dropping a task among subtasks"). On the left half of the row's
line, a top-level task SHALL keep the line's current meaning (reordering within a list or day, moving to a
list or rescheduling, or the effect of the card around the row), and a subtask SHALL become a top-level task:
on a list board, the kanban column "All" included, right before that task in that task's list, on a day card
right after the top-level task it belonged to in its own list (rescheduled to that day and placed in the day's
order), and elsewhere as the card around the row does with a task dropped on it (see "Drops that set what a card
stands for"). The task a task lands in SHALL be expanded, and for a completed task also its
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

#### Scenario: Subtask on a completed task
- **GIVEN** a list board shows p with the subtask a in `Home`, and the completed task q in `Work`
- **WHEN** the user drags a onto the left half of q's line
- **THEN** a is a top-level task right before q in `Work`

### Requirement: Dragging a batch selection

A dragged batch selection (see task-rows, "Dragging a batch selection") SHALL be dropped as a whole, in one undo
step, on the targets that take a single task, with the selected tasks in the order the board shows them; tasks the
board doesn't show (subtasks of a collapsed task) come last. A selected subtask of a selected task SHALL stay
under it. The drop SHALL:

- on a list in the sidebar or a list section or column: move the selected tasks that are not top-level tasks of
  that list to its end; its own top-level tasks stay where they are;
- on a row, gap or end zone of a list board: place the selected tasks together where a single task would go
  (before that row, or at the end), switching to manual order as for one task; when the place is next to a
  selected task, before the first task after it that is not selected;
- on a day card's row or gap: reschedule the selected tasks that are not already on that day, as "Postpone"
  does, and place the open top-level ones, with those already on the day, together in the day's manual order where
  a single task would go; on the card as a whole they go to the end of its order, and when none of them is on that
  day they are only rescheduled, as on a calendar day;
- on a matrix quadrant, a column of "Recurring", a card of "Waiting for" or the "Shelved tasks" card: do with every
  selected task what "Drops that set what a card stands for" describes;
- on a goal card or a tag in the sidebar: link or tag every selected task, subtasks included, where it is;
- on "My day" in the sidebar: reschedule every selected task to today;
- on a heading, hour or "All day" strip of the timeline, or an hour or the "All day / no time" area of "Schedule": move
  every selected task there as a single one is moved (see planning-boards "Timeline drops" and "Schedule interactions");
- on a task row that takes subtasks (selections of nothing but subtasks only): move the subtasks together there,
  as for one subtask.

Selected subtasks that end up among top-level tasks SHALL become top-level tasks, with their subtasks and notes.

#### Scenario: Reorder the selection within a list
- **GIVEN** the list `Home` with `a`, `b`, `c` and `d`, and `a` and `c` selected in batch mode
- **WHEN** the user drags `c` onto the row of `d`
- **THEN** `Home` reads `b`, `a`, `c`, `d`, with one undo step to restore it

#### Scenario: Reschedule the selection onto a day
- **GIVEN** batch mode in "My day" with today's tasks `a` and `b` selected, and tomorrow's tasks `x` and `y`
- **WHEN** the user drags `a` onto the row of `y`
- **THEN** `a` and `b` get tomorrow's date, tomorrow's card reads `x`, `a`, `b`, `y`, and a notice reports 2 tasks rescheduled

#### Scenario: Selection onto a quadrant
- **GIVEN** batch mode in the matrix with two unimportant tasks selected
- **WHEN** the user drags one of them onto "Important and urgent"
- **THEN** both become important and urgent, a notice reports 2 tasks moved, and one undo restores both

#### Scenario: Selection onto an hour
- **GIVEN** batch mode is on in "Schedule" with two untimed tasks selected
- **WHEN** the user drags one of them onto the 14:00 slot
- **THEN** both get 14:00, the notice reads "Scheduled 2 tasks for 14:00", and one undo restores both
