# what-now Specification

## Purpose

Defines the "What now?" screen: a layer over the Quiet Tasks view that suggests one task to do now with the reasons it was picked, the rules that order today's candidates, the buttons to complete, skip or open it, the time and context chips, the empty states, and the keys and phone layout of the screen.

## Requirements

### Requirement: Opening What now

The plugin SHALL show the "What now?" screen when the user clicks the "What now?" button of the
header, presses `W` (see main-view "Keyboard shortcuts"), chooses "What now?" in the phone layout's
`⋯` menu (see mobile "Mobile overflow menu") or runs the command "What now?", which SHALL be
available everywhere in Obsidian and SHALL open the Quiet Tasks view first, like the commands that open a
section. Opening the screen SHALL save the detail drawer's pending edits and close the drawer. It
SHALL NOT change the shown section, the filters, the selection or batch mode. With no lists loaded
yet, the screen SHALL be shown once they are.

#### Scenario: Header button
- **GIVEN** "My week" is shown
- **WHEN** the user clicks "What now?" in the header
- **THEN** the "What now?" screen is shown

#### Scenario: Command from a note
- **GIVEN** a note is the active tab and the Quiet Tasks view is closed
- **WHEN** the user runs "Quiet Tasks: What now?"
- **THEN** the Quiet Tasks view opens and shows the "What now?" screen

#### Scenario: Pending edits are saved
- **GIVEN** the user typed `call back` into the note of a task in the detail drawer
- **WHEN** the user presses the hotkey bound to "What now?"
- **THEN** the note is saved, the drawer closes and the "What now?" screen is shown

#### Scenario: Board state is kept
- **GIVEN** "All" is shown with the search `invoice` and batch mode on with two tasks ticked
- **WHEN** the user opens the "What now?" screen and closes it again
- **THEN** "All" is shown with the search `invoice` and the same two tasks ticked

### Requirement: What now screen

The screen SHALL cover the whole Quiet Tasks view: the sidebar, the header, the focus chip, the board and
the batch bar SHALL NOT be visible, and no count of tasks SHALL be shown. It SHALL show one
suggested task (see "Suggested task") with its title, the line that says why it was picked (see
"Why line"), its time as on a row (see task-rows "Time on rows") if it has any, its note and its
subtasks (see "Subtasks on the screen"); below them the buttons "Done", "Not now", "Later today" and
"Open", the "Start focus" button (see "Focus from the screen") and a `⋯` button that opens the task
menu a row of that task has in "My day" (see task-rows "Task menu"); above them the hint chips (see
"Time hint" and "Context chips"); and a "Close" button. The title and the note SHALL be shown as on
a row and in the drawer, with working links, and SHALL NOT be editable on the screen. A long note
or subtask list SHALL scroll while the buttons stay visible.

#### Scenario: One task and nothing else
- **GIVEN** today is 2026-12-22 and today's open tasks are `- [ ] Report 📅 2026-12-22 [important::yes]` and `- [ ] Tidy desk 📅 2026-12-22`
- **WHEN** the user opens the "What now?" screen
- **THEN** the screen shows `Report` with the line "Important", the buttons "Done", "Not now", "Later today", "Open", "Start focus", `⋯` and "Close", and neither the sidebar, the header, `Tidy desk` nor any number of tasks

#### Scenario: Note and time
- **GIVEN** the suggested task is `- [ ] Report 📅 2026-12-22 [estimate::2h] [spent::30m]` with the note `  > see [[Q4 figures]]`
- **THEN** the screen shows `30m / 2h` and the note with a link to `Q4 figures`

#### Scenario: Task menu
- **WHEN** the user clicks `⋯` on the screen
- **THEN** the task menu of the suggested task opens, with "Move to tomorrow" and "Move to shelf" among its entries

#### Scenario: Long note
- **GIVEN** the suggested task has a note of 80 lines
- **WHEN** the user scrolls the note
- **THEN** "Done", "Not now", "Later today" and "Open" stay visible

### Requirement: Candidate tasks

