## Why

"My day" reports progress but never marks the moment a day is finished: the last task is checked,
the bar reaches its end and nothing else happens. The bar itself often cannot reach 100% on a
finished day, because it counts failed tasks and every day of a multi-day task that still runs.
A calm, single line when the day is done gives the day an end, without points or badges.

This is the first of three changes for "daily goals and gentle rewards"; `streak-care` and
`daily-goal` follow and build on it.

## What Changes

- When no open task is left on today and at least one task of today is completed, today's card in
  "My day" shows one line: "Day complete · 7 done" (Chinese: "今日已完成 · 共 7 项"). A check mark in
  front of it is drawn once when the day becomes complete while the view is open. There is no popup,
  sound or confetti.
- The line looks at the whole day: it ignores the search, tag and list filters, the chosen context
  and "Hide completed". Shelved tasks and subtasks do not count.
- A multi-day task that continues after today does not keep the day open; it does so on its last
  day. Failed tasks do not keep the day open and are not counted as done.
- The day progress bar's total leaves out failed tasks and open multi-day tasks that continue after
  the day, so the bar reads 100% exactly when the day is complete (with no filter on).
  **BREAKING** for the figure shown: 1 completed and 1 failed of 4 tasks reads `1/3 (33%)` instead
  of `1/4 (25%)`.
- A new settings section "Motivation" with the toggle 'Show "Day complete"' (on by default). With it
  off, "My day" looks as it does today apart from the bar's total.
- With the system's reduced-motion setting, the line appears without the drawing animation.
- The animation of checking a single task already exists (task-rows "Checking animation") and is not
  changed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: "Day progress" is replaced by "Day progress bar" with the new total (a
  scenario of the old requirement no longer holds, so it is removed and added under a new name);
  new requirement "Day complete".
- `settings`: new requirement "Motivation settings".
- `status-bar`: "Today's progress in the status bar" counts like the new "Day progress bar" (failed tasks
  and multi-day tasks that continue after today leave the total); added when the change met the status
  bar on `v2`.

## Impact

- Requirements: removes [[openspec:planning-boards#Day progress]]; adds
  `[[openspec:planning-boards#Day progress bar]]`, `[[openspec:planning-boards#Day complete]]` and `[[openspec:settings#Motivation settings]]`.
  [[openspec:planning-boards#Tasks on a day]], [[openspec:task-rows#Checking animation]] and
  [[openspec:contexts#Chosen context narrows every board]] are relied on unchanged.
- lat.md sections to update: [[view#Section#Planning boards]], [[settings#Settings]],
  [[data-model#Task dates#Multi-day task]] (what a running multi-day task counts for).
- Decisions and constraints that bind the area:
  [[decisions#Plain Markdown as the only data store]] (nothing new is stored: the line is derived
  from the files, and whether the animation has played is kept in memory only),
  [[decisions#Count top-level tasks in statistics]] (subtasks do not count),
  [[decisions#Shelving keeps the date]] (shelved tasks are not part of the day),
  [[constraints#Touch devices and small screens]] (the line sits in the card, not in the phone header).
- Code: `src/view/boards/DayBoard.svelte` and `src/view/boards/days.ts` (the day's counts),
  `src/settings.ts` and `src/settings-view.ts` (the section and toggle), `src/locales/*.json`,
  `src/styles/`.
- Tests: `test/ui/` component tests for the card, `test/settings.test.ts`.
- Users' files: none are written or changed.
