## MODIFIED Requirements

### Requirement: Next occurrence of repeating tasks

Completing (not failing) a repeating task SHALL insert a new open copy right after it, with the
next date computed from the task's date (or today if it has none) by its repeat rule. The copy SHALL
keep the title, time, repeat rule, priority, manual order, tags, note and subtasks (subtasks reset
to open, with their priority and without dates). The copy of a multi-day task SHALL keep its length:
its start date SHALL be as many days before the new date as the completed task's was before its date. A proposed time SHALL NOT be copied. No copy SHALL be created if an open sibling with the same title, date and
repeat rule already exists, so reopening and completing again does not create duplicates.

#### Scenario: Complete a weekly task
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week`
- **THEN** the list contains `- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05` followed by `- [ ] Review 📅 2026-12-12 🔁 every week`

#### Scenario: No duplicate on repeated completion
- **WHEN** the user reopens and completes the same task again
- **THEN** still only one open copy dated 2026-12-12 exists

#### Scenario: Copy keeps the attributes
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review #work 📅 2026-12-05 ⏰ 09:00 🔁 every week [important::yes] [order::2]` with the note `  > agenda` and the completed subtask `  - [x] Notes ✅ 2026-12-05`
- **THEN** the copy `- [ ] Review #work 📅 2026-12-12 ⏰ 09:00 🔁 every week [important::yes] [order::2]` is inserted after it, with the note `  > agenda` and the open subtask `  - [ ] Notes`

#### Scenario: Multi-day task keeps its length
- **GIVEN** today is 2026-12-10
- **WHEN** the user completes `- [ ] Trip 🛫 2026-12-08 📅 2026-12-10 🔁 every week`
- **THEN** the copy is `- [ ] Trip 🛫 2026-12-15 📅 2026-12-17 🔁 every week`

#### Scenario: Subtasks keep their priority
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week` with the subtask `  - [x] Numbers 📅 2026-12-05 [important::yes] [urgent::yes] ✅ 2026-12-05`
- **THEN** the subtask of the copy is `  - [ ] Numbers [important::yes] [urgent::yes]`

#### Scenario: Undated repeating task
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Water plants 🔁 every day`
- **THEN** the next occurrence is dated 2026-12-06

#### Scenario: Failing does not repeat
- **WHEN** the user marks `- [ ] Review 📅 2026-12-05 🔁 every week` as failed
- **THEN** no new copy is created

#### Scenario: Postponed count not copied
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week [postponed::2]`
- **THEN** the copy is written without the postponed field

#### Scenario: Proposed time not copied
- **GIVEN** today is 2026-12-21
- **WHEN** the user completes `- [ ] Review 📅 2026-12-21 ⏰ 10:10 🔁 every week [proposed::yes]`
- **THEN** the copy is `- [ ] Review 📅 2026-12-28 🔁 every week`

### Requirement: Moving a subtask to a new task

"Move to new task" SHALL move a subtask into a new top-level task, inserted in the same list right
after the top-level task the subtask belongs to. The new task SHALL copy the title, status, dates,
deadline, time, repeat rule, priority, shelf, postponed count, order, tags, goals and note of the
subtask's parent. It SHALL NOT copy the parent's id, block id, created date (set as for a new task),
subtasks, estimate, spent time, links, blockers and the people it waits for; the moved subtask SHALL be its only subtask and keep its own subtasks and note. The move
SHALL be one undo step. Until the user keeps the new task, cancelling SHALL put the subtask back
under its parent at its old position and remove the new task; the file SHALL then read as before
the move when nothing else changed it in between.

#### Scenario: Move a subtask to a new task
- **GIVEN** the tasks p (important, dated 2026-12-05, tagged `#work`) with the subtasks a, b, and q
- **WHEN** the user moves b to a new task
- **THEN** the list reads p with the subtask a, a new task p (important, dated 2026-12-05, tagged
  `#work`) with the subtask b, and q

#### Scenario: What the new task does not copy
- **GIVEN** the task `- [ ] p [goal::[[Ship v2]]] [estimate::2h] [spent::30m] [link::[[Note]]] [waiting::[[Alice]]]` with the subtask b
- **WHEN** the user moves b to a new task
- **THEN** the new task is `- [ ] p [goal::[[Ship v2]]]` with the subtask b, and the first p is unchanged but for b

#### Scenario: Move a nested subtask
- **GIVEN** the task p with the subtask a, which has the subtask a1, and the task q
- **WHEN** the user moves a1 to a new task
- **THEN** a new task a with the subtask a1 is inserted between p and q

#### Scenario: Cancel moving a subtask to a new task
- **GIVEN** the user moved b, the second of the subtasks a, b, c of p, to a new task
- **WHEN** the user cancels it
- **THEN** p has the subtasks a, b, c again and the new task is gone

### Requirement: Batch actions

In batch mode the user SHALL be able to select several tasks, top-level tasks and subtasks (see
"Batch actions on subtasks"), and apply one action to all of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Today" and
"Tomorrow" (reschedule; completed and failed tasks: see task-rows "Completion date from the task menu"), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped) and "Delete". The actions SHALL apply only to the selected tasks the current
board shows (see "Batch selection per view" in task-rows); while no such task is selected, every action SHALL be
disabled. After the action, batch mode SHALL end and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow and batch mode ends

#### Scenario: Nothing selected
- **WHEN** batch mode is on and no task is selected
- **THEN** every action of the bar is disabled
- **WHEN** the user selects a task
- **THEN** the actions are enabled

#### Scenario: Batch complete
- **GIVEN** batch mode with an open task, a completed task and an open repeating task selected
- **WHEN** the user clicks "Complete"
- **THEN** the two open tasks are completed, the repeating task gets its next occurrence and the notice reads "Completed 2 tasks"

#### Scenario: Batch move skips tasks already in the list
- **GIVEN** one selected task in `Home` and two in `Work`
- **WHEN** the user picks `Home` in "Move to"
- **THEN** the two tasks of `Work` are moved and the notice reports 2 tasks

#### Scenario: Batch delete
- **WHEN** the user selects three tasks and clicks "Delete"
- **THEN** the three tasks are removed, the notice reads "Deleted 3 tasks" and batch mode ends

#### Scenario: One undo step
- **GIVEN** the user moved three tasks to today with a batch action
- **WHEN** the user undoes once
- **THEN** all three tasks have their previous dates again
