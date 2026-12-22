## Why

No board shows several days the way a calendar app does: days as columns, hours as rows. "Schedule"
shows the hours of one day; "My day" and "My week" show several days, but as a stack of day cards
without hours. To see when the week is full, or to move a meeting from Tuesday 10:00 to Thursday
14:00, the user has to open one day after the other.

## What Changes

- "My day" and "My week" get the layout switch that "All" already has. "List" is today's stack of
  day cards and stays the default; "Board" shows the same days as a timeline: one column per day,
  one row per hour from 07:00 to 23:00, and an "All day" strip on top for tasks without a time.
- Each of the two boards remembers its own layout, independently of the "All" layout.
- The days of the board are the days the list shows: in "My day" the 1, 3 or 7 days chosen with the
  day span buttons, in "My week" Monday to Sunday. ‹, › and "Today" / "This week" work as before.
- Today's column is marked and shows a line at the current time; opening the board scrolls to it.
- Untimed tasks are compact chips in the "All day" strip (three per day, then "+n more"). An untimed
  multi-day task is one bar across its days. Several tasks in one hour are stacked, and the hour's
  row grows for all days.
- Clicking an empty hour opens "New task" with that day and hour; clicking the empty part of a day's
  "All day" strip opens it with that day.
- Dragging a task to an hour of any day sets its date and time; dragging it to a day's "All day"
  strip sets the date and removes the time. A multi-day task keeps its length and moves as a whole.
- The "Shelved tasks" card stays below the timeline; shelved tasks stay out of the columns, and
  dropping one on a day takes it off the shelf.
- In the board layout the header keeps the date navigation, the day spans, "Report" and the sort
  button, and hides "Batch" and "Groups". The day progress bar and collapsing of day cards exist
  only in the list layout.
- When the columns do not fit (narrow panes, phones), the board scrolls sideways while the hour
  labels stay in place. On phones the layout is switched in the `⋯` menu; dragging stays off on
  touch devices, as everywhere.
- "Schedule" and the list layouts of "My day" and "My week" do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: "My day" and "My week" describe their list layout and refer to the new
  requirements "Planning board layouts", "Timeline columns", "All-day strip", "Multi-day bars",
  "Timeline hours", "Current time in the timeline", "Timeline clicks", "Task menu in the timeline",
  "Timeline drops", "Dropping a multi-day task in the timeline", "Shelf in the board layout" and
  "Timeline in narrow panes".
- `main-view`: "Header" shows the layout switch also in "My day" and "My week", and no "Batch" and
  "Groups" in their board layout.
- `settings`: "View preferences" also saves the layouts of "My day" and "My week".
- `mobile`: "Mobile overflow menu" offers "Board layout" / "List layout" in "My day" and "My week".

## Impact

- Code: a new timeline board component and its helpers in `src/view/boards/`, shared by "My day"
  and "My week"; `DayBoard.svelte` and `WeekBoard.svelte` choose between it and their card stack;
  `Header.svelte` and `header/actions.ts` (layout switch, hidden buttons, `⋯` entry);
  `src/settings.ts` (`dayLayout`, `weekLayout`); `src/store.ts` (one operation for a drop on a day
  or hour, including the range shift); `task/dragDrop.ts`; `src/styles/`; both locale files.
  `ScheduleBoard.svelte` shares the placement of tasks in hours with the new board.
- Tests: component tests for the board and the header in `test/view/`, store tests for the drop
  operation, `test/ui/mobile.test.ts` for the `⋯` entry.
- Users' files: unchanged in format. A drop writes `📅`, `🛫`, `⏰` and `[postponed::n]` as other
  rescheduling does.
- Depends on pull request 36 (branch `claude/v2-compact-header`), which rewrites how the header
  collapses and already keeps "the layout switch" in the header until the phone header takes over.
  Implement on top of it or after it is merged.
- Requirements added: [[openspec:planning-boards#Planning board layouts]],
  [[openspec:planning-boards#Timeline columns]], [[openspec:planning-boards#All-day strip]],
  [[openspec:planning-boards#Multi-day bars]], [[openspec:planning-boards#Timeline hours]],
  [[openspec:planning-boards#Current time in the timeline]],
  [[openspec:planning-boards#Timeline clicks]], [[openspec:planning-boards#Task menu in the timeline]],
  [[openspec:planning-boards#Timeline drops]],
  [[openspec:planning-boards#Dropping a multi-day task in the timeline]],
  [[openspec:planning-boards#Shelf in the board layout]],
  [[openspec:planning-boards#Timeline in narrow panes]].
- Requirements modified: [[openspec:planning-boards#My day]], [[openspec:planning-boards#My week]],
  [[openspec:main-view#Header]], [[openspec:settings#View preferences]],
  [[openspec:mobile#Mobile overflow menu]].
- lat.md sections touched: [[view#Section#Planning boards]], [[view#Header]],
  [[view#Phone layout]], [[settings#Settings#View preferences]], [[task-lifecycle#Creating a task#Context defaults]],
  [[data-model#Shelf]], [[data-model#Task dates#Multi-day task]].
- Decisions and constraints that bind the area:
  - [[decisions#One view with sections]]: respected; the timeline is a layout of two existing
    sections, not a new section.
  - [[decisions#Shelving keeps the date]]: respected; shelved tasks stay out of the columns
    whatever their date, and a drop on a day unshelves.
  - [[decisions#Menu button for every context menu]]: chips, bars and events open the task menu,
    so they show a `⋯` button on hover or focus.
  - [[decisions#Cheap setup per task row]] and [[decisions#First paint before all rows]]: the
    timeline renders chips, not task rows.
  - [[constraints#Touch devices and small screens]]: no dragging on touch; columns scroll sideways
    in windows under 400 pixels.
