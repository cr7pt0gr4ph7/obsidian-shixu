## ADDED Requirements

### Requirement: Logging changes

The plugin SHALL add an entry to the activity log for every change it makes to tasks and lists:
adding, editing, completing, failing, reopening, rescheduling, moving, reordering, resetting the
order, shelving, unshelving, pasting and deleting a task, changing its blockers, people waited for,
links and goals, recording focus time, "Fit my day", every batch action, automatic postponing,
restoring a deleted task, removing deleted tasks for good, creating, renaming and deleting a list, renaming, moving and deleting a folder of lists,
changing a list's goals, undo, and "Revert". It SHALL NOT matter how the change was made: from a menu, by
drag and drop, with the keyboard or through the plugin API. A batch action and one run of automatic
postponing SHALL each be one entry that lists the changed tasks. Of a selection moved to another list,
the entry SHALL NOT list tasks that were in that list already. A run of keyboard moves that is one undo
step SHALL be logged without repeating the same entry, and its undo SHALL be one entry. An entry SHALL record the time, the kind of change, the task's title and
list, and for a changed date, status or list the value before and after (for a date also the
postponed count before and after). Removing deleted tasks for good SHALL be logged with the number
of tasks only. Changes made outside the plugin, changes to settings, memos, goal notes, list
appearance, list order and favorites SHALL NOT be logged. With the setting "Keep activity log" set to "Off" nothing
SHALL be logged. A change SHALL succeed even if the log cannot be written.

#### Scenario: Completing a task
- **GIVEN** the open task `Send invoice` in the list `Work`
- **WHEN** the user completes it on 2026-12-20 at 14:02
- **THEN** "Activity" shows under 2026-12-20 the entry `14:02 Completed "Send invoice"` with the list `Work`

#### Scenario: Batch action
- **WHEN** the user selects twelve tasks and moves them to the list `Work` with the batch action "Move to"
- **THEN** "Activity" shows one entry `Moved 12 tasks to Work`, which can be expanded to the twelve tasks

#### Scenario: Automatic postponing
- **GIVEN** today is 2026-12-20 and four open tasks are dated 2026-12-18
- **WHEN** the user opens the Quiet Tasks view
- **THEN** "Activity" shows one entry `Auto-postponed 4 tasks to today`, and each of its tasks shows `2026-12-18 → 2026-12-20`

#### Scenario: Deleting a list
- **WHEN** the user deletes the list `Old` with 3 tasks
- **THEN** "Activity" shows the entry `Deleted list "Old" (3 tasks)`

#### Scenario: Undo is logged
- **GIVEN** the user completed `a`
- **WHEN** the user presses Ctrl+Z
- **THEN** "Activity" shows the entry `Undone: complete "a"` above the entry of the completion

#### Scenario: Every undoable change
- **GIVEN** a change to a task or list that the header's "Undo" can take back, such as a drop in the timeline, a paste, a new blocker or a status set through the plugin API
- **WHEN** the user makes the change, undoes it and opens "Activity"
- **THEN** it shows an entry that names the change, and above it the entry `Undone: …` with the same change

#### Scenario: Run of keyboard moves
- **GIVEN** the user moved `a` down twice in the list `Home` and then on into the list `Work` with the keyboard, as one undo step
- **WHEN** the user undoes the step
- **THEN** "Activity" shows, newest first, `Undone: reorder "a"`, `Moved "a" to Work` and `Reordered "a"`

#### Scenario: Emptying Recently deleted
- **WHEN** the user empties "Recently deleted" with 5 tasks
- **THEN** "Activity" shows the entry `Removed 5 deleted tasks for good`, without their titles

#### Scenario: Edit in the editor
- **WHEN** the user changes a task's date in the Markdown editor
- **THEN** no entry is added

#### Scenario: Logging is off
- **GIVEN** "Keep activity log" is "Off"
- **WHEN** the user completes a task
- **THEN** no entry is added

