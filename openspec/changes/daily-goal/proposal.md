## Why

"At least one completion" is the only bar the plugin knows: the streak counts it and the heatmap's
first shade marks it. Users who want a steadier pace ("three things a day") have no way to say so
and to see at a glance whether today has reached it.

This is the third of three changes for "daily goals and gentle rewards". It builds on `day-complete`
(the "Motivation" settings section) and `streak-care` (the streak rules and days off).

## What Changes

- A setting "Daily goal" under "Motivation": "Off" (the default) or 1 to 10 tasks a day.
- With a goal set, the header of today's card in "My day" shows a small ring next to the number of
  open tasks. It fills with the tasks completed today and closes with a check mark when the goal is
  reached. Its tooltip reads "Daily goal: 3 of 5 done" ("每日目标：已完成 3/5 项"), then "Daily goal
  reached" ("已达成每日目标"). More completions change nothing: the goal is a threshold, not a score.
- In "My month", days that reached the goal carry a small marker on top of the unchanged shading;
  the legend explains it and the day's tooltip ends with "· goal reached".
- The streak card of "Statistics" keeps its number (days with a completion) and names the goal
  streak in its second line: "Goal reached 4 days in a row" ("连续 4 天达成目标"). The goal streak
  follows the same rest days, missed day and days off as the streak.
- Past days are judged by the goal as it is set now; no history of goals is kept.
- With the goal off, none of this is shown.

The interface calls this "Daily goal" / "每日目标". Planned quarterly goals that tasks link to need a
different name.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: new requirements "Daily goal ring" and "Goal days in the heatmap".
- `statistics-and-reports`: new requirement "Goal streak".
- `settings`: new requirement "Daily goal setting".

## Impact

- Requirements: adds `[[openspec:planning-boards#Daily goal ring]]`,
  `[[openspec:planning-boards#Goal days in the heatmap]]`,
  `[[openspec:statistics-and-reports#Goal streak]]` and `[[openspec:settings#Daily goal setting]]`.
  Relies on [[openspec:planning-boards#My month heatmap]], [[openspec:planning-boards#My day]] and
  [[openspec:contexts#Counts in a chosen context]] unchanged, and on
  `[[openspec:statistics-and-reports#Rest in the streak]]`, `[[openspec:planning-boards#Days off]]`
  and the changed [[openspec:statistics-and-reports#Streak and open tasks cards]] of `streak-care`.
- lat.md sections to update: [[view#Section#Planning boards]], [[view#Section#Statistics]],
  [[settings#Settings]].
- Decisions and constraints that bind the area:
  [[decisions#Plain Markdown as the only data store]] (the goal is a setting; no per-day results or
  goal history are stored), [[decisions#Count top-level tasks in statistics]] (subtasks do not count
  toward the goal), [[decisions#Auto-postpone overdue tasks]] (why "clear the day" cannot be a goal
  with a history), [[constraints#Touch devices and small screens]] (the ring sits in the card
  header, and its text is available without hovering).
- Code: `src/view/boards/DayBoard.svelte`, `src/view/boards/MonthBoard.svelte`, `src/stats.ts`
  (the streak helper with "goal day" as the counting rule), `src/view/boards/StatsBoard.svelte`,
  `src/settings.ts`, `src/settings-view.ts`, `src/locales/*.json`, `src/styles/`.
- Tests: `test/stats.test.ts`, `test/ui/`, `test/settings.test.ts`.
- Users' files: none are written or changed.
