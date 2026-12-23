## MODIFIED Requirements

### Requirement: Automatic postponing of overdue tasks

With the setting "Auto-postpone overdue tasks" on (the default), when Quiet Tasks first loads the task
lists after Obsidian starts and when the date changes while Obsidian is running, whether or not the
Quiet Tasks view is open, every open task (including subtasks) whose date is before today, except shelved,
blocked and waiting tasks (see the capabilities `task-dependencies` and `waiting-for`), SHALL get today's date, and the number of days it was overdue SHALL be added to its postponed count.
When at least one task was moved, a notice SHALL say how many. This SHALL NOT be added to the undo history.

#### Scenario: Overdue task on opening
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Setting off
- **GIVEN** the setting is off
- **THEN** overdue tasks keep their dates and are shown as overdue

#### Scenario: Shelved task keeps its date
- **GIVEN** today is 2026-12-05 and the open shelved task `- [ ] a 📅 2026-12-03 [shelved::yes]`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line stays unchanged

#### Scenario: Overdue subtask
- **GIVEN** today is 2026-12-05 and the open subtask `  - [ ] b 📅 2026-12-04`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the subtask becomes `  - [ ] b 📅 2026-12-05 [postponed::1]`

#### Scenario: Completed tasks are not postponed
- **GIVEN** today is 2026-12-05 and the task `- [x] a 📅 2026-12-03 ✅ 2026-12-03`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line is unchanged

#### Scenario: Date change while open
- **GIVEN** the view is open on 2026-12-05 and the task `- [ ] a 📅 2026-12-05`
- **WHEN** the date changes to 2026-12-06
- **THEN** the line becomes `- [ ] a 📅 2026-12-06 [postponed::1]`

#### Scenario: Without the view
- **GIVEN** today is 2026-12-05, the open task `- [ ] a 📅 2026-12-03` and the Quiet Tasks view is not open
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Date change without the view
- **GIVEN** Obsidian runs on 2026-12-05 with the task `- [ ] a 📅 2026-12-05` and the Quiet Tasks view is not open
- **WHEN** the date changes to 2026-12-06
- **THEN** within a minute the line becomes `- [ ] a 📅 2026-12-06 [postponed::1]`

#### Scenario: Notice
- **GIVEN** today is 2026-12-05 and the open tasks `- [ ] a 📅 2026-12-03` and `- [ ] b 📅 2026-12-04`
- **WHEN** Obsidian starts
- **THEN** a notice says "Moved 2 overdue tasks to today"

#### Scenario: No notice without overdue tasks
- **GIVEN** no open task is overdue
- **WHEN** Obsidian starts or the date changes
- **THEN** no notice is shown

#### Scenario: Not undoable
- **GIVEN** overdue tasks were postponed when the view opened and nothing else was changed
- **THEN** the header shows no "Undo" button and Ctrl+Z changes nothing

#### Scenario: Blocked task keeps its date
- **GIVEN** today is 2026-12-05, the open task `- [ ] a ^a1` and the open task `- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]` in the list `Work`
- **WHEN** Obsidian starts
- **THEN** the line of `b` stays unchanged

#### Scenario: Unblocked task is postponed again
- **GIVEN** today is 2026-12-05, the completed task `- [x] a ✅ 2026-12-04 ^a1` and the open task `- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]` in the list `Work`
- **WHEN** Obsidian starts
- **THEN** the line of `b` becomes `- [ ] b 📅 2026-12-05 [postponed::2] [blockedBy::[[Work#^a1]]]`

#### Scenario: Waiting task keeps its date
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03 [waiting::[[Alice]]] [since::2026-12-01]`
- **WHEN** Obsidian starts
- **THEN** the line stays unchanged
