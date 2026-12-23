## Why

Every board shows many tasks. A user who sits down with twenty free minutes still has to scan and
choose, and choosing is where people stall. The plugin already knows what matters for the choice:
priority, dates, times and deadlines, how long a task was postponed, the day's manual order,
estimates, contexts, and which tasks are blocked or waiting. "What now?" uses that to answer the
question a long list cannot: it shows one task, and says why.

## What Changes

- **A "What now?" screen.** One suggested task on a calm screen that covers the whole Quiet Tasks view:
  its title, one line that says why it was picked ("Important · Postponed 3 days"), its time, note
  and subtasks. No sidebar, no header, no counts.
- **Three ways to open it.** A "What now?" button in the header of every section, the key `W`, and
  the command "What now?", which works from anywhere in Obsidian and can get a hotkey. On phones it
  is the first entry of the `⋯` menu.
- **Four answers.** "Done" completes the task and then asks "Done. Another?" instead of rushing on.
  "Not now" shows the next suggestion and leaves the task out for the rest of the day. "Later today"
  leaves it out for two hours. "Open" shows the task in the detail drawer above the screen. A `⋯`
  button opens the usual task menu ("Move to tomorrow", "Move to shelf", "Mark failed").
- **Skipping changes nothing.** "Not now" and "Later today" touch no list file and do not raise the
  postponed count. Skips are remembered across a restart and forgotten the next day.
- **An explainable order.** Candidates are today's open, actionable tasks. They are ordered by
  plain rules, the first that differs decides: the task being focused on, a time that is due, a
  deadline today or tomorrow, priority, postponed days, the last day of a multi-day task, the day's
  manual order, the earlier time. No scores and no learning. A setting chooses whether the day's
  manual order comes first or only breaks ties.
- **Hints.** Chips for "15 min", "1 hour" and "An afternoon" leave out tasks that are too long,
  using the task's estimate or, without one, a duration tag such as `#5min`. Chips for the
  existing contexts choose a context as the sidebar does.
- **Next step.** The suggestion is always a top-level task; its first open subtask is marked "Next
  step" and can be ticked on the screen.
- **Focus.** "Start focus" starts the focus timer on the suggested task; the screen then shows the
  running time.
- **When nothing is left.** The screen says which it is (nothing left, everything skipped, only
  blocked or waiting tasks, nothing short enough, nothing in this context) and offers "Pull
  something from Unscheduled", where "Do today" gives a task today's date.
- **Settings.** A group "What now?" with "Day's manual order" and the list of duration tags.

Not part of this change: suggesting subtasks or waiting tasks that are due for a follow-up, a
"What now?" entry in the today panel or the status bar, an entry in the plugin's API, a usage hint
for the screen, a chosen list of the day's priorities (the guided daily review is planned for
later), an "in progress" status, and snoozing a task until another day.

## Capabilities

### New Capabilities

- `what-now`: opening the screen, what it shows, the candidates, the order of suggestions, the why
  line, "Done", "Not now", "Later today" and how skips are remembered, subtasks, focus, the time
  hint and context chips, the empty states, suggestions from "Unscheduled", keys, leaving the
  screen, and the screen on phones.

### Modified Capabilities

- `main-view`: the "What now?" button in the header (also in "Statistics") and in its collapse steps, the
  key `W`, two new levels of Escape, and the button's tooltip.
- `mobile`: "What now?" as the first entry of the `⋯` menu.
- `commands`: the command "What now?".
- `settings`: the group "What now?".

## Impact