The candidates for a suggestion SHALL be the open top-level tasks that appear on today (see
planning-boards "Tasks on a day": dated today, overdue, multi-day tasks that span today and
deadline-only tasks due today or earlier), and the open top-level tasks whose deadline is today or
earlier whatever their date. Of these the plugin SHALL leave out: shelved tasks, day-off tasks (see
planning-boards "Days off"), tasks that are not actionable (blocked or waiting; see
task-dependencies "Actionable tasks"), tasks outside the chosen context (see contexts "Chosen
context narrows every board"), tasks skipped with "Not now" or "Later today" (see "Not now" and
"Later today") and, while a time hint is chosen, tasks that are too long for it (see "Time hint").
The search, the tag, list and goal filters, the quick filters and "Hide completed" SHALL NOT change
the candidates. Subtasks SHALL NOT be candidates.

#### Scenario: Only today's tasks
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] a 📅 2026-12-22`, `- [ ] b 📅 2026-12-23` and `- [ ] c`
- **THEN** `a` is the only candidate

#### Scenario: Overdue and multi-day tasks
- **GIVEN** today is 2026-12-22, auto-postpone is off, and the open tasks `- [ ] a 📅 2026-12-19` and `- [ ] b 🛫 2026-12-21 📅 2026-12-23`
- **THEN** `a` and `b` are candidates

#### Scenario: Deadline today with a later date
- **GIVEN** today is 2026-12-22 and the open task `- [ ] a 📅 2026-12-24 🗓️ 2026-12-22`
- **THEN** `a` is a candidate

#### Scenario: Shelved, blocked and waiting tasks
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] a 📅 2026-12-22 [shelved::yes]`, `- [ ] b 📅 2026-12-22 [waiting::Alice] [since::2026-12-20]`, `- [ ] c 📅 2026-12-22 [blockedBy::[[Work#^abc123]]]` whose blocker is open, and `- [ ] d 📅 2026-12-22`
- **THEN** `d` is the only candidate

#### Scenario: Chosen context
- **GIVEN** today is 2026-12-22, the context `Work` with the tag `work` is chosen, and the open tasks `- [ ] a #work 📅 2026-12-22` and `- [ ] b #home 📅 2026-12-22`
- **THEN** `a` is the only candidate

#### Scenario: Board filters do not count
- **GIVEN** today is 2026-12-22, the open task `- [ ] a 📅 2026-12-22` and the search `invoice` in "All"
- **WHEN** the user opens the "What now?" screen
- **THEN** `a` is suggested

#### Scenario: Subtasks are not suggested
- **GIVEN** today is 2026-12-22 and the task `- [ ] p` without a date with the subtask `  - [ ] s 📅 2026-12-22`
- **THEN** there is no candidate

### Requirement: Suggested task

The plugin SHALL suggest the first candidate in this order, where each rule decides only between
tasks the rules before it leave equal:

1. the task of the running or paused focus session;
2. with the setting "Manual order" set to "Always first" (see settings "What now settings"):
   tasks with `[order::N]` before those without, lowest number first;
3. while a time hint is chosen: tasks whose length is known before tasks of unknown length;
4. tasks with a time (`⏰`) that is at most 30 minutes ahead or has passed, earliest first;
5. tasks whose deadline is tomorrow or earlier, earliest deadline first;
6. priority: important and urgent, then important, then urgent, then neither;
7. the higher postponed count;
8. a multi-day task on its last day before one that has days left;
9. with "Manual order" set to "Only as a tie-breaker": tasks with `[order::N]` before those
   without, lowest number first;
10. the earlier time, tasks without a time last;
11. the order of the lists in the sidebar, then the position in the list file.

The order SHALL NOT depend on the sort mode (see main-view "Sort mode"), and no weights, scores or
history of earlier choices SHALL be used. The suggestion SHALL follow changes to the tasks, the
chosen context, the settings and the time of day while the screen is open, except that a task being
shown SHALL stay until the user acts on it or it stops being a candidate.

#### Scenario: A timed task comes before an important one
- **GIVEN** today is 2026-12-22, it is 14:10, and the open tasks `- [ ] Call bank 📅 2026-12-22 ⏰ 14:30` and `- [ ] Report 📅 2026-12-22 [important::yes]`
- **THEN** `Call bank` is suggested

#### Scenario: A time later today does not count yet
- **GIVEN** today is 2026-12-22, it is 14:10, and the open tasks `- [ ] Dinner 📅 2026-12-22 ⏰ 19:00` and `- [ ] Report 📅 2026-12-22 [important::yes]`
- **THEN** `Report` is suggested

