# Remaining questions, with pictures

The product questions that are still open after three rounds of choice cards on 2026-12-22. The numbers of answered questions are left out. Decided ones are in [DECISIONS.md](DECISIONS.md).
Identifiers are those of the reports. The recommended option is **bold**.

The pictures show the state with all fixes of pull requests #125 to #130, in Obsidian 1.15.1 with sample tasks. Phone pictures come from a
narrow desktop window, not from a phone.

- **Skipped: ignored for now**
  - [1. Faint details on task rows](#q1) (U1-02, U3-33)
  - [11. The done list in My day and in the Today panel](#q11) (C-35, U3-29)
  - [12. Shelved tasks in Schedule](#q12) (U1-37)
  - [17. Different names for dates](#q17) (B23, U2-29, U2-31)
  - [19. Date formats](#q19) (U1-22)
  - [20. Chinese word for "task"](#q20) (D-30)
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

Dates, tags and list names on rows are very faint, in the light and the dark theme. How strong should they be? The pictures show the current state and both options; the options are simulated with a style sheet, not built.

- a) **Stronger everywhere: use the normal muted text color**
- b) Only the date stronger; tags and lists stay faint
- c) Leave it

<img src="shots/remaining/row-contrast.png" width="764" alt="Faint details on task rows">

<a id="q11"></a>
### 11. The done list in My day and in the Today panel

`C-35` `U3-29`

My day shows slim lines, the Today panel full rows that can be reopened by their circle.

- a) **Full rows in both**
- b) Slim lines in both
- c) Keep the difference

<img src="shots/remaining/done-list.png" width="1000" alt="The done list in My day and in the Today panel">

<a id="q12"></a>
### 12. Shelved tasks in Schedule

`U1-37`

"Sort the garage" is on the shelf, but is listed like any other task. The timeline leaves shelved tasks out.

- a) **Hide them in Schedule**
- b) Keep them, marked with the shelf icon
- c) Leave it and describe it

<img src="shots/remaining/schedule-shelved.png" width="1000" alt="Shelved tasks in Schedule">

<a id="q17"></a>
### 17. Different names for dates

`B23` `U2-29` `U2-31`

"New task" offers "In 2 days", "Next Monday" and "No date"; the details offer "Weekend", "Next week", "Next month" and "Clear". The menu says "Postpone one week" where the details say "Next week". The details have two "Time" headings.

- a) **Unify all three: same presets, one name for +7 days, second heading "Effort"**
- b) Only the headings and names, not the presets
- c) Leave it

<img src="shots/remaining/names.png" width="880" alt="Different names for dates">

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
