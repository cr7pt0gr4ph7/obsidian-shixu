## ADDED Requirements

### Requirement: Keeping deleted tasks

When a task is deleted in the plugin (see task-operations "Deleting tasks" and the batch action
"Delete"), the plugin SHALL add it with its subtasks and note to the deleted tasks file before
removing it from its list file, unless the setting "Keep deleted tasks" is "Off". Each deleted task
SHALL be kept as its own entry, also when several are deleted with one batch action. A subtask
deleted on its own SHALL be kept with the title of its parent task. Tasks removed from a list file
outside the plugin, and the tasks of a deleted list, SHALL NOT be kept. If the deleted tasks file
cannot be written, the task SHALL still be deleted and the notice SHALL say that it was not kept.

#### Scenario: Delete a task
- **GIVEN** "Keep deleted tasks" is "30 days" and the list `Work` holds `- [ ] Send invoice 📅 2026-12-21`
- **WHEN** the user deletes the task
- **THEN** its line is removed from `Work.md`, the notice "Deleted" is shown and "Recently deleted" lists `Send invoice`

#### Scenario: Subtasks and note are kept
- **GIVEN** the task `p` with the note `n` and the subtask `c`
- **WHEN** the user deletes `p`
- **THEN** "Recently deleted" holds one entry for `p` that includes `n` and `c`

#### Scenario: Batch delete
- **WHEN** the user selects three tasks in batch mode and clicks "Delete"
- **THEN** "Recently deleted" lists three entries, each of which can be restored on its own

#### Scenario: Subtask deleted on its own
- **GIVEN** the task `p` with the subtask `c`
- **WHEN** the user deletes `c` with its `×` button in the detail drawer
- **THEN** "Recently deleted" lists `c` with the hint that it was a subtask of `p`

#### Scenario: Keeping is off
- **GIVEN** "Keep deleted tasks" is "Off"
- **WHEN** the user deletes a task
- **THEN** the task is removed from its list file and nothing is added to the deleted tasks file

#### Scenario: Task removed in the editor
- **WHEN** the user removes a task's line from a list file in the Markdown editor
- **THEN** nothing is added to "Recently deleted"

#### Scenario: Deleted list
- **WHEN** the user deletes the list `Old` with 3 tasks
- **THEN** `Old.md` goes to Obsidian's trash and "Recently deleted" does not list its tasks

#### Scenario: File cannot be written
- **GIVEN** the deleted tasks file cannot be written
- **WHEN** the user deletes a task
- **THEN** the task is removed from its list file and a notice says that it could not be kept in "Recently deleted"

### Requirement: Deleted tasks file

Deleted tasks SHALL be kept in one Markdown file, the deleted tasks file. Its path SHALL be the
setting "Deleted tasks file"; while that setting is empty it SHALL be `deleted-tasks.md` in the
plugin's own folder inside Obsidian's configuration folder (`.obsidian/plugins/quiet-tasks/deleted-tasks.md`
in a vault with the default configuration folder). The file and its folder SHALL be created when the
first task is kept. The file SHALL start with a level-1 heading, followed by one entry per deleted
task, oldest first. An entry SHALL consist of a level-2 heading with the local date and time of the
deletion (`## 2026-12-20 14:02`), a line `list:: <list name>`, for a subtask deleted on its own a
line `parent:: <title of the parent task>`, and a fenced code block with the info string `markdown`
that holds the task's lines as they would be written to a list file, starting at the left margin.
The fence SHALL be longer than any run of backticks inside the block.

#### Scenario: Default location
- **GIVEN** the setting "Deleted tasks file" is empty and the vault's configuration folder is `.obsidian`
- **WHEN** the user deletes a task
- **THEN** the entry is written to `.obsidian/plugins/quiet-tasks/deleted-tasks.md`

#### Scenario: Entry of a task
- **GIVEN** the list `Work` holds `- [ ] Send invoice 📅 2026-12-21` with the note `ask Kim` (written as `> ask Kim`) and the subtask `- [ ] Attach timesheet`
- **WHEN** the user deletes the task on 2026-12-20 at 14:02
- **THEN** the deleted tasks file ends with
  ````
  ## 2026-12-20 14:02
  list:: Work

  ```markdown
  - [ ] Send invoice 📅 2026-12-21
    > ask Kim
    - [ ] Attach timesheet
  ```
  ````