#### Scenario: Deadline before priority
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] Taxes 📅 2026-12-22 🗓️ 2026-12-23` and `- [ ] Report 📅 2026-12-22 [important::yes]`
- **THEN** `Taxes` is suggested

#### Scenario: Priority as in Priority first
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] a 📅 2026-12-22 [urgent::yes]`, `- [ ] b 📅 2026-12-22 [important::yes]` and `- [ ] c 📅 2026-12-22 [important::yes] [urgent::yes]`
- **THEN** `c` is suggested, then `b`, then `a`

#### Scenario: More postponed days first
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] Slides 📅 2026-12-22 [important::yes]` and `- [ ] Report 📅 2026-12-22 [important::yes] [postponed::3]`
- **THEN** `Report` is suggested

#### Scenario: Last day of a multi-day task
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] Tidy desk 📅 2026-12-22`, `- [ ] Taxes 🛫 2026-12-20 📅 2026-12-22` and `- [ ] Trip 🛫 2026-12-21 📅 2026-12-24`
- **THEN** `Taxes` is suggested, then `Tidy desk`, then `Trip`

#### Scenario: Manual order as a tie-breaker
- **GIVEN** today is 2026-12-22, "Manual order" is "Only as a tie-breaker", and the open tasks `- [ ] a 📅 2026-12-22 [order::1]`, `- [ ] b 📅 2026-12-22 [order::2]` and `- [ ] c 📅 2026-12-22 [important::yes] [order::3]`
- **THEN** `c` is suggested, then `a`, then `b`

#### Scenario: Manual order always first
- **GIVEN** the same tasks and "Manual order" is "Always first"
- **THEN** `a` is suggested, then `b`, then `c`

#### Scenario: The focused task first
- **GIVEN** today is 2026-12-22, a focus session runs on `- [ ] Tidy desk 📅 2026-12-22`, and `- [ ] Report 📅 2026-12-22 [important::yes] [urgent::yes]` is open
- **THEN** `Tidy desk` is suggested