#### Scenario: Log cannot be written
- **GIVEN** the activity log file cannot be written
- **WHEN** the user completes a task
- **THEN** the task is completed in its list file

### Requirement: Activity log file

The log SHALL be kept in one Markdown file. Its path SHALL be the setting "Activity log file"; while
that setting is empty it SHALL be `activity-log.md` in the plugin's own folder inside Obsidian's
configuration folder. The file SHALL start with a level-1 heading and hold a level-2 heading per
day (`## 2026-12-20`), oldest day first, with one list item per entry in the order of the changes:
the local time, an English word for the kind of change, the task's title in double quotes and
inline fields for the list and the values before and after. The tasks of a batch action or of
automatic postponing SHALL be nested list items of their entry. The words in the file SHALL be the
same in every interface language; the section SHALL show the entries in the interface language.
The file SHALL NOT be a list or a memo when it lies in the task folder or the memo folder. Text in
the file that is not an entry SHALL be kept unchanged and SHALL NOT be shown.

#### Scenario: Default location
- **GIVEN** the setting "Activity log file" is empty and the vault's configuration folder is `.obsidian`
- **WHEN** the user completes a task
- **THEN** the entry is written to `.obsidian/plugins/quiet-tasks/activity-log.md`

#### Scenario: Line of a rescheduled task
- **GIVEN** the task `Send invoice 📅 2026-12-18` in the list `Work`
- **WHEN** the user moves it to 2026-12-21 on 2026-12-20 at 14:02
- **THEN** the file holds under `## 2026-12-20` the line `- 14:02 reschedule "Send invoice" [list:: Work] [from:: 2026-12-18] [to:: 2026-12-21] [postponed:: 0 → 3]`

#### Scenario: Lines of a batch action
- **WHEN** the user moves the tasks `a` and `b` from `Home` to `Work` with a batch action at 09:15
- **THEN** the file holds the line `- 09:15 move 2 tasks [to:: Work]` with the nested lines `- "a" [from:: Home]` and `- "b" [from:: Home]`

#### Scenario: Same file in another language
- **GIVEN** a device with a Chinese interface logged the completion of `a`
- **WHEN** a device with an English interface that shares the file shows "Activity"
- **THEN** the entry reads `Completed "a"`

#### Scenario: Log file in the task folder
- **GIVEN** the task folder is `Tasks` and the setting "Activity log file" is `Tasks/Log.md`
- **THEN** `Log` is not a list

#### Scenario: Other text is kept
- **GIVEN** the user wrote a paragraph under a day's heading in the log file
- **WHEN** the plugin logs another change
- **THEN** the paragraph is still in the file, and "Activity" does not show it

### Requirement: Log retention

The setting "Keep activity log" SHALL offer "7 days", "30 days" (the default), "90 days", "∞" and
"Off". Entries of days older than the chosen number of days SHALL no longer be shown, and SHALL be
removed from the file the next time the plugin writes it. With "∞" entries SHALL never expire. With
"Off" nothing SHALL be logged; entries already in the file SHALL stay shown until the user clears
the log.

#### Scenario: Old day expires
- **GIVEN** "Keep activity log" is "30 days" and the log holds entries of 2026-11-19
- **WHEN** the user opens "Activity" on 2026-12-20
- **THEN** no entry of 2026-11-19 is shown

#### Scenario: Removed with the next entry
- **GIVEN** "Keep activity log" is "7 days", today is 2026-12-20 and the file holds the day `## 2026-12-01`
- **WHEN** the user completes a task
- **THEN** the file no longer holds the day `## 2026-12-01`

#### Scenario: Kept forever
- **GIVEN** "Keep activity log" is "∞" and the log holds entries of 2025-01-10
- **WHEN** the user opens "Activity" on 2026-12-20
- **THEN** the entries of 2025-01-10 can be reached by scrolling

### Requirement: Activity section

