# Remaining questions, with pictures

The product questions that are still open after two rounds of choice cards on 2026-12-22. The numbers of answered questions are left out. Decided ones are in [DECISIONS.md](DECISIONS.md).
Identifiers are those of the reports. The recommended option is **bold**.

The pictures show the state with all fixes of pull requests #125 to #130, in Obsidian 1.15.1 with sample tasks. Phone pictures come from a
narrow desktop window, not from a phone.

- **Skipped: ignored for now**
  - [1. Faint details on task rows](#q1) (U1-02, U3-33)
  - [2. A drop on an hour: Schedule and timeline differ](#q2) (DD-7, U2-05)
  - [3. Dragging between Shixu and notes](#q3) (DD-16)
  - [4. Actions for several selected tasks](#q4) (B10, U2-08)
  - [5. Priority in the task menu](#q5) (B11)
  - [6. What the sidebar number of My day counts](#q6) (C-05)
  - [7. Overdue tasks in the number of Schedule](#q7) (C-21)
  - [8. Status bar with only a continuing task](#q8) (C-36)
  - [9. "Due" means two things](#q9) (D-03)
  - [10. History after a list is renamed](#q10) (D-33)
  - [11. The done list in My day and in the Today panel](#q11) (C-35, U3-29)
  - [12. Shelved tasks in Schedule](#q12) (U1-37)
  - [13. The current-time line](#q13) (U1-15)
  - [14. Sidebar entries by keyboard](#q14) (U3-19)
  - [15. Task details on phones](#q15) (U3-10)
  - [16. Buttons of "New task" on phones](#q16) (U3-34)
  - [17. Different names for dates](#q17) (B23, U2-29, U2-31)
  - [18. Names of dialogs and buttons](#q18) (U2-32, U2-42)
  - [19. Date formats](#q19) (U1-22)
  - [20. Chinese word for "task"](#q20) (D-30)
- **Offered, but not chosen**
  - [21. Menu of completed tasks](#q21) (B27)
  - [22. Shelving in the details](#q22) (B27)
  - [23. Menus of contexts and tags](#q23) (B25, U2-25)
- **Asked again, still open**
  - [27. The `⋯` covers the date](#q27) (U1-17, U2-37)
  - [29. Row hover in the light theme](#q29) (U1-35)
  - [30. Numbers on tag groups](#q30) (U3-36)
  - [31. Cursor on draggable items](#q31) (DD-14)
  - [32. The `N` key in Goals and Memos](#q32) (U3-41)
  - [37. The `+` in the "Task groups" settings](#q37) (U2-41)

## Skipped: ignored for now

You skipped these on the choice cards.

<a id="q1"></a>
### 1. Faint details on task rows

`U1-02` `U3-33`

Dates, tags and list names on rows are very faint, in the light and the dark theme. How strong should they be?

- a) **Stronger everywhere: use the normal muted text color**
- b) Only the date stronger; tags and lists stay faint
- c) Leave it

<img src="shots/remaining/row-contrast.png" width="826" alt="Faint details on task rows">

<a id="q2"></a>
### 2. A drop on an hour: Schedule and timeline differ

`DD-7` `U2-05`

The same trip (Dec 22 to 24) is dropped on 10:00. Schedule shortens it to one day; the timeline keeps its length. Schedule also turns 09:20 into 09:00 when a task is dropped on the free edge of its own hour, and leaves a shelved task on the shelf.

- a) **Schedule behaves like the timeline**
- b) Keep and describe the difference

<img src="shots/remaining/hour-drops.png" width="880" alt="A drop on an hour: Schedule and timeline differ">

<a id="q3"></a>
### 3. Dragging between Shixu and notes

`DD-16`

A task dragged over an open note can't be dropped there. Copy and paste works in both directions.

- a) **Leave it and say so in the spec**
- b) Out to notes: a drop inserts the task's text
- c) Both directions

<img src="shots/remaining/notes-drag.png" width="880" alt="Dragging between Shixu and notes">

<a id="q4"></a>
### 4. Actions for several selected tasks

`B10` `U2-08`

The bar at the bottom lacks "Mark failed", "Reopen" and "Postpone one week"; the selection menu lacks "Goals". The batch details dialog you decided on (B11) may cover part of this.

- a) **A `⋯` in the bar opens the full selection menu, which also gets "Goals"**
- b) Put every action in the bar
- c) Leave it

<img src="shots/remaining/batch-actions.png" width="880" alt="Actions for several selected tasks">

<a id="q5"></a>
### 5. Priority in the task menu

`B11`

Important and urgent can't be set from the menu. For several tasks, the batch details dialog you decided on would cover it.

- a) **Add a "Priority" submenu to the task and selection menus**
- b) Task menu only
- c) Leave it

<img src="shots/remaining/priority-menu.png" width="804" alt="Priority in the task menu">

<a id="q6"></a>
### 6. What the sidebar number of My day counts

`C-05`

Here the sidebar says 7 and the card 5: the sidebar also counts the shelved task and the day off, which the card doesn't. In turn it leaves out blocked and waiting tasks, which the card counts.

- a) **Leave out shelved and day-off tasks**
- b) Same number as the card, including blocked and waiting tasks
- c) Count only actionable tasks everywhere

<img src="shots/remaining/day-count.png" width="880" alt="What the sidebar number of My day counts">

<a id="q7"></a>
### 7. Overdue tasks in the number of Schedule

`C-21`

The sidebar says 2, the board shows 3 tasks with a time. The overdue one ("Get the invoice") isn't counted.

- a) **Count it**
- b) Keep it: only tasks dated today

<img src="shots/remaining/schedule-count.png" width="880" alt="Overdue tasks in the number of Schedule">

<a id="q8"></a>
### 8. Status bar with only a continuing task

`C-36`

When only a continuing multi-day task is left for today, the status bar item disappears, and with it the next timed task.

- a) **Hide the 0/0 count, but keep the next timed task and the overdue count**
- b) Show 0/0
- c) Keep it and correct the spec

<img src="shots/remaining/status-bar.png" width="826" alt="Status bar with only a continuing task">

<a id="q9"></a>
### 9. "Due" means two things

`D-03`

"Due Fri" on a row is the deadline, but "Due date" in the details is the planned date.

- a) **Call the planned date "Date"; "due" then always means the deadline, as decided for the search (D-04)**
- b) Keep "Due date" and write "Deadline Fri" on rows
- c) Leave it

<img src="shots/remaining/due-wording.png" width="880" alt="&quot;Due&quot; means two things">

<a id="q10"></a>
### 10. History after a list is renamed

`D-33`

"Revert" no longer finds tasks changed before the rename. Restoring a deleted task creates a list with the old name.

- a) **Renaming a list also updates Activity and Recently deleted**
- b) Keep the old names

<img src="shots/remaining/renamed-list.png" width="880" alt="History after a list is renamed">

<a id="q11"></a>
### 11. The done list in My day and in the Today panel

`C-35` `U3-29`

My day shows slim lines, the Today panel full rows that can be reopened by their circle.

- a) **Full rows in both**
- b) Slim lines in both
- c) Keep the difference

