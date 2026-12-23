## ADDED Requirements

### Requirement: Duplicating tasks

"Duplicate" SHALL insert a copy of a task right after it: in the same list for a top-level task,
under the same parent for a subtask. The copy SHALL keep the title, tags, note, start date, date,
deadline, time, repeat rule, priority, shelf mark, day order, estimate, blockers, people waited for (with the waiting
date), goals and links of the task, and its subtasks with their nesting, order, notes and the same attributes. The
copy and all of its subtasks SHALL be open, without a completion date, without a block id, with a postponed count of 0
and without time spent, and SHALL get a created date as a newly created task does (see task-file-format "Created
date"). The original task SHALL NOT be changed and the detail drawer SHALL stay as it is. A notice SHALL read "Task
duplicated". Duplicating SHALL be one undo step.

When several tasks are duplicated together, each copy SHALL follow its own original and the notice SHALL report how
many tasks were duplicated; in batch mode the originals stay selected, the copies are not selected. A selected
subtask of a task that is selected too SHALL be copied once, as part of its parent's copy, and SHALL NOT be counted on
its own.

#### Scenario: Duplicate a task with subtasks
- **GIVEN** the list
  `- [ ] Pack #trip 📅 2026-12-24`, `  - [x] Passport ✅ 2026-12-20`, `  - [ ] Charger`, `- [ ] Other`
- **WHEN** the user duplicates `Pack`
- **THEN** the list reads
  `- [ ] Pack #trip 📅 2026-12-24`, `  - [x] Passport ✅ 2026-12-20`, `  - [ ] Charger`,
  `- [ ] Pack #trip 📅 2026-12-24`, `  - [ ] Passport`, `  - [ ] Charger`, `- [ ] Other`, and a notice reads "Task duplicated"

#### Scenario: Duplicate a completed task
- **WHEN** the user duplicates `- [x] Call Anna 📅 2026-12-05 ✅ 2026-12-06`
- **THEN** `- [ ] Call Anna 📅 2026-12-05` is inserted after it, and the completed task is unchanged
- **WHEN** the user duplicates `- [-] Gym ❌ 2026-12-06`
- **THEN** `- [ ] Gym` is inserted after it

#### Scenario: Duplicate keeps dates, time, repeat rule, priority and note
- **GIVEN** the task `- [ ] Review 🛫 2026-12-07 📅 2026-12-08 🗓️ 2026-12-10 ⏰ 09:00 🔁 every week [important::yes] [estimate::1h]` with the note line `> agenda`
- **WHEN** the user duplicates it
- **THEN** the line and its note line appear twice in the list, one after the other

#### Scenario: Duplicate drops the block id, the postponed count and the time spent
- **WHEN** the user duplicates `- [ ] Plan 📅 2026-12-10 [postponed::3] [spent::30m] ^plan`
- **THEN** `- [ ] Plan 📅 2026-12-10` is inserted after it, and the original keeps `[postponed::3] [spent::30m] ^plan`

#### Scenario: Duplicate keeps blockers, people waited for and goals
- **GIVEN** the list `- [ ] QA ^qa`, `- [ ] Ship [goal::[[Launch]]] [blockedBy::[[Home#^qa]]] [waiting::[[Alice]]] [since::2026-12-01]`
- **WHEN** the user duplicates `Ship`
- **THEN** the line of `Ship` appears twice, and both copies are blocked by `QA`, wait for Alice and count for the goal `Launch`

#### Scenario: Duplicate gets a created date
- **GIVEN** today is 2026-12-21 and the setting "Set creation date on new tasks" is on
- **WHEN** the user duplicates `- [ ] a ➕ 2026-12-01` with the subtask `  - [ ] b ➕ 2026-12-01`
- **THEN** `- [ ] a ➕ 2026-12-21` with the subtask `  - [ ] b ➕ 2026-12-21` is inserted after them

#### Scenario: Duplicate without created dates
- **GIVEN** the setting "Set creation date on new tasks" is off
- **WHEN** the user duplicates `- [ ] a ➕ 2026-12-01`
- **THEN** `- [ ] a` is inserted after it

#### Scenario: Duplicate a subtask
- **GIVEN** the task `p` with the subtasks `a` and `b`
- **WHEN** the user duplicates `a`
- **THEN** `p` has the subtasks `a`, `a`, `b`

#### Scenario: Duplicate a shelved task
- **WHEN** the user duplicates `- [ ] Read 📅 2026-12-05 [shelved::yes]`
- **THEN** the copy is shelved too and has the date 2026-12-05

#### Scenario: Duplicate a task with its selected subtask
- **GIVEN** batch mode with the task `p`, its subtask `s` and the task `b` selected
- **WHEN** the user clicks "Duplicate"
- **THEN** a copy of `p` with the subtask `s` follows `p`, a copy of `b` follows `b`, `p` still has one subtask `s`, and the notice reads "Duplicated 2 tasks"

#### Scenario: Duplicate only a selected subtask
- **GIVEN** batch mode with the task `p` and its subtasks `s` and `t`, and only `s` selected
- **WHEN** the user clicks "Duplicate"
- **THEN** `p` has the subtasks `s`, `s`, `t` and the notice reads "Duplicated 1 task"

#### Scenario: Undo a duplicate
- **GIVEN** the user duplicated three selected tasks with one action
- **WHEN** the user undoes once
- **THEN** the three copies are removed and the file reads as before

## MODIFIED Requirements

### Requirement: Batch actions

In batch mode the user SHALL be able to select several tasks, top-level tasks and subtasks (see
"Batch actions on subtasks"), and apply one action to all of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Today" and
"Tomorrow" (reschedule; completed and failed tasks: see task-rows "Completion date from the task menu"), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped), "Edit details" (see "Editing several tasks at once"), "Duplicate" (see "Duplicating tasks") and "Delete". The actions SHALL apply only to the selected tasks the current
board shows (see "Batch selection per view" in task-rows); while no such task is selected, every action SHALL be
disabled. After the action, batch mode SHALL stay on with the same tasks selected, except deleted ones, so that another action can
follow (see task-rows "Leaving batch mode"), and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow, and batch mode stays on with the three tasks selected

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
- **THEN** the three tasks are removed, the notice reads "Deleted 3 tasks", and batch mode stays on with nothing selected