#### Scenario: Entry of a subtask
- **GIVEN** the task `Send invoice` of the list `Work` has the subtask `Attach timesheet`
- **WHEN** the user deletes the subtask
- **THEN** its entry has the lines `list:: Work` and `parent:: Send invoice`, and its code block starts with `- [ ] Attach timesheet`

#### Scenario: Note with a code block
- **GIVEN** a task whose note contains a code block fenced with three backticks
- **WHEN** the user deletes the task
- **THEN** its entry is fenced with four backticks

#### Scenario: File in the vault
- **GIVEN** the setting "Deleted tasks file" is `Projects/Deleted.md`
- **WHEN** the user deletes a task
- **THEN** the entry is written to `Projects/Deleted.md`, creating the file and the folder `Projects` if needed

#### Scenario: New file
- **GIVEN** the deleted tasks file does not exist and the interface is English
- **WHEN** the user deletes a task
- **THEN** the file is created with the heading `# Deleted tasks` and the entry

### Requirement: Retention period

The setting "Keep deleted tasks" SHALL offer "7 days", "30 days" (the default), "90 days", "∞" and
"Off". An entry older than the chosen number of days SHALL no longer be shown, and SHALL be removed
from the deleted tasks file the next time the plugin writes that file for another reason; the
plugin SHALL NOT write the file only to remove expired entries. With "∞" entries SHALL never
expire. With "Off" no task SHALL be added; entries already in the file SHALL stay shown, without
expiring, until the user restores or removes them.

#### Scenario: Entry expires
- **GIVEN** "Keep deleted tasks" is "30 days" and a task was deleted on 2026-11-19
- **WHEN** the user opens "Recently deleted" on 2026-12-20
- **THEN** the task is not listed and the deleted tasks file is unchanged

#### Scenario: Expired entries removed with the next write
- **GIVEN** "Keep deleted tasks" is "30 days", today is 2026-12-20 and the deleted tasks file holds an entry of 2026-11-19
- **WHEN** the user deletes another task
- **THEN** the file holds the new entry and no longer the entry of 2026-11-19

#### Scenario: Shorter period
- **GIVEN** today is 2026-12-20 and a task was deleted on 2026-12-05
- **WHEN** the user changes "Keep deleted tasks" from "30 days" to "7 days"
- **THEN** the task is no longer listed in "Recently deleted"

#### Scenario: Kept forever
- **GIVEN** "Keep deleted tasks" is "∞" and a task was deleted on 2025-01-10
- **WHEN** the user opens "Recently deleted" on 2026-12-20
- **THEN** the task is listed, without a number of days left

#### Scenario: Switched off with entries left
- **GIVEN** "Recently deleted" lists two tasks
- **WHEN** the user sets "Keep deleted tasks" to "Off"
- **THEN** both tasks stay listed and can be restored

### Requirement: Recently deleted section

"Recently deleted", a view of "Activity" (see activity-log "Views of Activity"), SHALL list the kept tasks grouped by the day of deletion, newest
first. A row SHALL show the task's title, its date if it has one, the list it was deleted from with
that list's color, the number of its subtasks if it has any, for a subtask deleted on its own the
title of its parent, and the number of days until the entry expires. A row SHALL have the buttons
"Restore" and "Delete forever" and a `⋯` button. The `⋯` button, a right-click and a long-press SHALL open
a menu with "Restore", "Restore to list" (a submenu of all lists) and "Delete forever". Rows SHALL be read-only: no checkbox, no drag and drop and no
detail drawer. The search box SHALL filter the rows by title. With no kept task the section SHALL
show an empty message that names the retention period.

#### Scenario: Rows grouped by day
- **GIVEN** today is 2026-12-20, `a` was deleted on 2026-12-20 and `b` and `c` on 2026-12-18
- **WHEN** the user opens "Recently deleted"
- **THEN** the day 2026-12-20 with `a` is shown above the day 2026-12-18 with `b` and `c`

