## Why

Quiet Tasks covers planning (My day, the matrix, the schedule) and review (statistics, reports), but
nothing for the time in between, when the user works on a task. Nothing records how long a task
took, so statistics count tasks and never hours, and a day's plan has no size. A focus timer on a
task closes that gap: it shows what is being worked on, records the time on the task, and lets
plans be compared with what happened.

## What Changes

- **Start focus on a task.** "Start focus" in the task menu of open tasks and subtasks, a button in
  the detail drawer, the key `F` for the selected task, and commands that can get hotkeys. A session
  always belongs to a task.
- **Two modes.** A countdown (25 minutes by default) that ends by itself, or a stopwatch that runs
  until it is stopped. The default is a setting.
- **Visible while it runs.** On desktop a status bar item (`18:42 · Write report`); in the view a
  chip in the header of every board with pause and stop; a marker on the task's row. On phones the
  chip is a bar below the header, and pause and stop are also in the `⋯` menu.
- **Pause, stop, switch.** One timer at a time. Starting focus on another task ends the running
  session and records its time. Stopping early records the time so far. Completing the task stops
  the timer and records.
- **End of a countdown.** A notice, a short sound and, on desktop when Obsidian is in the
  background, a system notification. The task is not completed automatically.
- **Breaks.** A short break after a countdown, a long break after every fourth; the next session is
  started by hand.
- **It survives.** The timer keeps running with the view closed. If its end passed while Obsidian
  was closed or the phone was locked, nothing is recorded silently: a dialog asks whether to keep
  the session, set its time or discard it.
- **Time on the task.** Two new fields on a task line: `[spent::1h30m]` and `[estimate::2h]`. Rows
  show `1h30m / 2h`, highlighted when over. Both can be edited in the drawer, which also accepts
  `90m`, `1.5h`, `1:30` and `3 pomodoros`. Subtasks have their own time; the parent shows the sum.
- **A focus log.** One line per session in a Markdown file (`Projects/Focus log.md`), so time can be
  counted per day.
- **Statistics and reports.** A "Focused time" card (today, this week, per list and tag), focused
  time in the daily, weekly and monthly report, and the planned time of a day in the day cards.
- **Settings.** A "Focus" group, and the two field names on the "Field names" page.

Not part of this change: sessions without a task, a timer shown on other devices, hours in the trend
chart (left to "Deeper statistics"), estimates in quick add, choosing the mode per session, and time
blocks in "Schedule". The last will reuse `[estimate::…]` as the length of a block; the today panel
will share the status bar item; "What now?" and the hotkey commands will call the commands added
here.

## Capabilities

### New Capabilities

- `focus-timer`: starting, pausing, stopping and switching focus sessions, modes, breaks, the end of
  a countdown, the status bar item, the commands, what survives closing the view or Obsidian, the
  return after a missed end, recording spent time and the focus log.

### Modified Capabilities

- `task-file-format`: the time fields `estimate` and `spent`, their place in a written line and
  their configurable names.
- `task-rows`: time in the row meta, the focus marker, "Start focus" in the task menu.
- `task-detail`: the "Time" row with its inputs and focus controls.
- `task-operations`: time fields of the next occurrence and of moved tasks.
- `task-lists`: the focus log file is not a list.
- `main-view`: the focus chip in the header and the key `F`.
- `mobile`: the focus bar and the menu entries on phones.
- `planning-boards`: the planned time of a day.
- `statistics-and-reports`: the "Focused time" card and focused time in reports.
- `settings`: the "Focus" group, the focus log file and the two field names.

## Impact