#### Scenario: Sort mode does not matter
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] a 📅 2026-12-22 ⏰ 08:00` and `- [ ] b 📅 2026-12-22 [important::yes]`, at 07:00
- **WHEN** the sort mode is "Date first", "Priority first" or "Manual"
- **THEN** `b` is suggested

#### Scenario: The shown task stays
- **GIVEN** `Tidy desk` is shown on the screen at 14:25 and `- [ ] Call bank 📅 2026-12-22 ⏰ 15:00` is open
- **WHEN** it becomes 14:30
- **THEN** the screen still shows `Tidy desk`, and `Call bank` is suggested after "Not now"

### Requirement: Why line

Below the title the screen SHALL say why the task was picked: at most three reasons, joined by
" · ", in this order of precedence: "You are focusing on this"; "First in your order" (rule 2 or 9
decided and the task has the lowest order number of the candidates); "Starts at HH:MM" or, for a
passed time, "Planned for HH:MM"; "Due today", "Due tomorrow" or "N days past its deadline";
"Important and urgent", "Important" or "Urgent"; "N days overdue" for a task dated before today;
"Postponed N days" ("Postponed 1 day"); "Last day of <range>" or "Day K of N" for a multi-day task,
with the range as in its badge (see planning-boards "Multi-day progress badge"); "Fits <hint>"
while a time hint is chosen and the task's length is known; "Repeats <rule>" for a repeating task.
A task with none of these SHALL read "Planned for today". The postponed count SHALL be named in
days, as it is counted (see task-operations "Postponed counter").

#### Scenario: Several reasons
- **GIVEN** today is 2026-12-22 and the suggested task is `- [ ] Report 📅 2026-12-22 [important::yes] [postponed::3]`
- **THEN** the line reads "Important · Postponed 3 days"

#### Scenario: Timed task
- **GIVEN** it is 14:10 and the suggested task is `- [ ] Call bank 📅 2026-12-22 ⏰ 14:30`
- **THEN** the line reads "Starts at 14:30"
- **WHEN** the screen is opened at 15:00 instead
- **THEN** the line reads "Planned for 14:30"

#### Scenario: Multi-day task
- **GIVEN** today is 2026-12-22 and the suggested task is `- [ ] Taxes 🛫 2026-12-20 📅 2026-12-22`
- **THEN** the line reads "Last day of 12/20~12/22"

#### Scenario: At most three reasons
- **GIVEN** today is 2026-12-22, it is 09:20, and the suggested task is `- [ ] Review 📅 2026-12-22 ⏰ 09:00 🗓️ 2026-12-22 🔁 every week [important::yes] [postponed::2]`
- **THEN** the line reads "Planned for 09:00 · Due today · Important"

#### Scenario: No special reason
- **GIVEN** today is 2026-12-22 and the suggested task is `- [ ] Tidy desk 📅 2026-12-22`
- **THEN** the line reads "Planned for today"

### Requirement: Done

"Done" SHALL complete the suggested task exactly as its circle does (completion date, next
occurrence of a repeating task, the focus session's time, the notice for unblocked tasks), as one
undo step. The screen SHALL then show "Done. Another?" with the buttons "Next", which shows the next
suggestion, "That's enough", which closes the screen, and "Undo", which reopens the task and shows
it again. It SHALL NOT show the next suggestion by itself.

#### Scenario: Complete and pause
- **GIVEN** today is 2026-12-22 and `- [ ] Report 📅 2026-12-22 [important::yes]` is suggested, with `- [ ] Tidy desk 📅 2026-12-22` also open
- **WHEN** the user clicks "Done"
- **THEN** the line becomes `- [x] Report 📅 2026-12-22 [important::yes] ✅ 2026-12-22` and the screen shows "Done. Another?" with "Next", "That's enough" and "Undo"
- **WHEN** the user clicks "Next"
- **THEN** `Tidy desk` is suggested

#### Scenario: Undo
- **GIVEN** the user just completed `Report` with "Done"
- **WHEN** the user clicks "Undo" or presses Ctrl+Z
- **THEN** `Report` is open again and shown on the screen

#### Scenario: Repeating task
- **GIVEN** today is 2026-12-22 and `- [ ] Review 📅 2026-12-22 🔁 every week` is suggested
- **WHEN** the user clicks "Done"
- **THEN** the list contains the completed task followed by `- [ ] Review 📅 2026-12-29 🔁 every week`, and the copy is not suggested today

#### Scenario: That's enough
- **WHEN** the user clicks "That's enough" after "Done"
- **THEN** the screen closes and the board shown before is shown again

### Requirement: Not now

"Not now" SHALL show the next suggestion and SHALL keep the task out of the suggestions for the rest
of today. It SHALL NOT change the task or any list file, SHALL NOT add to the postponed count and
SHALL NOT be an undo step. The task SHALL stay on every board as it was.

#### Scenario: Skip a task
- **GIVEN** today is 2026-12-22 and `- [ ] Report 📅 2026-12-22 [important::yes]` is suggested, with `- [ ] Tidy desk 📅 2026-12-22` also open
- **WHEN** the user clicks "Not now"
- **THEN** `Tidy desk` is suggested, the line of `Report` is unchanged and `Report` is still shown on today's card in "My day"

#### Scenario: Skipped for the day
- **GIVEN** the user skipped `Report` with "Not now" at 10:00
- **WHEN** the user opens the "What now?" screen at 16:00 the same day
- **THEN** `Report` is not suggested

#### Scenario: Back the next day
- **GIVEN** the user skipped `Report` with "Not now" on 2026-12-22 and auto-postpone is on
- **WHEN** the user opens the "What now?" screen on 2026-12-23
- **THEN** `Report` can be suggested again

### Requirement: Later today

"Later today" SHALL show the next suggestion and SHALL keep the task out of the suggestions for two
hours, after which it is a candidate again. Like "Not now" it SHALL change no task and no list file.

#### Scenario: Back after two hours
- **GIVEN** the user chose "Later today" for `Report` at 10:00
- **WHEN** the user opens the "What now?" screen at 11:30
- **THEN** `Report` is not suggested
- **WHEN** the user opens it at 12:05
- **THEN** `Report` can be suggested again

### Requirement: Skips are remembered

The tasks skipped with "Not now" and "Later today" SHALL be saved with the plugin's settings, so
they are kept when the view closes and Obsidian restarts, and reach other devices with the settings
file. The plugin SHALL forget all skips when the day changes. A skipped task SHALL be recognized by
its block id if it has one, otherwise by its list, title, date and created date; the plugin SHALL
NOT write a block id for a skip. A task that no longer matches (renamed or given another date)
SHALL count as not skipped.

#### Scenario: Kept after a restart
- **GIVEN** the user skipped `Report` with "Not now"
- **WHEN** Obsidian restarts on the same day
- **THEN** `Report` is not suggested

#### Scenario: Forgotten on a new day
- **GIVEN** skips were saved on 2026-12-22
- **WHEN** the date changes to 2026-12-23
- **THEN** no skip is saved any more

#### Scenario: Renamed task
- **GIVEN** the user skipped `- [ ] Report 📅 2026-12-22`, which has no block id
- **WHEN** the user renames it to `Annual report`
- **THEN** `Annual report` can be suggested again

#### Scenario: No block id is written
- **WHEN** the user skips a task without a block id
- **THEN** its line is unchanged

### Requirement: Subtasks on the screen

The screen SHALL suggest top-level tasks only and SHALL list the suggested task's open subtasks in
their order, each with a checkbox that completes or reopens it as in the drawer; completed subtasks
SHALL be behind a "Completed subtasks (n)" toggle. The first open subtask that is actionable SHALL
be marked "Next step". "Done" SHALL complete the top-level task, as its circle does.

#### Scenario: Next step
- **GIVEN** the suggested task `Paint the hall` has the subtasks `- [x] Buy paint`, `- [ ] Tape edges` and `- [ ] Paint wall`
- **THEN** the screen lists `Tape edges`, marked "Next step", and `Paint wall`, and "Completed subtasks (1)"
- **WHEN** the user ticks `Tape edges`
- **THEN** `Tape edges` is completed, `Paint wall` is marked "Next step" and `Paint the hall` is still suggested

### Requirement: Focus from the screen

For a suggested task without a focus session the screen SHALL show "Start focus", which starts a
session on the task as focus-timer "Starting focus" describes; the key `F` SHALL do the same. While
a session or break exists the screen SHALL show, in place of that button, the timer's time and the
buttons the focus chip has (see main-view "Focus chip in the header"), also when the session
belongs to another task, whose title SHALL then be shown with the time. Only the time SHALL change
every second. Starting focus SHALL keep the screen open.

#### Scenario: Start focus
- **GIVEN** `Report` is suggested and no session runs
- **WHEN** the user clicks "Start focus"
- **THEN** a session starts on `Report`, and the screen shows its time with "Pause" and "Stop"

#### Scenario: Done ends the session
- **GIVEN** a session runs on the suggested task
- **WHEN** the user clicks "Done"
- **THEN** the task is completed and the session's time is recorded with it, as one undo step

### Requirement: Time hint

The screen SHALL offer the chips "15 min", "1 hour" and "An afternoon" (240 minutes); clicking one
SHALL choose it and clicking the chosen one SHALL clear it. No chip SHALL be chosen when the screen
opens, unless it was opened with a hint from the menu of the "What now?" button (see main-view
"Header button menus"). A task's length SHALL be its estimate as shown on its row (see task-rows "Time on rows") less
the time spent, but at least 5 minutes; without an estimate, it SHALL be unknown, whatever tags the task has. While a hint is chosen, tasks
longer than it SHALL NOT be candidates and tasks of unknown length SHALL come after those known to
fit (see "Suggested task"). Choosing a hint SHALL re-pick the suggestion at once.

#### Scenario: Too long for the hint
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] Report 📅 2026-12-22 [important::yes] [estimate::2h]` and `- [ ] Call bank 📅 2026-12-22 [estimate::10m]`
- **WHEN** the user chooses "15 min"
- **THEN** `Call bank` is suggested with "Fits 15 min" in its line, and `Report` is not suggested until the hint is cleared