#### Scenario: Row content
- **GIVEN** today is 2026-12-20, "Keep deleted tasks" is "30 days" and the task `Send invoice 📅 2026-12-21` of the red list `Work`, with two subtasks, was deleted on 2026-12-17
- **THEN** its row shows the title `Send invoice`, the date, `Work` in red, 2 subtasks and "27 days left", with the buttons "Restore" and "Delete forever"

#### Scenario: Menu button of a row
- **WHEN** the user clicks `⋯` on the row of `a`, or long-presses the row on a touch device
- **THEN** the menu offers "Restore", "Restore to list" and "Delete forever"

#### Scenario: Read-only rows
- **WHEN** the user clicks the title of a row
- **THEN** no detail drawer opens and the row has no checkbox

#### Scenario: Search
- **GIVEN** "Recently deleted" lists `Send invoice` and `Buy milk`
- **WHEN** the user types `milk` in the search box
- **THEN** only `Buy milk` is listed

#### Scenario: Empty section
- **GIVEN** no task is kept and "Keep deleted tasks" is "30 days"
- **THEN** the section says that deleted tasks appear here and are kept for 30 days

#### Scenario: List no longer exists
- **GIVEN** the task `a` was deleted from the list `Old`, which no longer exists
- **THEN** the row of `a` shows `Old` without a list color

### Requirement: Restoring a deleted task