- Requirements added:
  - [[openspec:what-now#Opening What now]], [[openspec:what-now#What now screen]],
    [[openspec:what-now#Candidate tasks]], [[openspec:what-now#Suggested task]],
    [[openspec:what-now#Why line]], [[openspec:what-now#Done]], [[openspec:what-now#Not now]],
    [[openspec:what-now#Later today]], [[openspec:what-now#Skips are remembered]],
    [[openspec:what-now#Subtasks on the screen]], [[openspec:what-now#Focus from the screen]],
    [[openspec:what-now#Time hint]], [[openspec:what-now#Context chips]],
    [[openspec:what-now#Nothing to suggest]], [[openspec:what-now#Suggestions from Unscheduled]],
    [[openspec:what-now#Opening the task from the screen]], [[openspec:what-now#Keys on the screen]],
    [[openspec:what-now#Leaving the screen]], [[openspec:what-now#What now on phones]]
  - [[openspec:settings#What now settings]]
- Requirements modified: [[openspec:main-view#Keyboard shortcuts]],
  [[openspec:main-view#Escape key]], [[openspec:main-view#Header]],
  [[openspec:main-view#Header stays on one line]], [[openspec:main-view#Header search and toggles]],
  [[openspec:main-view#Shortcuts in tooltips]],
  [[openspec:mobile#Mobile overflow menu]], [[openspec:commands#Commands and their ids]].
- Requirements that stay as they are and that the change relies on:
  [[openspec:planning-boards#Tasks on a day]] and [[openspec:planning-boards#Days off]] (who is on
  today), [[openspec:task-dependencies#Actionable tasks]] (the one rule for blocked and waiting),
  [[openspec:contexts#Tasks in a context]] and [[openspec:contexts#Choosing a context]],
  [[openspec:task-rows#Time on rows]] (the estimate of a task with subtasks),
  [[openspec:task-operations#Postponed counter]] (counted in days),
  [[openspec:task-operations#Completing, failing and reopening]],
  [[openspec:task-operations#Next occurrence of repeating tasks]],
  [[openspec:task-operations#Undo]], [[openspec:focus-timer#Starting focus]],
  [[openspec:focus-timer#Closing or deleting the focused task]],
  [[openspec:focus-timer#Finding the focused task]] (the same way to recognize a task),
  [[openspec:commands#Command availability]] (the id starts with `open`, so the command is
  available everywhere), [[openspec:settings#Settings changed outside the plugin]],
  [[openspec:main-view#Sort mode]] (unchanged: the boards keep their three orders).
- lat.md sections touched: [[view#Quiet Tasks view]], [[view#Header]], [[view#Header#Collapsing to one line]],
  [[view#Keyboard]], [[view#Phone layout]], [[view#Commands]], [[view#Sort mode]] (a note that
  "What now?" has its own order), [[settings#Settings]], [[data-model#Postponed counter]],
  [[data-model#Manual order]], [[data-model#Actionable task]], [[data-model#Time fields]],
  [[architecture#View#View components]]; new sections for the screen in `view.md`, for a skip and a
  duration tag in `data-model.md`, and for the settings group in `settings.md`.
- Decisions and constraints that bind the area:
  - [[decisions#One view with sections]]: the screen is a layer of the one Quiet Tasks view, not a tab or
    a section of its own; Escape and undo stay with the view.
  - [[decisions#Plain Markdown as the only data store]]: a skip is neither a setting nor a task
    attribute. It is kept in `data.json`; the decision's text has to name it. See `design.md`.
  - [[constraints#Plugin settings sync as one file]]: skips written on one device can be
    overwritten by a settings change on another. Accepted: a lost skip only means the task is
    offered again.
  - [[decisions#Task identity from content]]: tasks have no stored ids, so a skipped task that is
    renamed or re-dated is offered again.
  - [[decisions#Settings never rewrite list files]]: skipping, the hints and both settings write no
    list file.
  - [[decisions#Auto-postpone overdue tasks]]: yesterday's tasks are on today and are candidates;
    the why line names the postponed days, not a number of times.
  - [[decisions#Shelving keeps the date]]: shelved tasks are never suggested, whatever their date.
  - [[decisions#Count top-level tasks in statistics]]: subtasks are steps, so only top-level tasks
    are suggested.
  - [[decisions#Next occurrence as a new copy]]: "Done" on a repeating task creates the copy, which
    is dated later and so is not suggested the same day.
  - [[decisions#Undo by file snapshots]]: "Done", "Do today" and the task menu's entries are undo
    steps; skips are not, because no file changes.
  - [[decisions#Chosen context as a saved filter]] and [[decisions#Contexts stored in the settings]]:
    the context chips are the same choice as the sidebar's, not a second one.
  - [[decisions#Menu button for every context menu]]: the suggested task has a `⋯` button for its
    task menu.
  - [[decisions#Shortcuts named in tooltips]]: every button of the screen names its key.
  - [[decisions#Settings tab from setting definitions]]: the duration tags are a `list` definition
    like the grouping rules.
  - [[decisions#Header steps at measured breakpoints]]: one more header button changes the measured
    widths.
  - [[constraints#Obsidian keymap runs first]] and [[constraints#Input method editors]]: `W` and
    the screen's keys are view keys like `N` and `F`, and are ignored during a composition.
  - [[constraints#Touch devices and small screens]]: no hover and little room; the buttons sit above
    the mobile toolbar and the task menu opens on a long press.
  - [[constraints#Vault files change outside the plugin]]: the suggested task can change or vanish
    while it is shown.
- Code: a pure ranking module (candidates, order, reasons, task length) with unit tests; a
  `WhatNow.svelte` layer mounted by `QxApp.svelte`, with state in `QxViewContext`;
  `src/view/keyboard.ts` (the key `W`, the screen's keys, Escape); `Header.svelte` and the header's
  collapse measurements; the phone `⋯` menu; `src/main.ts` (the command); `src/settings.ts`,
  `src/settings-view.ts` (the group, the duration tags, the saved skips); both locale files.
- File format: none. No task line gets a new field and no list file is written by skipping.