#### Scenario: Unknown length after known
- **GIVEN** today is 2026-12-22, "15 min" is chosen, and the open tasks `- [ ] Slides 📅 2026-12-22 [important::yes]` and `- [ ] Call bank 📅 2026-12-22 [estimate::10m]`
- **THEN** `Call bank` is suggested, then `Slides`

#### Scenario: Tags are no length
- **GIVEN** today is 2026-12-22, "15 min" is chosen, and the open tasks `- [ ] Water plants #5min 📅 2026-12-22 [important::yes]` and `- [ ] Call bank 📅 2026-12-22 [estimate::10m]`
- **THEN** `Call bank` is suggested, then `Water plants`, whose length is unknown

#### Scenario: Remaining time
- **GIVEN** `- [ ] Report 📅 2026-12-22 [estimate::2h] [spent::1h15m]` and the hint "1 hour"
- **THEN** `Report` fits

#### Scenario: Not kept
- **GIVEN** the user chose "15 min" and closed the screen
- **WHEN** the user opens the screen again
- **THEN** no time hint is chosen

### Requirement: Context chips

While at least one context exists, the screen SHALL show one chip per context in the order of "My
contexts", without "Unassigned" unless it is chosen or hidden. A chip SHALL choose only that context, like a click on
its sidebar entry (see contexts "Choosing a context"): the chips of chosen contexts are shown active and those of hidden
ones in red with a `-` before the name, clicking such a chip takes it out of the choice, and the choice stays after the screen closes. Without contexts no context
chip SHALL be shown.