- Requirements added:
  - [[openspec:focus-timer#Starting focus]], [[openspec:focus-timer#Timer modes]],
    [[openspec:focus-timer#One timer at a time]], [[openspec:focus-timer#Pausing and stopping]],
    [[openspec:focus-timer#End of a countdown]], [[openspec:focus-timer#Breaks]],
    [[openspec:focus-timer#Status bar item]], [[openspec:focus-timer#Timer outside the view]],
    [[openspec:focus-timer#Timer kept per device]],
    [[openspec:focus-timer#Return after a missed end]],
    [[openspec:focus-timer#Recording spent time]],
    [[openspec:focus-timer#Finding the focused task]],
    [[openspec:focus-timer#Closing or deleting the focused task]],
    [[openspec:focus-timer#Focus log]]
  - [[openspec:task-file-format#Time fields]], [[openspec:task-rows#Time on rows]],
    [[openspec:task-rows#Focus marker on rows]], [[openspec:task-detail#Time in the drawer]],
    [[openspec:task-detail#Focus controls in the drawer]],
    [[openspec:task-operations#Time fields when tasks are copied or moved]],
    [[openspec:task-lists#Focus log file is not a list]],
    [[openspec:main-view#Focus chip in the header]], [[openspec:mobile#Focus timer on phones]],
    [[openspec:planning-boards#Planned time of a day]],
    [[openspec:statistics-and-reports#Focused time in statistics]],
    [[openspec:statistics-and-reports#Focused time in reports]],
    [[openspec:settings#Focus settings]], [[openspec:settings#Focus log file setting]]
- Requirements modified: [[openspec:task-file-format#Writing task lines]],
  [[openspec:task-file-format#Configurable field names]], [[openspec:task-rows#Task menu]],
  [[openspec:main-view#Keyboard shortcuts]], [[openspec:settings#Markdown field settings]],
  [[openspec:settings#Initial field names]].
- Requirements that stay as they are and that the change relies on:
  [[openspec:task-file-format#Field values and renaming]] and
  [[openspec:settings#Validating field names]] (they hold for the new names unchanged),
  [[openspec:settings#Completing partly saved field names]] (fills in the two new names),
  [[openspec:task-lists#Sync with external changes]], [[openspec:task-operations#Undo]],
  [[openspec:task-operations#Next occurrence of repeating tasks]],
  [[openspec:statistics-and-reports#Daily report]] (its scenarios have no focused time).
- lat.md sections touched: [[data-model#Task]] (two more attributes), [[data-model#Field names]],
  [[task-lifecycle#Closing and reopening]], [[task-lifecycle#Undo]], [[settings#Settings]],
  [[settings#Initial settings]], [[view#Keyboard]], [[view#Report]], [[view#Phone layout]],
  [[view#Detail drawer]], [[architecture#Plugin entry]], [[architecture#Task store]],
  [[architecture#View#Statistics and reports]]; new sections for the focus session, the time fields
  and the focus log in `data-model.md`, and for the timer service in `architecture.md`.
- Decisions and constraints that bind the area:
  - [[decisions#Plain Markdown as the only data store]]: the running timer is a third kind of state,
    kept on the device. The decision's text has to name it; see `design.md`.
  - [[constraints#Vault files change outside the plugin]] and
    [[decisions#Ignore own writes when syncing]]: a session can end long after the list was read, so
    the file is read again before the time is added.
  - [[decisions#Task identity from content]]: task ids do not survive a restart, so the timer finds
    its task by content; a task renamed outside the plugin can be lost.
  - [[decisions#Tasks plugin emoji syntax with inline fields]] and
    [[constraints#Inline field syntax]]: the Tasks plugin has no marker for durations, so both are
    inline fields.
  - [[decisions#Configurable field names]], [[decisions#Configured field names shadow built-in names]]
    and [[decisions#Settings never rewrite list files]]: two more names; estimates are stored as
    time so that a new focus length changes no file's meaning.
  - [[decisions#Read leniently, write canonically]]: several ways to write a duration are read, one
    is written.
  - [[decisions#Undo by file snapshots]]: undo restores the list file, not the focus log.
  - [[decisions#Count top-level tasks in statistics]]: time of subtasks counts for their top-level
    task's list; task counts are unchanged.
  - [[decisions#Next occurrence as a new copy]]: the completed copy keeps its time as history.
  - [[decisions#One view with sections]]: the timer belongs to the plugin, the view only shows it.
  - [[decisions#Cheap setup per task row]]: rows get a static marker; only the header chip ticks.
  - [[decisions#Shortcuts named in tooltips]] and [[decisions#Menu button for every context menu]]:
    the focus buttons name `F`; "Start focus" is in the task menu the `⋯` button opens.
  - [[decisions#Freeze defaults on first launch]]: the focus log path is chosen once.
  - [[constraints#Touch devices and small screens]]: no status bar, no hover and no sound while the
    screen is locked.
  - [[constraints#Obsidian keymap runs first]] and [[constraints#Input method editors]]: `F` is a
    view key like `N` and is ignored during a composition.
- Code: a new timer service owned by `src/main.ts` (state, ticking, device-local storage, status bar
  item, commands, sound and notification); `src/store.ts` (two task attributes, parsing and writing
  durations, adding spent time after a fresh read, skipping the focus log in list discovery, the
  focus log reader and appender); `src/settings.ts`, `src/settings-view.ts`; `src/stats.ts`;
  `TaskRow.svelte`, `row.ts`, `TaskDetail.svelte`, `Header.svelte`, `DayBoard.svelte`,
  `WeekBoard.svelte`, `StatsBoard.svelte`, `src/view/keyboard.ts`; a "While you were away" modal;
  both locale files.
- File format: two new inline fields on task lines and one new Markdown file in the vault. Existing
  files are not rewritten. A line that already contains `[spent::…]` or `[estimate::…]` with a
  duration as title text is read as a time field from now on.
