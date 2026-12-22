## Why

The streak in "Statistics" counts consecutive days with a completion and ends silently on the first
day without one: a weekend, a sick day or a vacation resets weeks of steady work to zero. A streak
that punishes rest pushes users to invent a task on a day off, which is the opposite of the plugin's
calm tone. The streak should survive planned rest and one slip, and say so.

This is the second of three changes for "daily goals and gentle rewards". It builds on
`day-complete` (the "Motivation" settings section and the rules of the day progress) and provides the
streak rules that `daily-goal` reuses.

## What Changes

- **Rest days:** weekdays chosen under "Rest days" (none by default) neither break the streak nor
  are needed for it. A completion on a rest day still counts.
- **One missed day a week:** with "Allow one missed day a week" on (off by default), one day without
  a completion per week (Monday to Sunday) does not break the streak.
- **Days off:** a task with the tag set under "Day-off tag" (empty by default; e.g.
  `- [ ] Vacation #off 🛫 2026-12-24 📅 2026-12-31`) makes every day it covers a day off, which works
  like a rest day. Such a task is a marker, not work: it stays on its days, is never moved to today,
  and does not count in the day's open number, the day progress, "Day complete" or the streak.
- **Vacation pause:** days off are not added to a task's postponed count when overdue tasks are
  moved to today. **BREAKING** for the counter's meaning: it counts the days a task slipped on
  which the user was not off.
- **Streak card:** on a rest day or day off without a completion it reads "Resting today"
  ("今天休息"); when this week's missed day was used, "1 day bridged this week" ("本周已跳过 1 天").
- **Evening line:** from 18:00, with a streak of 3 days or more, nothing completed today and no
  rest to save it, today's card in "My day" shows "5-day streak · complete a task today to keep it"
  ("已连续 5 天 · 今天完成一项即可延续"). It has its own toggle (on by default).
- **Records:** below the cards, "Statistics" shows "Longest streak: 21 days · Best day: 9"
  ("最长连续 21 天 · 单日最多 9 项").
- The streak is no longer cut off at 365 days.

Nothing is stored besides the settings: rest days and the bridged day are rules over the completion
dates, and days off are ordinary task lines.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `statistics-and-reports`: "Streak and open tasks cards" changes; new requirements "Rest in the
  streak" and "Personal records".
- `planning-boards`: "Tasks on a day" changes for day-off tasks; new requirements "Days off" and
  "Streak at risk".
- `task-operations`: "Automatic postponing of overdue tasks" skips day-off tasks and does not count
  days off.
- `settings`: new requirement "Streak settings".

## Impact

- Requirements: modifies [[openspec:statistics-and-reports#Streak and open tasks cards]],
  [[openspec:planning-boards#Tasks on a day]] and
  [[openspec:task-operations#Automatic postponing of overdue tasks]]; adds
  `[[openspec:statistics-and-reports#Rest in the streak]]`,
  `[[openspec:statistics-and-reports#Personal records]]`, `[[openspec:planning-boards#Days off]]`,
  `[[openspec:planning-boards#Streak at risk]]` and `[[openspec:settings#Streak settings]]`.
  Relies on `[[openspec:settings#Motivation settings]]`, `[[openspec:planning-boards#Day complete]]`
  and `[[openspec:planning-boards#Day progress bar]]` of the change `day-complete`, and on
  [[openspec:main-view#Day rollover]], [[openspec:task-operations#Postponed counter]] and
  [[openspec:contexts#Counts in a chosen context]] unchanged.
- lat.md sections to update: [[view#Section#Statistics]], [[view#Section#Planning boards]],
  [[task-lifecycle#Rescheduling#Auto-postpone]], [[data-model#Postponed counter]],
  [[data-model#Tag]], [[settings#Settings]].
- Decisions and constraints that bind the area:
  [[decisions#Plain Markdown as the only data store]] (days off must not live in `data.json`),
  [[decisions#Auto-postpone overdue tasks]] and [[data-model#Postponed counter]] (the counter's
  meaning changes; a new decision records it),
  [[decisions#Next occurrence as a new copy]] (there is nothing to pause for repeating tasks),
  [[decisions#Count top-level tasks in statistics]],
  [[decisions#Freeze defaults on first launch]] (the day-off tag has no language-dependent default),
  [[decisions#Settings never rewrite list files]] (changing the tag rewrites nothing),
  [[constraints#Obsidian tag syntax]] (the day-off tag must be a valid tag).
- Code: `src/stats.ts` (a streak helper shared with `daily-goal` and later habit tracking, records),
  `src/store.ts` (auto-postponing, day-off tasks), `src/view/boards/days.ts`, `DayBoard.svelte`,
  `StatsBoard.svelte`, `src/settings.ts`, `src/settings-view.ts`, `src/locales/*.json`.
- Tests: `test/stats.test.ts`, `test/store.test.ts`, `test/ui/`, `test/settings.test.ts`.
- Users' files: the plugin writes nothing new. Day-off tasks are lines the user writes; they are no
  longer rewritten by automatic postponing.