#### Scenario: Choose a context on the screen
- **GIVEN** the contexts `Work` (`#work`) and `Home` (`#home`), and today's open tasks `- [ ] a #work 📅 2026-12-22 [important::yes]` and `- [ ] b #home 📅 2026-12-22`
- **WHEN** the user clicks the chip `Home` on the screen
- **THEN** `b` is suggested and `Home` is chosen in the sidebar after the screen closes

#### Scenario: Chosen context is shown
- **GIVEN** `Work` is chosen in the sidebar
- **WHEN** the user opens the "What now?" screen
- **THEN** the chip `Work` is active

#### Scenario: Hidden context is shown
- **GIVEN** `Work` is hidden in the sidebar
- **WHEN** the user opens the "What now?" screen
- **THEN** the chip reads `-Work` in red, and no task tagged `#work` is suggested
- **WHEN** the user clicks the chip
- **THEN** no context is chosen or hidden

### Requirement: Nothing to suggest

Without a candidate the screen SHALL say why, by the first that applies, and offer a way on:
"Nothing fits <hint>." with "Any length", which clears the time hint, while tasks are left out only
for their length; "Nothing left in <context> today." with "All contexts", which clears the chosen
context, while other contexts have candidates; "You skipped everything that is left today." with
"Start over", which forgets today's skips; "Everything left today is blocked or waiting." while
open tasks of today are left out only for that; otherwise "Nothing left for today." Each of them
SHALL also offer "Pull something from Unscheduled" while an unscheduled task can be suggested (see
"Suggestions from Unscheduled"), and "Close".

#### Scenario: Nothing left
- **GIVEN** today is 2026-12-22, every task of today is completed and `- [ ] Read book` has no date
- **WHEN** the user opens the "What now?" screen
- **THEN** it shows "Nothing left for today." with "Pull something from Unscheduled" and "Close"

#### Scenario: Everything skipped
- **GIVEN** the user skipped all of today's open tasks with "Not now"
- **THEN** the screen shows "You skipped everything that is left today." with "Start over"
- **WHEN** the user clicks "Start over"
- **THEN** the first of today's tasks is suggested again

#### Scenario: Only blocked tasks left
- **GIVEN** today's only open task waits for `Alice`
- **THEN** the screen shows "Everything left today is blocked or waiting."

#### Scenario: Nothing fits
- **GIVEN** "15 min" is chosen and today's only open task has `[estimate::2h]`
- **THEN** the screen shows "Nothing fits 15 min." with "Any length"

#### Scenario: Empty context
- **GIVEN** `Work` is chosen, no task of today belongs to it and `- [ ] b #home 📅 2026-12-22` is open
- **THEN** the screen shows "Nothing left in Work today." with "All contexts"

### Requirement: Suggestions from Unscheduled

"Pull something from Unscheduled" SHALL suggest the open top-level unscheduled tasks (see
unscheduled-board "Unscheduled board") that are actionable, not shelved, in the chosen context,
within the time hint and not skipped, one at a time, ordered by priority, then by the lists'
order and the position in the file. The why line SHALL start with "Unscheduled". In place of "Done"
and "Later today" the screen SHALL show "Do today", which gives the task today's date like "Move to
today" (one undo step) and then shows it as today's suggestion; "Not now" and "Open" SHALL work as
for other suggestions. Without a further unscheduled task the screen SHALL show "Nothing left for
today." again.

#### Scenario: Pull a task
- **GIVEN** today is 2026-12-22, nothing is left for today, and the unscheduled tasks `- [ ] Read book` and `- [ ] Renew passport [important::yes]`
- **WHEN** the user clicks "Pull something from Unscheduled"
- **THEN** `Renew passport` is suggested with the line "Unscheduled · Important" and the buttons "Do today", "Not now" and "Open"
- **WHEN** the user clicks "Do today"
- **THEN** the line becomes `- [ ] Renew passport 📅 2026-12-22 [important::yes]` and the task is shown with "Done", "Not now", "Later today" and "Open"