<img src="shots/remaining/done-list.png" width="880" alt="The done list in My day and in the Today panel">

<a id="q12"></a>
### 12. Shelved tasks in Schedule

`U1-37`

"Sort the garage" is on the shelf, but is listed like any other task. The timeline leaves shelved tasks out.

- a) **Hide them in Schedule**
- b) Keep them, marked with the shelf icon
- c) Leave it and describe it

<img src="shots/remaining/schedule-shelved.png" width="850" alt="Shelved tasks in Schedule">

<a id="q13"></a>
### 13. The current-time line

`U1-15`

In Schedule the line is hidden behind tasks. In the timeline it runs in front of them and can cross their titles.

- a) **Behind the tasks in both, with the dot on top**
- b) In front and half transparent in both
- c) Keep the difference

<img src="shots/remaining/time-line.png" width="880" alt="The current-time line">

<a id="q14"></a>
### 14. Sidebar entries by keyboard

`U3-19`

Tab reaches the small heading buttons, but no section, list or tag. Sections have commands; lists and tags don't.

- a) **One Tab stop; arrow keys move between entries, Enter opens one**
- b) Every entry is a Tab stop
- c) Leave it

<img src="shots/remaining/sidebar-keys.png" width="328" alt="Sidebar entries by keyboard">

<a id="q15"></a>
### 15. Task details on phones

`U3-10`

The view's header stays visible above the details. The spec says the details cover the whole view.

- a) **Cover the header**
- b) Keep it visible and correct the spec

<img src="shots/remaining/phone-details.png" width="438" alt="Task details on phones">

<a id="q16"></a>
### 16. Buttons of "New task" on phones

`U3-34`

The buttons are only reached by scrolling to the end of the form. In the details they stay visible.

- a) **Keep them visible at the bottom**
- b) Leave it

<img src="shots/remaining/phone-new-task.png" width="438" alt="Buttons of &quot;New task&quot; on phones">