The section "Activity" SHALL list the log's entries grouped by day, newest first. An entry SHALL
show its time, a sentence naming the change and the task, and the task's list with its color. An
entry for several tasks SHALL show their number and SHALL be collapsed; expanding it SHALL list its
tasks with their values before and after. The search box SHALL filter entries by their text and by
the titles of their tasks. The section SHALL be read from the file each time it is shown. With no
entries it SHALL show an empty message.

#### Scenario: Newest first
- **GIVEN** the user completed `a` at 09:00 and `b` at 10:00 on 2026-12-20 and `c` on 2026-12-19
- **THEN** "Activity" shows 2026-12-20 with `b` above `a`, then 2026-12-19 with `c`

#### Scenario: Expand a batch entry
- **GIVEN** the entry `Moved 12 tasks to Work`
- **WHEN** the user clicks it
- **THEN** the twelve tasks are listed, each with the list it came from

#### Scenario: Search
- **GIVEN** the log holds `Completed "Send invoice"` and a batch entry that includes the task `Invoice Kim`
- **WHEN** the user types `invoice` in the search box
- **THEN** both entries are shown

#### Scenario: Empty log
- **GIVEN** the log holds no entry
- **THEN** the section says that changes made in the plugin appear here

#### Scenario: Entry logged by another device
- **GIVEN** a sync tool added an entry to the log file while "All" was shown
- **WHEN** the user opens "Activity"
- **THEN** the entry is listed

### Requirement: Views of Activity

"Activity" SHALL have two views: "Changes", the entries of the log, and "Recently deleted", the kept tasks (see
recently-deleted "Recently deleted section"). A switch of two buttons, "Changes" and "Recently deleted", SHALL be the
first control after the section's title, with the shown view marked; on phones the `⋯` menu SHALL offer the two instead,
under the heading "View mode" and with the check mark on the shown one. The title SHALL read "Activity" in both.
Each button of the switch SHALL have a tooltip that says what its view shows. The one of "Recently deleted" SHALL name the
period that "Keep deleted tasks" sets, say that the tasks can be restored and name that setting; with the setting "Off" it
SHALL say that tasks deleted from now on are not kept.
The "Activity" button of the sidebar SHALL open "Changes"; the commands "Open activity" and "Open recently deleted" SHALL each
open their view. Each view SHALL have a search of its own, which is cleared when the view is left.

#### Scenario: Switch to Recently deleted
- **GIVEN** the log holds an entry and one deleted task is kept
- **WHEN** the user opens "Activity"
- **THEN** the entry is listed and "Changes" is marked in the header
- **WHEN** the user clicks "Recently deleted" in the header
- **THEN** the deleted task is listed instead, the title still reads "Activity" and the "Activity" button of the sidebar stays marked active

#### Scenario: Tooltips of the switch
- **GIVEN** "Keep deleted tasks" is "30 days"
- **WHEN** the user points at "Recently deleted" in the header of "Activity"
- **THEN** its tooltip names tasks deleted within the last 30 days, restoring them and the setting "Keep deleted tasks"
- **WHEN** the user sets "Keep deleted tasks" to "7 days"
- **THEN** the tooltip names 7 days

#### Scenario: Opens with the changes
- **GIVEN** the user switched "Activity" to "Recently deleted" and then opened "All"
- **WHEN** the user clicks the "Activity" button of the sidebar
- **THEN** "Changes" is shown

#### Scenario: Search per view
- **GIVEN** the user searched in "Changes"
- **WHEN** the user switches to "Recently deleted"
- **THEN** the search box is empty and all kept tasks are listed

### Requirement: Opening a task from the log

Clicking the title of a task in an entry SHALL open that task in the detail drawer if the list the
entry names (for a move: the target list) holds a task with that title; with several such tasks
the first SHALL be opened. Otherwise a notice SHALL say that the task was not found. The entry of a
deleted task SHALL open "Recently deleted" instead, and the entry of a created or renamed list SHALL
open that list if it exists.

#### Scenario: Open a task
- **GIVEN** the entry `Rescheduled "Send invoice"` and a task `Send invoice` in the list `Work`
- **WHEN** the user clicks the title in the entry
- **THEN** the detail drawer shows `Send invoice`