"Restore" SHALL append the task with its subtasks and note at the end of the top-level tasks of the
list it was deleted from, remove its entry from the deleted tasks file and show a notice naming the
list. If that list was renamed since, "Restore" SHALL use it under its new name (see activity-log "Lists
renamed since"). If the list no longer exists, the plugin SHALL create it as "New list" does, under
its last known name, and say so in the notice. A subtask deleted on its own SHALL be appended as the last subtask of the first task of
that list with the parent's title, or as a top-level task if there is none. "Restore to list" SHALL
append the task as a top-level task to the chosen list instead. A restored task SHALL keep its
status, dates and fields as they were when it was deleted.

#### Scenario: Restore to the original list
- **GIVEN** `Send invoice` with a note and a subtask was deleted from the list `Work`
- **WHEN** the user clicks "Restore" on its row
- **THEN** the task with its note and subtask is the last top-level task of `Work.md`, the row is gone and the notice reads `Restored to "Work"`

#### Scenario: Original list no longer exists
- **GIVEN** `a` was deleted from the list `Old` and `Old` was deleted afterwards
- **WHEN** the user clicks "Restore" on the row of `a`
- **THEN** the list `Old` is created with `a` in it and the notice says that the list was created

#### Scenario: List renamed since
- **GIVEN** `a` was deleted from the list `Work`, which was then renamed to `Job`
- **WHEN** the user clicks "Restore" on the row of `a`
- **THEN** `a` is in `Job.md`, no list `Work` is created and the notice reads `Restored to "Job"`

#### Scenario: List renamed since and old name used again
- **GIVEN** `a` was deleted from the list `Work`, which was then renamed to `Job`, and a new list `Work` was created
- **WHEN** the user clicks "Restore" on the row of `a`
- **THEN** `a` is in `Job.md` and the new `Work.md` is unchanged

#### Scenario: Restore a subtask under its parent
- **GIVEN** the subtask `c` of `p` was deleted from the list `Work`, and `Work` still holds a task `p`
- **WHEN** the user restores `c`
- **THEN** `c` is the last subtask of `p`

#### Scenario: Parent no longer exists
- **GIVEN** the subtask `c` of `p` was deleted from the list `Work`, and `Work` no longer holds a task `p`
- **WHEN** the user restores `c`
- **THEN** `c` is the last top-level task of `Work`

#### Scenario: Restore to another list
- **GIVEN** `a` was deleted from the list `Work`
- **WHEN** the user chooses "Restore to list" → `Home` in the row's menu
- **THEN** `a` is appended to `Home.md` and the row is gone

#### Scenario: Completed task stays completed
- **GIVEN** the task `- [x] a 📅 2026-12-03 ✅ 2026-12-03` was deleted
- **WHEN** the user restores it
- **THEN** its line in the list file is `- [x] a 📅 2026-12-03 ✅ 2026-12-03`

### Requirement: Removing deleted tasks for good

"Delete forever" SHALL remove one entry from the deleted tasks file, and "Empty" in the header SHALL
remove all entries, each after a confirmation dialog that states the number of tasks. Both SHALL
show a notice and SHALL NOT be undoable. "Empty" SHALL only be offered while the file holds
entries.

#### Scenario: Delete forever
- **WHEN** the user clicks "Delete forever" on the row of `a` and confirms
- **THEN** the entry of `a` is removed from the deleted tasks file and the row is gone

#### Scenario: Cancel
- **WHEN** the user clicks "Delete forever" and cancels the dialog
- **THEN** the row stays

#### Scenario: Empty
- **GIVEN** "Recently deleted" lists 5 tasks
- **WHEN** the user clicks "Empty"
- **THEN** a dialog asks "Remove 5 deleted tasks for good?", and after confirming the section is empty and the deleted tasks file holds no entry

#### Scenario: Not undoable
- **WHEN** the user removes a deleted task for good and then presses Ctrl+Z
- **THEN** the task does not come back

#### Scenario: Empty also removes expired entries
- **GIVEN** the deleted tasks file holds one listed entry and two expired ones
- **WHEN** the user clicks "Empty" and confirms
- **THEN** the dialog names 1 task and the file holds no entry afterwards

### Requirement: Undoing deletions and restores

Undoing a deletion SHALL, besides restoring the list files, remove the entries that the deletion
added to the deleted tasks file, if they are still there. Restoring a deleted task SHALL be one
undo step labelled with the task's title; undoing it SHALL remove the task from the list again and
put its entry back with its original time of deletion.

#### Scenario: Undo a deletion
- **GIVEN** the user deleted the task `a`
- **WHEN** the user clicks "Undo"
- **THEN** `a` is back at its place in the list file and "Recently deleted" no longer lists it

#### Scenario: Undo a batch deletion
- **GIVEN** the user deleted three tasks with a batch action
- **WHEN** the user undoes once
- **THEN** all three are back in their lists and none is listed in "Recently deleted"

#### Scenario: Undo a restore
- **GIVEN** `a` was deleted on 2026-12-18 and the user restored it on 2026-12-20
- **WHEN** the user presses Ctrl+Z
- **THEN** `a` is removed from its list and listed in "Recently deleted" under 2026-12-18, and the notice reads `Undone: restore "a"`

#### Scenario: Undo after the entry was removed for good
- **GIVEN** the user deleted `a` and then removed it with "Delete forever"
- **WHEN** the user undoes the deletion
- **THEN** `a` is back in its list file and the deleted tasks file is unchanged

### Requirement: Deleted tasks file changed outside the plugin

The plugin SHALL read the deleted tasks file each time "Recently deleted" is shown and before each
change to it, so that changes made by the user, another device or a sync tool are shown and kept.
Text in the file that is not an entry in the described form SHALL be kept unchanged and SHALL NOT
be shown. A missing file SHALL mean that no task is kept. Changing the setting "Deleted tasks file"
SHALL NOT move or change the old file.

#### Scenario: Entry removed in the editor
- **GIVEN** the deleted tasks file is `Projects/Deleted.md` and lists `a` and `b`
- **WHEN** the user removes the entry of `a` in the Markdown editor and opens "Recently deleted"
- **THEN** only `b` is listed

#### Scenario: File deleted
- **WHEN** the user deletes the deleted tasks file and opens "Recently deleted"
- **THEN** the section is empty

#### Scenario: Other text is kept
- **GIVEN** the user wrote a paragraph between two entries of the deleted tasks file
- **WHEN** the user deletes another task in the plugin
- **THEN** the paragraph is still in the file, and "Recently deleted" does not show it

#### Scenario: Entry added by another device
- **GIVEN** a sync tool added an entry to the deleted tasks file while "All" was shown
- **WHEN** the user opens "Recently deleted"
- **THEN** the entry is listed

#### Scenario: Path changed
- **GIVEN** the default deleted tasks file holds two entries
- **WHEN** the user sets "Deleted tasks file" to `Projects/Deleted.md`
- **THEN** the default file is unchanged and "Recently deleted" is empty until a task is deleted