<a id="q17"></a>
### 17. Different names for dates

`B23` `U2-29` `U2-31`

"New task" offers "In 2 days", "Next Monday" and "No date"; the details offer "Weekend", "Next week", "Next month" and "Clear". The menu says "Postpone one week" where the details say "Next week". The details have two "Time" headings.

- a) **Unify all three: same presets, one name for +7 days, second heading "Effort"**
- b) Only the headings and names, not the presets
- c) Leave it

<img src="shots/remaining/names.png" width="880" alt="Different names for dates">

<a id="q18"></a>
### 18. Names of dialogs and buttons

`U2-32` `U2-42`

The menu entry "Icon & color" opens "List appearance", which also sets defaults for new tasks. Confirm buttons say OK, Apply or Save.

- a) **One name for menu entry and dialog, and one word for the button**
- b) Leave it

<img src="shots/remaining/names-dialogs.png" width="806" alt="Names of dialogs and buttons">

<a id="q19"></a>
### 19. Date formats

`U1-22`

The same day is written in four ways.

- a) **One format on the four planning boards**
- b) One format everywhere, also in Statistics, Activity and on rows
- c) Leave it

<img src="shots/remaining/date-formats.png" width="846" alt="Date formats">

<a id="q20"></a>
### 20. Chinese word for "task"

`D-30`

Most texts say 事项, as in "New task". About 50 say 任务, as in the warnings in Goals.

- a) **事项 everywhere**
- b) 任务 everywhere
- c) Leave it

<img src="shots/remaining/chinese-term.png" width="778" alt="Chinese word for &quot;task&quot;">

## Offered, but not chosen

You picked other options on the same cards.

<a id="q21"></a>
### 21. Menu of completed tasks

`B27`

A completed task offers "Move to today", "Move to tomorrow" and "Postpone one week". The details hide date buttons for it.

- a) **Hide them in the menu**
- b) Leave it

<img src="shots/remaining/done-task-menu.png" width="752" alt="Menu of completed tasks">

<a id="q22"></a>
### 22. Shelving in the details

`B27`

In My day and My week, the task menu and the batch bar can shelve a task. The details never offer it. (No picture: a missing button.)

- a) **Add a button**
- b) Leave it

<a id="q23"></a>
### 23. Menus of contexts and tags

`B25` `U2-25`

Lists offer "New task" and "Pin to favorites". Tags lack the first, contexts both.

- a) **Add both**
- b) Only "New task"
- c) Leave it

<img src="shots/remaining/context-menus.png" width="809" alt="Menus of contexts and tags">

## Asked again, still open

From the last card round. Until you answer, they count as "ignore for now".

<a id="q27"></a>
### 27. The `⋯` covers the date

`U1-17` `U2-37`

When you point at a row, its `⋯` button hides the end of the date or time.

- a) **Move the details left while the row is pointed at**
- b) Always keep the space free
- c) Leave it

<img src="shots/remaining/row-more.png" width="804" alt="The ⋯ covers the date">

<a id="q29"></a>
### 29. Row hover in the light theme

`U1-35`

A row without a priority color turns mid-gray when you point at it.

- a) **Lighter**
- b) Leave it

<img src="shots/remaining/row-hover.png" width="830" alt="Row hover in the light theme">

<a id="q30"></a>
### 30. Numbers on tag groups

`U3-36`

The list folder "Work" shows a number, and so does the tag `#work`. A group that isn't a tag itself, "project" here, shows none.

- a) **Show the number of tasks in the group**
- b) Leave it

<img src="shots/remaining/tag-counts.png" width="398" alt="Numbers on tag groups">

<a id="q31"></a>
### 31. Cursor on draggable items

`DD-14`

Rows, lists and memos can be dragged, but the cursor doesn't show it. (No picture: screenshots don't contain the cursor.)

- a) **Show a hand cursor**
- b) Leave it

<a id="q32"></a>
### 32. The `N` key in Goals and Memos

`U3-41`

`N` opens "New task", also where the board's own button makes a goal or memo.

- a) **`N` makes what the board's button makes**
- b) Leave it

<img src="shots/remaining/n-key.png" width="880" alt="The N key in Goals and Memos">

<a id="q37"></a>
### 37. The `+` in the "Task groups" settings

`U2-41`

The `+` stands alone in a row, between the explanation and "Add a header with the tasks it groups."

- a) **Put it into the heading row**
- b) Replace it with a labeled button "Add group"
- c) Leave it

<img src="shots/remaining/task-groups-add.png" width="693" alt="The + in the &quot;Task groups&quot; settings">
