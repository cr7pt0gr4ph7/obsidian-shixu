# Product choices: resolved and remaining

The findings marked `decision` in the reports, as answered by the maintainer on 2026-12-22 and 2026-12-23. Nothing here is implemented yet.
Findings already settled by pull requests #125 to #130 are left out. IDs lead to the reports: `DD` = [A](A-dragdrop.md),
`B` = [B](B-actions.md), `C` = [C](C-boards.md), `D` = [D](D-settings-format.md), `U1`, `U2`, `U3` = [U1](U1-boards.md),
[U2](U2-interactions.md), [U3](U3-narrow-sidebar.md).

- [Resolved](#resolved): decided, ready to be specified
- [For later](#for-later): wanted, but not now
- [Remaining](#remaining): skipped ("ignore for now") or not selected

## Resolved

### Dragging and notices

| ID | Question | Decision |
| --- | --- | --- |
| DD-9 | PR 118: "Insert as top-level task" is shown where the drop does nothing or something else | Each board gets a matching effect, and the hint names it. See [Drop effects](#drop-effects-for-dd-9) |
| new | A task disappears from view through an action where the user wouldn't expect it, e.g. a drop while a filter hides it | New requirement: a short notice says that the task is hidden and why. Actions that are meant to remove it, such as deleting, need no extra notice |
| DD-2, U2-04 | Dragging in "My favorites" reorders "My lists" | Dragging reorders the favorites themselves, lists and tags |
| DD-5, U2-06, C-20 | "All day / no time" in Schedule takes no drops | Add the drop: sets the shown day, removes the time |
| DD-6, U2-11, C-34 | The shelf card takes no drops | A drop shelves the task or selection. The card is not shown extra during a drag |
| DD-8 | A subtask dropped on a day, quadrant or hour changes, but isn't visible there | The drop makes it a top-level task, so it appears where it was dropped |
| DD-15, U2-21 | Places that refuse tasks | Accept them: sidebar tags (add the tag), goal cards (link), sidebar "My day" (today), Recurring columns (repeat rule), Waiting for cards (person) |
| DD-12 | Moves without a notice | Dragging that switches the sort to "Manual" shows a notice. Not chosen: notices for drops on sections and columns, for "Today / Tomorrow" in the menu, and the task's name in "Deleted" |
| U2-17 | The end of a kanban column outlines the whole column | Show the line where the task lands, as in list cards |
| DD-14 | The timeline's day headings take no drops | Accept them: moves the task to that day and keeps its time |
| DD-13 | A completed task dropped on another day gets a new date, but stays on the day it was completed | The drop changes the completion date, so the task appears on that day |
| DD-7, U2-05 | A drop on an hour differs between Schedule and the timeline | Schedule behaves like the timeline: keeps the length and the minutes, takes the task off the shelf |
| DD-16 | Dragging between Shixu and notes | Text dropped on the Shixu view acts like pasting it at that place. A task dropped on a note inserts a link to the task there; the task gets a block id if it has none |

### Actions and menus

| ID | Question | Decision |
| --- | --- | --- |
| B12 | A task becomes a subtask only by dragging | Add keys for indenting and dedenting a task |
| B11 | Changing dates, tags and more of several tasks | A batch version of the task details dialog that changes dates, tags and other properties of all selected tasks |
| B21, U1-21 | A list's own page has no list menu | `⋯` beside the title and right-click on it; on phones in the `⋯` menu |
| B27 | "Follow up" is missing in the details | Add it next to "Answer received" |
| C-29 | My week has no report button | Add "Report" for the week shown |
| D-19, B27 | "New task" lacks estimate, waiting for, blockers and links | Recognize them in quick add instead, so the dialog stays small |
| U2-23 | Memos have no menu | Add right-click, long press and `⋯` |
| U2-25 | "Edit goal" can't rename | Add the name to the dialog |
| U2-34 | Tab leaves the open details for the sidebar behind them | Tab stays in the details |
| U2-35 | Enter confirms deleting a list, which can't be undone: the file goes to the trash and its color, icon, place and pin are lost | Make deleting a list undoable, with its file, color, icon, place and pin. Enter still confirms |
| D-25 | An invalid "Warn before a deadline" is reset without a word | Show a notice, as other number settings do |
| B10, U2-08 | The batch bar and the selection menu offer different actions | A `⋯` in the bar opens the full selection menu. Goals are edited in the task details dialog, not in the menu |
| B11 | Priority can't be set from the task menu | Leave it |
| U3-19 | Sidebar entries can't be reached by keyboard | Tab and the up/down keys go to every visible entry. Enter and Space open it or expand and collapse it; where an entry can do both, Enter opens and Space expands or collapses |
| U3-34 | Buttons of "New task" scroll out of view on phones | They stay visible at the bottom |
| U3-10 | Task details leave the header visible on phones | Leave it (not selected); the spec needs correcting |
| B27 | Date moves in the menu of a completed task | They change the completion date: "Move to today" and "Move to yesterday", with the message "Completion date set to <date>". "Postpone one week" is grayed out |
| B27 | No shelve button in the details | Leave it. Document it as intentional and record the button as a rejected alternative: shelving is a temporary state, not really part of the task itself |
| B25, U2-25 | Menus of contexts and tags | Add "New task" to contexts only. Add a "default list" option per context |
| U2-32, U2-42 | The menu entry "Icon & color" opens "List appearance", which also sets defaults | The dialog's heading becomes "List details". The existing menu entries stay, and a new entry "Edit defaults" opens the dialog too. The default date can also be a specific date. The button names stay |
| B23, U2-29 | "New task" and the details offer different date chips | The user chooses which chips each of the two dialogs shows, separately, from all chips that exist today |

### Filters, search and API

| ID | Question | Decision |
| --- | --- | --- |
| C-23 | "Today" includes overdue tasks in the Matrix but not in "All" | Leave overdue tasks out of the "Today" filters in both, and add an "Overdue" filter. The boards keep showing overdue tasks on today |
| C-07, C-08 | Only some boards find tasks by list name | Match list names on every board |
| C-13 | "Goals" shares its search text with the task boards | A search text of its own |
| C-22 | A quick filter loses its highlight when a tag is added | Highlight every filter that applies |
| D-04, D-05 | Search ignores newer fields | Add deadline, goals, waiting, blocked, actionable, links and estimate. `scheduled:` means the same as `date:`, and `due:` the same as `deadline:` |
| D-04 | `date:` finds exact dates only | Same result as the "Today" filter: also multi-day tasks covering the day and tasks with only a deadline then |
| D-06, B9 | The script API lacks newer fields | Read and set deadline, estimate, time spent, goals, blockers, waiting for and links |

### Boards and tasks

| ID | Question | Decision |
| --- | --- | --- |
| C-12, U1-10 | Sort and "Hide completed" do nothing in "Waiting for" | Make them work |
| C-31 | My day and My week share the shown day | Each board keeps its own |
| C-32 | `+` and `N` add to today although another day is shown | Keep today; state it in the spec |
| C-33 | Planned time ignores filters | It covers the tasks shown |
| C-30 | Cards of My week can't be collapsed | They can, as in My day |
| D-10 | A repeating multi-day task loses its start date, its subtasks their priority | Keep both |
| D-09 | "Move to new task" doesn't copy estimate, links, waiting for, blockers and time spent | Keep the behavior; correct the spec |
| D-18 | Pasted copies keep the time spent | Keep the behavior |
| U3-08 | Statistics keeps the full sidebar in a narrow pane | The sidebar becomes a drawer once the board would get less than about 360 px |
| C-25 | Matrix, Recurring and Waiting for don't show each task's list | Show it as in My day: clicking the name filters, the header button hides the names |
| C-27 | List headings of Unscheduled only have `⋯` | Same as in "All": the icon opens "List appearance", `+` adds a task without a date, groups collapse |
| U1-25 | Boards have different widths | 820 px for all boards but Statistics |
| D-17 | The list figure `shixu_next_due` ignores tasks with only a deadline | Count the deadline when a task has no date |
| D-32 | 48 scenarios name no test | Link the tests that exist and write the missing ones |
| C-05 | The sidebar number of My day and today's card differ | Card headings and the sidebar count all tasks, including blocked and waiting ones, but no shelved or day-off tasks, so both match. The progress bar counts actionable tasks only |
| C-21 | Overdue tasks are missing in the sidebar number of Schedule | Count them |
| C-36 | The status bar item disappears when only a continuing task is left | Hide only the 0/0 count; keep the next timed task and the overdue count |
| D-03 | "Due date" is the planned date, "Due" the deadline | Call the planned date "Date"; "due" always means the deadline |
| D-33 | After a list is renamed, "Revert" and "Restore" look for the old name | The entries keep the old name, but reverting and restoring follow the logged rename and use the new one |
| U1-15 | The current-time line is behind tasks in Schedule, in front of them in the timeline | In front and half transparent in both |
| C-35, U3-29 | Done lists are slim lines in My day, full rows in the Today panel | Slim lines in both |
| U1-37 | Schedule lists shelved tasks like any other task | They stay and get the shelf icon |
| U3-36 | Tag groups that aren't tags themselves show no number | They show their open tasks, each counted once |

### Drop effects for DD-9

Accepted. What a drop on the left half of a row would do:

| Board | Task or subtask dropped | Hint |
| --- | --- | --- |
| Recurring | Gets the column's repeat rule; a subtask becomes a top-level task | names the effect, not "Insert", and says when an existing repeat rule is replaced |
| Waiting for | Gets the card's person; a subtask becomes a top-level task | names the effect |
| Shelf | Is shelved; a subtask becomes a top-level task | names the effect |
| Matrix | Gets the quadrant's priority; a subtask becomes a top-level task. No position and no switch to "Manual" | names the effect |
| My month | Gets the day; a subtask becomes a top-level task on that day | names the effect |
| Kanban column "All" | Goes before the row in that row's list | "Insert as top-level task" |

## For later

- Drag and drop reordering of tasks on phones (with B12)
- Renaming and deleting memo categories (B27)
- One search for goals and task boards (with C-13)
- An analysis of cut, copy and paste with its edge cases, such as cutting and pasting a task that blocks another one (with D-18)
- One way to reset filters: either remove "Reset" from the Matrix or add it to every board, depending on tests with real users (C-24)
- A separate, collapsible card "Shelved tasks" in Schedule, just before the hours (with U1-37)
- Shelved tasks shown fainter in the hours of Schedule, possibly with dashed outlines and circles: deferred change `faint-shelved-tasks-in-schedule` (with U1-37)
- A switch that hides or shows shelved tasks in the hours of Schedule: deferred change `toggle-shelved-tasks-in-schedule` (with U1-37)

## Remaining

**[REMAINING.md](REMAINING.md) shows each of these with its options and a picture.**

### Skipped: ignore for now

| ID | Question |
| --- | --- |
| U1-22 | Date formats per board |
| D-30 | One Chinese word for "task" |
| DD-14 | Grab cursor on draggable items |
| U2-29, U2-31 | Left over from the date chips, not answered separately: "Postpone one week" and "Next week" mean the same, and the details have two "Time" headings |

### May be reconsidered later

Left as they are for now.

| ID | Question |
| --- | --- |
| U1-02, U3-33 | Faint dates, tags and list names on task rows |
| U1-17, U2-37 | The `⋯` of a row covers the end of the date |
| U1-35 | Lighter row hover in the light theme |
| U3-41 | `N` makes a goal or memo in Goals and Memos |
| U2-41 | The lone `+` in the "Task groups" settings |
