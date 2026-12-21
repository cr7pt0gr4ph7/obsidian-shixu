## MODIFIED Requirements

### Requirement: Completing, failing and reopening

Completing an open task SHALL set its status to `[x]` and its completion date to today, or to the
date the user chose when completing it on another day (see task-detail "Completing on another
day"). Marking an open task as failed SHALL set its status to `[-]` and its failure date to today.
Toggling a completed, failed or skipped task SHALL reopen it and remove the completion date and the
skipped mark.

#### Scenario: Complete a task
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [ ] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

#### Scenario: Reopen a failed task
- **WHEN** the user reopens `- [-] a ❌ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

#### Scenario: Mark as failed
- **GIVEN** today is 2026-12-05
- **WHEN** the user marks `- [ ] a` as failed
- **THEN** the line becomes `- [-] a ❌ 2026-12-05`

#### Scenario: Reopen a completed task
- **WHEN** the user clicks the circle of `- [x] a ✅ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

#### Scenario: Reopen a skipped occurrence
- **WHEN** the user reopens `- [-] a 📅 2026-12-05 🔁 every week [skipped::yes] ❌ 2026-12-05`
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 🔁 every week` and the next occurrence that was inserted after it stays

### Requirement: Next occurrence of repeating tasks

Completing or skipping (not failing) a repeating task SHALL insert a new open copy right after it,
with the next date computed by its repeat rule (see recurrence "Next occurrence date" and "Repeat
from completion"), unless its series has ended (see recurrence "End of a series"). The copy SHALL
keep the title, time, repeat rule, `[repeatUntil::…]`, priority, manual order, tags, note and
subtasks (subtasks reset to open, without dates), and SHALL get `[repeatLeft::N-1]` when the task has
`[repeatLeft::N]`. No copy SHALL be created if an open sibling with the same title, date and repeat
rule already exists, so reopening and completing again does not create duplicates.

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

#### Scenario: Copy counts down the occurrences left
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Physio 📅 2026-12-05 🔁 every week [repeatUntil::2027-06-30] [repeatLeft::3]`
- **THEN** the copy `- [ ] Physio 📅 2026-12-12 🔁 every week [repeatUntil::2027-06-30] [repeatLeft::2]` is inserted after it

#### Scenario: No copy after the last occurrence
- **WHEN** the user completes `- [ ] Physio 📅 2026-12-05 🔁 every week [repeatLeft::1]`
- **THEN** no new copy is created

### Requirement: Automatic postponing of overdue tasks

With the setting "Auto-postpone overdue tasks" on (the default), when Shixu first loads the task
lists after Obsidian starts and when the date changes while Obsidian is running, whether or not the
Shixu view is open, every open task (including subtasks) whose date is before today, except shelved
tasks and tasks with a repeat rule that does not end in `when done`, SHALL get today's date, and the
number of days it was overdue SHALL be added to its postponed count. When at least one task was
moved, a notice SHALL say how many. This SHALL NOT be added to the undo history.

#### Scenario: Overdue task on opening
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03`
- **WHEN** the user opens the Shixu view
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Setting off
- **GIVEN** the setting is off
- **THEN** overdue tasks keep their dates and are shown as overdue

#### Scenario: Shelved task keeps its date
- **GIVEN** today is 2026-12-05 and the open shelved task `- [ ] a 📅 2026-12-03 [shelved::yes]`
- **WHEN** the user opens the Shixu view
- **THEN** the line stays unchanged

#### Scenario: Overdue subtask
- **GIVEN** today is 2026-12-05 and the open subtask `  - [ ] b 📅 2026-12-04`
- **WHEN** the user opens the Shixu view
- **THEN** the subtask becomes `  - [ ] b 📅 2026-12-05 [postponed::1]`

#### Scenario: Completed tasks are not postponed
- **GIVEN** today is 2026-12-05 and the task `- [x] a 📅 2026-12-03 ✅ 2026-12-03`
- **WHEN** the user opens the Shixu view
- **THEN** the line is unchanged

#### Scenario: Date change while open
- **GIVEN** the view is open on 2026-12-05 and the task `- [ ] a 📅 2026-12-05`
- **WHEN** the date changes to 2026-12-06
- **THEN** the line becomes `- [ ] a 📅 2026-12-06 [postponed::1]`

#### Scenario: Without the view
- **GIVEN** today is 2026-12-05, the open task `- [ ] a 📅 2026-12-03` and the Shixu view is not open
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Date change without the view
- **GIVEN** Obsidian runs on 2026-12-05 with the task `- [ ] a 📅 2026-12-05` and the Shixu view is not open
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

#### Scenario: Repeating task keeps its date
- **GIVEN** today is 2026-12-05 and the open tasks `- [ ] a 📅 2026-12-03 🔁 every 2 weeks` and `- [ ] b 📅 2026-12-01 🔁 每天`
- **WHEN** Obsidian starts
- **THEN** both lines stay unchanged, both tasks are shown on today as overdue, and no notice is shown

#### Scenario: Overdue repeating task completed on a later day
- **GIVEN** today is 2026-12-05 and auto-postpone is on
- **WHEN** the user completes `- [ ] a 📅 2026-12-03 🔁 every 2 weeks`
- **THEN** the next occurrence is dated 2026-12-17

#### Scenario: Rule counting from completion is postponed
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03 🔁 every 10 days when done`
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 🔁 every 10 days when done [postponed::2]`

### Requirement: Batch actions

In batch mode the user SHALL be able to select several tasks, top-level tasks and subtasks (see
"Batch actions on subtasks"), and apply one action to all of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Skip" (open repeating
tasks only, see "Skipping an occurrence"; shown when at least one such task is selected), "Today" and
"Tomorrow" (reschedule), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped) and "Delete". After the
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

#### Scenario: Batch skip
- **GIVEN** batch mode with two open repeating tasks and one open task without a repeat rule selected
- **WHEN** the user clicks "Skip"
- **THEN** the two repeating tasks are skipped and get their next occurrences, the third task is unchanged, the notice reads "Skipped 2 occurrences" and batch mode ends

#### Scenario: No skip without repeating tasks
- **GIVEN** batch mode with only tasks without a repeat rule selected
- **THEN** the batch bar shows no "Skip"

## ADDED Requirements

### Requirement: Skipping an occurrence

"Skip this occurrence" (task menu, detail drawer, and "Skip" in the batch bar) SHALL be offered for
open tasks with a repeat rule. It SHALL set the task's status to `[-]`, add `[skipped::yes]` and set
its closing date to today, and insert the next occurrence as completing does (see "Next occurrence of
repeating tasks"). The skipped task's subtasks SHALL stay as they are. Each skip SHALL be one undo
step.

#### Scenario: Skip a weekly task
- **GIVEN** today is 2026-12-05
- **WHEN** the user skips `- [ ] Review 📅 2026-12-05 🔁 every week`
- **THEN** the list contains `- [-] Review 📅 2026-12-05 🔁 every week [skipped::yes] ❌ 2026-12-05` followed by `- [ ] Review 📅 2026-12-12 🔁 every week`

#### Scenario: Skip an overdue task
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user skips `- [ ] Review 📅 2026-12-03 🔁 every week`
- **THEN** the next occurrence is dated Thursday 2026-12-10

#### Scenario: Skip the last occurrence
- **GIVEN** today is 2026-12-05
- **WHEN** the user skips `- [ ] Physio 📅 2026-12-05 🔁 every week [repeatLeft::1]`
- **THEN** the line becomes `- [-] Physio 📅 2026-12-05 🔁 every week [repeatLeft::1] [skipped::yes] ❌ 2026-12-05` and no new copy is created

#### Scenario: Undo a skip
- **GIVEN** the user skipped `- [ ] Review 📅 2026-12-05 🔁 every week`
- **WHEN** the user undoes once
- **THEN** the list contains only `- [ ] Review 📅 2026-12-05 🔁 every week` again

#### Scenario: Not for tasks without a rule
- **WHEN** the user opens the task menu of `- [ ] a 📅 2026-12-05`
- **THEN** it offers no "Skip this occurrence"

### Requirement: Skipped occurrences in counts

A skipped occurrence SHALL be treated as a closed task wherever closed tasks are hidden or shown
("Hide completed" hides it), but SHALL count neither as completed nor as failed: it SHALL be left out
of every count, progress bar, statistic, streak, heatmap and report, including the totals that
failed tasks count toward, and out of lists of a day's completed and failed tasks.

#### Scenario: Day progress
- **GIVEN** today has 4 tasks: one open, one completed, one failed and one skipped occurrence
- **THEN** the progress bar of "My day" shows `1/3 (33%)` and the list below it shows the completed and the failed task only

#### Scenario: Hidden with completed tasks
- **GIVEN** "Hide completed" is on
- **THEN** the skipped occurrence `- [-] Review 📅 2026-12-05 🔁 every week [skipped::yes] ❌ 2026-12-05` is not shown

#### Scenario: Not in a report
- **GIVEN** on 2026-12-05 the user completed `a` and skipped an occurrence of `Review`
- **WHEN** the user copies the daily report of 2026-12-05
- **THEN** it lists `a` and does not mention `Review`

#### Scenario: Not in statistics
- **GIVEN** in December 2026 one completed task, one failed task and one skipped occurrence
- **THEN** the statistics count one completed and one failed task, and the skipped occurrence nowhere