#### Scenario: Task renamed since
- **GIVEN** the entry `Completed "a"` and `a` was renamed to `b` afterwards
- **WHEN** the user clicks the title in the entry
- **THEN** a notice says that the task was not found

#### Scenario: Deleted task
- **WHEN** the user clicks the title in the entry `Deleted "a"`
- **THEN** "Recently deleted" is shown

### Requirement: Reverting a logged change

Entries for a changed date (rescheduling, postponing, automatic postponing and the batch actions
"Today" and "Tomorrow"), a changed status (completing, failing, reopening and the batch action
"Complete"; not for a repeating task that got a next occurrence) and a changed list (moving and the
batch action "Move to") SHALL offer "Revert", also after a restart. "Revert" SHALL set the date
together with the postponed count (and the start date, if it moved with the date), the status or the list of each task of the entry back to the
logged value before the change. A task SHALL only be changed if the list named by the entry (see "Lists renamed since") holds a
task with the logged title that still has the logged value after the change; other tasks SHALL be
left as they are. The notice SHALL state how many tasks were reverted and how many were not found
or changed since. A revert SHALL be one undo step and SHALL be logged as an entry of its own. Other
entries SHALL NOT offer "Revert".

#### Scenario: Revert a reschedule after a restart
- **GIVEN** the user moved `Send invoice` from 2026-12-18 to 2026-12-21 and restarted Obsidian
- **WHEN** the user clicks "Revert" on the entry
- **THEN** the task's line has `📅 2026-12-18` and its previous postponed count again, and the notice reads "Reverted 1 task"

#### Scenario: Revert a batch move
- **GIVEN** the entry `Moved 12 tasks to Work`
- **WHEN** the user clicks "Revert"
- **THEN** each of the twelve tasks is appended to the list it came from and removed from `Work`

#### Scenario: Task changed since
- **GIVEN** the entry `Rescheduled "a"` from 2026-12-18 to 2026-12-21, and `a` was moved to 2026-12-24 afterwards
- **WHEN** the user clicks "Revert"
- **THEN** `a` keeps 2026-12-24 and the notice says that 1 task was changed since

#### Scenario: Some tasks of a batch are gone
- **GIVEN** an entry for four tasks moved to tomorrow, one of which was deleted afterwards
- **WHEN** the user clicks "Revert"
- **THEN** three tasks get their previous dates and the notice reads "Reverted 3 tasks, 1 not found or changed since"

#### Scenario: One of two tasks is gone
- **GIVEN** an entry for two tasks moved to `Work`, one of which was deleted afterwards
- **WHEN** the user clicks "Revert"
- **THEN** the notice reads "Reverted 1 task, 1 not found or changed since"

#### Scenario: Revert a multi-day task
- **GIVEN** the user dragged `a 🛫 2026-12-10 📅 2026-12-12` in the timeline to 2026-12-22
- **WHEN** the user clicks "Revert" on the entry
- **THEN** the task's line has `🛫 2026-12-10 📅 2026-12-12` again and no postponed count

#### Scenario: Revert a completion
- **GIVEN** the entry `Completed "a"` and `a` is still completed
- **WHEN** the user clicks "Revert"
- **THEN** `a` is open again and has no completion date

#### Scenario: Completed repeating task
- **GIVEN** the user completed a repeating task, which got its next occurrence
- **THEN** the entry offers no "Revert"

#### Scenario: Revert is undoable and logged
- **GIVEN** the user reverted the entry `Rescheduled "a"`
- **THEN** "Activity" shows the entry `Reverted: reschedule "a"` and the header shows "Undo"

#### Scenario: Entries without Revert
- **THEN** the entries `Added "a"`, `Edited "a"`, `Deleted "a"` and `Deleted list "Old" (3 tasks)` offer no "Revert"

### Requirement: Lists renamed since

