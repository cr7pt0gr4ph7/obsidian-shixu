Depends on the change `day-complete` (the "Motivation" section, the day counts helper).

## 1. Streak helper

- [ ] 1.1 In `src/stats.ts`, extract `completionsByDay(store, counted)` (top-level `✅` dates,
      day-off tasks left out) and `streakFrom(day, { counts, isRest, bridge })`, which walks back to
      the earliest counting day without a day limit and returns the streak and whether this week's
      bridged day lies in it. Verify: unit tests for every scenario of "Rest in the streak" and for
      "Long streak".
- [ ] 1.2 Add `longestStreak` and `bestDay` on the same map. Verify: tests for the scenarios of
      "Personal records".
- [ ] 1.3 Use the helper in `computeStats`; choose the card's second line ("Resting today", "1 day
      bridged this week", existing texts). Verify: tests for "Resting today", "Bridged day named" and
      the unchanged scenarios of "Streak and open tasks cards".
- [ ] 1.4 Show the records line below the cards in `src/view/boards/StatsBoard.svelte`; add the
      English and Chinese strings. Verify: component tests for "Records" and "Nothing completed".
- [ ] 1.5 Annotate the code with `@tg: implements::` for
      `[[openspec:statistics-and-reports#Streak and open tasks cards]]`,
      `[[openspec:statistics-and-reports#Rest in the streak]]` and
      `[[openspec:statistics-and-reports#Personal records]]`, and each test with `@tg: verifies::`
      for its scenario.

## 2. Days off

- [ ] 2.1 In `src/store.ts`, add `isDayOffTask(task)` (top-level, exact tag, open or completed,
      dated) and `isDayOff(date)` with a cache dropped when lists or the setting change. Verify:
      tests for the scenarios of "Days off" about which days are days off.
- [ ] 2.2 In `rowsForDay` (`src/view/boards/days.ts`), do not add day-off tasks to today as overdue;
      leave them out of the day counts helper and of the card's open number. Verify: tests for "Past
      day-off task is not on today" and "Not counted in the card".
- [ ] 2.3 In automatic postponing (`src/store.ts`), skip day-off tasks and add only the days from the
      task's date up to yesterday that are not days off. Verify: tests for "Day-off task keeps its
      date", "Days off are not counted", "Date change during days off" and "Rest weekdays are
      counted"; the existing scenarios still pass.
- [ ] 2.4 Annotate the code with `@tg: implements::` for `[[openspec:planning-boards#Days off]]`,
      `[[openspec:planning-boards#Tasks on a day]]` and
      `[[openspec:task-operations#Automatic postponing of overdue tasks]]`, and each test with
      `@tg: verifies::` for its scenario.

## 3. Evening line

- [ ] 3.1 In `DayBoard.svelte`, compute the unfiltered streak for today's card and show the line
      when the conditions of "Streak at risk" hold; re-evaluate on the view's minute tick. Add the
      strings `{{count}}-day streak · complete a task today to keep it` and
      `已连续 {{count}} 天 · 今天完成一项即可延续`. Verify: component tests with a fixed clock for every
      scenario of "Streak at risk".
- [ ] 3.2 Annotate the code with `@tg: implements:: [[openspec:planning-boards#Streak at risk]]` and
      each test with `@tg: verifies::` for its scenario.

## 4. Settings

- [ ] 4.1 Add `restDays: number[]`, `allowMissedDay: boolean`, `dayOffTag: string` and
      `streakReminder: boolean` to `ShixuSettings` (defaults `[]`, `false`, `""`, `true`) and their
      rows to "Motivation" in `src/settings-view.ts`, with validation of the tag and tag suggestions.
      Verify: tests for every scenario of "Streak settings".
- [ ] 4.2 Annotate the code with `@tg: implements:: [[openspec:settings#Streak settings]]` and each
      test with `@tg: verifies::` for its scenario.

## 5. Documentation and checks

- [ ] 5.1 Record in `lat.md/decisions.md` as `Decision` sections: "Streak rest as a rule over days"
      (`motivated_by:: [[decisions#Plain Markdown as the only data store]]`, rejected option: a
      stored freeze), "Days off as tagged tasks" (`motivated_by:: [[decisions#Plain Markdown as the
      only data store]]`, `motivated_by:: [[constraints#Obsidian tag syntax]]`, rejected option:
      dates in `data.json`) and "Days off are not postponed days" (`refines::` or `motivated_by::
      [[decisions#Auto-postpone overdue tasks]]`, as `tg ontology` allows). Add `constrains::
      [[openspec:settings#Streak settings]] {strength: must}` to [[constraints#Obsidian tag syntax]].
- [ ] 5.2 Update `lat.md/view.md` ("Statistics", "Planning boards"), `lat.md/task-lifecycle.md`
      ("Auto-postpone"), `lat.md/data-model.md` ("Postponed counter", a new "Day off" concept under
      "Task dates") and `lat.md/settings.md`, with `defines::` edges to the new requirements; keep
      the capabilities in the files' `openspec:` frontmatter.
- [ ] 5.3 Describe rest days, the day-off tag (with the vacation example line) and the changed
      postponed count in `README.md`, in English and Chinese.
- [ ] 5.4 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 5.5 In Obsidian: set the day-off tag, write a vacation task over past days and restart.
      Verify: the vacation line is unchanged, an older open task gets the reduced postponed count,
      and the streak card bridges the vacation.
- [ ] 5.6 Run `tg check`, `tg ontology check` and `tg trace --gaps` for `statistics-and-reports`,
      `planning-boards`, `task-operations` and `settings`, and close every gap they report.
