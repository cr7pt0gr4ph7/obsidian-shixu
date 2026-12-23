## Why

The same control or number behaved differently from board to board: the sort button did nothing in
"Waiting for", the badge of "My day" disagreed with the card it opens, only some boards named a
task's list, and boards jumped sideways when switching between them.

## What Changes

- **"Waiting for" follows the header.** The sort button orders the tasks of a card, the waiting time
  decides between equal tasks; with "Hide completed" off, completed tasks follow in a "Completed (n)" group.
- **"My day" and "My week" work alike.** Each keeps its own shown day, the cards of "My week" collapse,
  and the planned time covers the tasks a card shows.
- **Lists on rows.** "Matrix", "Recurring" and "Waiting for" name each task's list; a click filters by
  it and the lists button hides the names.
- **"Unscheduled" has the list headings of "All"**: the icon opens "List appearance", `+` adds a task
  without a date, groups collapse.
- **One width.** Boards with one column are at most 820 pixels wide; "Statistics" keeps 1040.
- **Numbers of a day.** Card headings and the badge of "My day" count all open tasks, blocked and waiting
  ones included, shelved and day-off tasks not; the progress bar counts what can be done. The badge
  of "Schedule" includes overdue tasks with a time. The status bar leaves out only a `0/0` count.
- **"Schedule".** Shelved tasks keep their hour and get the shelf icon. The current-time line is in front of
  the tasks and half transparent, as in the timeline.
- **Done lists** are slim lines in the Today panel too.
- **Narrow panes.** The sidebar becomes a drawer when the board would get less than 360 pixels.
- **Tag groups** that aren't tags themselves show their number of open tasks, each counted once.

Shelved tasks are neither drawn fainter nor hidden by a switch; both are changes of their own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `waiting-for`: new requirement "Order and completed tasks in Waiting for"; "Waiting for board".
- `planning-boards`: new requirements "Shown day of each board" and "Shelved tasks in the schedule"; "Day
  cards", "Day progress bar", "Planned time of a day" and both current-time requirements.
- `main-view`: new requirement "Width of the boards"; the lists button, "Hide completed tasks" and
  "List filter".
- `sidebar`: "Section counts" and "Tag tree display".
- `status-bar`, `today-panel`, `unscheduled-board`, `task-rows`, `task-dependencies`, `mobile`: the
  requirements in `specs/`.

## Impact

- Decisions: adds [[decisions#Waiting for follows the sort mode]],
  [[decisions#The number of a day counts all open tasks]] and [[decisions#Shelved tasks stay in Schedule]];
  refines [[decisions#Header and sidebar switch separately]],
  [[decisions#Day progress leaves out what cannot be finished today]] and
  [[decisions#The panel shows the day cards of My day]].
- Code: the boards in `src/view/boards/`, `src/today.ts`, `src/view/rail/`, `src/view/header/fit.ts`,
  `src/view/panel/TodayPanel.svelte`, styles.
- No setting and no task file changes.