Entries SHALL keep the names their lists had when they were logged. "Revert" SHALL look for the entry's
tasks in the list that name belongs to now: it SHALL follow the renames of the list and of its folders logged after the entry, also
several in a row, and for a changed list on both sides of the move. A list that was deleted SHALL NOT be
followed further, unless the deletion was undone; then also to another name it came back under. If no
list has the followed name, the list that has the logged name SHALL be used. Renames made outside the
plugin, or while the log was off or since cleared from it, SHALL NOT be followed.

#### Scenario: Revert after the list was renamed
- **GIVEN** the entry `Rescheduled "a"` of the list `Work`, which was then renamed to `Job` and to `Office`
- **WHEN** the user clicks "Revert"
- **THEN** `a` in `Office` has its previous date, and the entry still names `Work`

#### Scenario: Folder renamed
- **GIVEN** the user deleted `a` from the list `Work/Plan` and renamed the folder `Work` to `Job`
- **WHEN** the user restores `a` in "Recently deleted"
- **THEN** `a` is in the list `Job/Plan`

#### Scenario: Folder deleted and brought back
- **GIVEN** the user deleted `a` from the list `Work/Plan`, deleted the folder `Work`, created a new list `Work/Plan` and undid the deletion of the folder
- **WHEN** the user restores `a` in "Recently deleted"
- **THEN** `a` is in `Work/Plan 2`, the list it was deleted from

#### Scenario: Revert a move between renamed lists
- **GIVEN** the user moved `a` from `Home` to `Work`, then renamed `Home` to `Family` and `Work` to `Job`
- **WHEN** the user clicks "Revert" on the move
- **THEN** `a` is in `Family` and no longer in `Job`

#### Scenario: Old name used again
- **GIVEN** the user completed `a` in `Work`, renamed `Work` to `Job` and created a new list `Work` in which a task `a` was completed as well
- **WHEN** the user clicks "Revert" on the first entry
- **THEN** `a` in `Job` is open again and `a` in the new `Work` stays completed
- **WHEN** the user clicks "Revert" on the entry of the new list
- **THEN** `a` in the new `Work` is open again

#### Scenario: Renamed list deleted
- **GIVEN** the user completed `a` in `Work`, renamed `Work` to `Job` and deleted `Job`
- **WHEN** the user clicks "Revert" on the completion
- **THEN** the notice says that 1 task was not found, and no list is changed

### Requirement: Reverting automatic postponing

"Revert" on an entry of automatic postponing SHALL first ask whether to turn off the setting
"Move overdue tasks to today", because the plugin would otherwise postpone the tasks again the next
time the view opens. After confirming, the plugin SHALL turn the setting off and revert the entry;
after cancelling, nothing SHALL change.

#### Scenario: Confirm
- **GIVEN** the entry `Auto-postponed 4 tasks to today` of 2026-12-20, whose tasks were dated 2026-12-18
- **WHEN** the user clicks "Revert" and confirms the dialog
- **THEN** "Move overdue tasks to today" is off, the four tasks are dated 2026-12-18 with their previous postponed counts, and they are shown as overdue

#### Scenario: Cancel
- **WHEN** the user clicks "Revert" on an entry of automatic postponing and cancels the dialog
- **THEN** the setting and the tasks are unchanged

### Requirement: Clearing the log

"Clear log" in the header SHALL remove all entries from the activity log file after a confirmation
dialog, and SHALL only be offered while the file holds entries. It SHALL NOT be undoable. On phones
it SHALL be in the `⋯` menu.

#### Scenario: Clear
- **WHEN** the user clicks "Clear log" and confirms
- **THEN** "Activity" is empty and the log file holds no entry

#### Scenario: Cancel
- **WHEN** the user clicks "Clear log" and cancels the dialog
- **THEN** the entries stay

#### Scenario: Clear on a phone
- **GIVEN** "Activity" is shown on a phone and the log holds entries
- **WHEN** the user opens `⋯`
- **THEN** the menu offers "Clear log"