#### Scenario: Two batch actions in a row
- **GIVEN** batch mode with two tasks of `Home` selected
- **WHEN** the user clicks "Tomorrow" and then picks `Work` in "Move to"
- **THEN** both tasks are in `Work` with tomorrow's date and still selected, and "Move to" shows its label again

#### Scenario: One undo step
- **GIVEN** the user moved three tasks to today with a batch action
- **WHEN** the user undoes once
- **THEN** all three tasks have their previous dates again

#### Scenario: Batch duplicate
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not, in the list `a`, `b`, `c`
- **WHEN** the user clicks "Duplicate"
- **THEN** the list reads `a`, `a`, `b`, `c`, `c`, the notice reads "Duplicated 2 tasks" and batch mode stays on with `a` and `c` selected

### Requirement: Batch actions on subtasks

Batch actions SHALL apply to selected subtasks as the task menu applies them to a single subtask:
completing, failing, reopening and rescheduling SHALL change the subtask only, and "Move to" a list SHALL
take the subtask out of its parent and add it to the end of that list as a top-level task. A selected subtask
of a task that is selected too SHALL travel with that task when the selection is moved, duplicated or deleted: it SHALL stay
under its parent and SHALL be counted once, as part of the parent. Shelving SHALL apply to the selected top-level
tasks only; when only subtasks are selected, "Shelve" and "Unshelve" SHALL NOT be offered, and "Unshelve" SHALL be
offered when every selected top-level task is shelved.

#### Scenario: Complete a selected subtask
- **GIVEN** batch mode with an open task `p`, its open subtask `s` and the open task `b`, and `s` and `b` selected
- **WHEN** the user clicks "Complete"
- **THEN** `s` and `b` are completed, `p` stays open and the notice reads "Completed 2 tasks"

#### Scenario: Move a subtask to another list
- **GIVEN** the task `p` in `Home` with the subtask `s`, and only `s` selected
- **WHEN** the user picks `Work` in "Move to"
- **THEN** `s` is the last top-level task of `Work`, and `p` stays in `Home` without it

#### Scenario: Selected subtask travels with its parent
- **GIVEN** the task `p` in `Home` with the subtask `s`, and both selected
- **WHEN** the user picks `Work` in "Move to"
- **THEN** `p` is in `Work` with `s` still under it, and the notice reports 1 task moved

#### Scenario: Delete a task with its selected subtask
- **GIVEN** the task `p` with the subtask `s`, the task `b`, and `p`, `s` and `b` selected
- **WHEN** the user clicks "Delete"
- **THEN** `p`, `s` and `b` are removed and the notice reads "Deleted 2 tasks"

#### Scenario: No shelving for subtasks
- **GIVEN** batch mode in "My day" with only a subtask selected
- **THEN** the bar offers neither "Shelve" nor "Unshelve"
