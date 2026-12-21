## ADDED Requirements

### Requirement: Duplicating tasks

"Duplicate" SHALL insert a copy of a task right after it: in the same list for a top-level task,
under the same parent for a subtask. The copy SHALL keep the title, tags, note, start date, date,
time, repeat rule, priority, shelf mark and day order of the task, and its subtasks with their
nesting, order, notes and the same attributes. The copy and all of its subtasks SHALL be open,
without a completion date, without a block id and with a postponed count of 0, and SHALL get a
created date as a newly created task does (see task-file-format "Created date"). The original task
SHALL NOT be changed. Duplicating SHALL be one undo step.

When several tasks are duplicated together, each copy SHALL follow its own original. A selected
subtask of a task that is selected too SHALL be copied once, as part of its parent's copy, and
SHALL NOT be counted on its own.

#### Scenario: Duplicate a task with subtasks
- **GIVEN** the list
  `- [ ] Pack 📅 2026-12-24 #trip`, `  - [x] Passport ✅ 2026-12-20`, `  - [ ] Charger`, `- [ ] Other`
- **WHEN** the user duplicates `Pack`
- **THEN** the list reads
  `- [ ] Pack 📅 2026-12-24 #trip`, `  - [x] Passport ✅ 2026-12-20`, `  - [ ] Charger`,
  `- [ ] Pack 📅 2026-12-24 #trip`, `  - [ ] Passport`, `  - [ ] Charger`, `- [ ] Other`

#### Scenario: Duplicate a completed task
- **WHEN** the user duplicates `- [x] Call Anna 📅 2026-12-05 ✅ 2026-12-06`
- **THEN** `- [ ] Call Anna 📅 2026-12-05` is inserted after it, and the completed task is unchanged

#### Scenario: Duplicate keeps dates, time, repeat rule, priority and note
- **GIVEN** the task `- [ ] Review 🛫 2026-12-07 📅 2026-12-08 ⏰ 09:00 🔁 every week [important::yes]` with the note line `> agenda`
- **WHEN** the user duplicates it
- **THEN** the line and its note line appear twice in the list, one after the other

#### Scenario: Duplicate drops the block id and the postponed count
- **WHEN** the user duplicates `- [ ] Plan 📅 2026-12-10 [postponed::3] ^plan`
- **THEN** `- [ ] Plan 📅 2026-12-10` is inserted after it, and the original keeps `[postponed::3] ^plan`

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
"Tomorrow" (reschedule), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped), "Duplicate" (see "Duplicating tasks") and "Delete". After the
action, batch mode SHALL end and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow and batch mode ends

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

#### Scenario: Batch duplicate
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not, in the list `a`, `b`, `c`
- **WHEN** the user clicks "Duplicate"
- **THEN** the list reads `a`, `a`, `b`, `c`, `c`, the notice reads "Duplicated 2 tasks" and batch mode ends