### Requirement: Opening the task from the screen

"Open" SHALL show the suggested task in the detail drawer above the screen, with everything the
drawer offers; closing the drawer SHALL return to the screen. If the task is no longer a candidate
when the drawer closes or after an entry of the `⋯` menu (completed, failed, deleted, shelved,
moved to another day, blocked or waiting), the screen SHALL show the next suggestion; otherwise the
same task with its changes.

#### Scenario: Open and return
- **GIVEN** `Report` is suggested
- **WHEN** the user clicks "Open", renames the task to `Annual report` in the drawer and closes the drawer
- **THEN** the screen shows `Annual report`

#### Scenario: Moved away
- **GIVEN** today is 2026-12-22 and `Report` is suggested, with `Tidy desk` also open today
- **WHEN** the user chooses "Move to tomorrow" in the `⋯` menu
- **THEN** `Report` is dated 2026-12-23 with its postponed count raised by 1, and `Tidy desk` is suggested

### Requirement: Keys on the screen

While the screen is shown and no text field or drawer has the focus, the plugin SHALL handle: Space
"Done"; `→` "Not now"; `L` "Later today"; Enter "Open"; `F` "Start focus", or pause and resume for
the suggested task's session; Ctrl/Cmd+Z undo; and on "Done. Another?": Enter or `→` "Next". The
view's other keys (`N`, `/`, Ctrl/Cmd+F, `↑`/`↓`, the clipboard keys) SHALL do nothing while the screen is
shown. Every button of the screen SHALL name its key in its tooltip (see main-view "Shortcuts in
tooltips"). Keys typed with an input method editor SHALL be ignored.

#### Scenario: Keyboard only
- **GIVEN** `Report` is suggested, with `Tidy desk` also open today
- **WHEN** the user presses `→`
- **THEN** `Tidy desk` is suggested
- **WHEN** the user presses Space and then Enter
- **THEN** `Tidy desk` is completed and the next suggestion or "Nothing left for today." is shown

#### Scenario: Board keys are off
- **WHEN** the user presses `N` on the screen
- **THEN** "New task" does not open

#### Scenario: Tooltips
- **WHEN** the user hovers the buttons of the screen in the desktop app
- **THEN** the tooltips on the screen read "Done (Space)", "Not now (→)", "Later today (L)", "Open (Enter)", "Start focus (F)" and "Close (Esc)"

### Requirement: Leaving the screen

The "Close" button, Escape (after a focused field and the drawer opened from the screen; see
main-view "Escape key"), "That's enough" and, on phones, "‹ Back" SHALL close the screen and show
the section, filters, selection and scroll position that were shown before. Choosing a section by a
command while the screen is shown SHALL close it and show that section. Closing the Quiet Tasks view SHALL
close the screen; it SHALL NOT be shown again when the view is opened.

#### Scenario: Escape
- **GIVEN** the screen was opened from "Matrix"
- **WHEN** the user presses Escape
- **THEN** "Matrix" is shown as before

#### Scenario: Escape with the drawer open
- **GIVEN** the user clicked "Open" on the screen
- **WHEN** the user presses Escape twice
- **THEN** the first press closes the drawer and the second closes the screen

#### Scenario: Section command
- **GIVEN** the screen is shown
- **WHEN** the user runs "Quiet Tasks: Open My week"
- **THEN** the screen closes and "My week" is shown

### Requirement: What now on phones

In the phone layout the screen SHALL cover the whole view with a "‹ Back" button at the top in place
of "Close", and the buttons "Done", "Not now", "Later today" and "Open" SHALL stay visible above the
mobile toolbar. The hint chips SHALL be on one row that scrolls sideways. A long press on the title
SHALL open the task menu, like the `⋯` button. "Open" SHALL show the full-screen drawer, whose
"‹ Back" returns to the screen.

#### Scenario: Screen on a phone
- **GIVEN** the view is 400 pixels wide and `Report` is suggested
- **THEN** the screen covers the view with "‹ Back" at the top, and "Done", "Not now", "Later today" and "Open" are visible above the mobile toolbar without scrolling

#### Scenario: Back from the drawer
- **GIVEN** the user tapped "Open" on the screen on a phone
- **WHEN** the user taps "‹ Back" in the drawer
- **THEN** the "What now?" screen is shown again
