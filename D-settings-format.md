# D: Settings, text, format, API, feature interplay

Base: a checkout of `v2` (009c6fd). Read by code and spec; D-04 was also run against the real parser/matcher. No other tests were run.
`tg check` and `tg ontology check` pass. `tg trace --gaps`: see D-32.

## High

### D-01 Many changes never reach "Activity" (spec-vs-code, high, clear, M)
- Spec: `openspec/changes/activity-log/specs/activity-log/spec.md:5-13`: "SHALL add an entry to the activity log for **every change it makes to tasks** … rescheduling, moving, reordering … **every batch action**". `lat.md/decisions.md` "Activity log next to the undo steps": "Every store operation that pushes an undo step also logs its change".
- Code: 28 operations in `src/store.ts` call `pushUndo` but not `this.log`:
  - drags: `dropInTimeline` 3415, `batchMoveTo` 4786, `batchMoveSubtasks` 4816, `nestTasks` 4847, `batchRescheduleIntoDay` 4881, `batchUpdate` 4914 (group dropped on a matrix quadrant or schedule hour)
  - keys: `moveBlock` 3743, `reorderDayBlock` 3786, `batchSetPriority` 3819 (all Alt+Up/Down)
  - `pasteTasks` 3853, `applyTimetable` 4687 ("Fit my day"), `batchAddGoal` 4533, `setListGoals` 4387
  - `addBlocker` 4079, `removeBlocker`, `addWaiting` 4109, `removeWaiting`, `setWaitingSince`, `answerReceived`, `followUp` 4162, `addLink` 4175, `removeLink`, `reorderItem`, `convertToLink`, `convertToSubtask`
  - `addSpent` 2482 (focus time), and the plugin API's `edit` 3083, `setStatus` 3117, `pin` 3137
- Effect: moving one task through the menu is logged; dragging the same task as part of a selection, dropping it in the timeline or pasting it is not. API completions are missing. Undoing these changes also writes no "Undone" entry.
- Fix: log all of them; new kinds need phrases in `src/history/describe.ts` and both locales. Date/list/status kinds should carry the before/after fields so that "Revert" works. A test that every `pushUndo` step has a log draft would keep it from recurring.

### D-02 In Chinese, "Due date" and "Deadline" have the same label (naming, high, clear, S)
- `src/locales/zh.json`: `common.dueDate` = `截止日期` and `common.deadline` = `截止日期`. Also `settings.dayEmojiDue` = `📅 截止日期`, `dashboard.nextDue` = `最近截止`.
- Shown next to each other in the detail drawer (`src/view/task/TaskDetail.svelte:770` and `:776`) and "New task" (`src/view/modals/AddTask.svelte:406` and `:410`).
- Effect: two date fields with one name; only the emoji/tooltip tells the auto-postponed day from the fixed deadline.
- Fix: rename the planned date in zh (e.g. `计划日期`; `settings.dayEmojiDue`, `dashboard.nextDue`, `settings.sortOrderDesc` likewise) and keep `截止日期` for the deadline. The Chinese wording should be confirmed by a speaker. Do together with D-03.

## Medium

### D-03 "Due" means the planned date in one place and the deadline in another (naming, medium, decision, S-M)
- Planned date is "Due date": `common.dueDate`, `📅 Due date`, sort descriptions ("then due date"), README:121, new-task-dialog spec 41ff, task-detail spec 271.
- Deadline is "Due": row mark `view.deadlineDue` "Due Fri" (task-rows spec 1068), and quick add `due friday` sets the *deadline* (`src/parser/quickAdd.ts:111`).
- Effect: typing `due friday` leaves the field "Due date" empty and fills "Deadline".
- Options: (a) call the planned date "Date" everywhere (recommended; the API, docs/file-format.md and `date:` already do); (b) call the row mark "Deadline Fri" and keep "Due date"; (c) leave it.

### D-04 Search does not know deadlines (spec-vs-code, medium, first part clear S, second part decision M)
- task-operations "Deadline-only tasks" (1163): "Wherever the plugin places, sorts, groups, **filters** or counts tasks by their date … SHALL use the deadline"; "Overdue by deadline" (1241): "SHALL count as overdue **wherever** the plugin shows or counts overdue tasks".
- `src/query/match.ts:140-143` (`date:`), `:267` (`is:overdue`), `:281` (`has:date`) look at `t.due` only. Run on 2026-12-22: `is:overdue` misses `a 🗓️ 2026-01-01`; `date:today` misses `f 🛫 2026-12-22`; `date:none` returns both.
- `docs/search-syntax.md:164-165` and decision "No due operator" say `date:today` "finds the same tasks as the "Today" quick filter". Not true: the filter uses `taskCoversDate` (`src/store.ts:1424`), which includes start-only and deadline-only tasks. But the search-query spec (249-250, 270-272) explicitly says a task without a date has none, "even with a start date": a spec-vs-spec conflict.
- Clear: `is:overdue` should include a passed deadline.
- Decision: `date:` follows `planDate`/`taskCoversDate` like the filter, or the docs drop the claim. And: add a `deadline:` (or `due:`) operator; the decision reserved `due:` "so that a later deadline field can take the name", and that field now exists.
- No open proposal covers it (`search-query-language` only lists the deadline operator as out of scope until the field exists).

### D-05 Newer fields cannot be searched (missing-action, medium, decision, M)
- No query for goal, waiting, blocked/actionable, links, estimate, spent. `is:waiting`, `has:goal`, `is:blocked`, `[waiting::Bob]`, `[order::3]` give an error node; `estimate:30m` is read as plain text.
- The UI already has an "Actionable" filter, goal filters and a "Waiting for" section.
- `docs/search-syntax.md:207` "a field can be copied from a task line into the search box" holds only for important, urgent, shelved, postponed (S docs fix if nothing else is done).
- Options: `is:waiting|blocked|actionable`, `goal:`, `waiting:`, `has:deadline|goal|link|estimate`; or document as not supported. The deferral in the proposal's design.md:45 was "fields that do not exist yet"; they exist now.

### D-06 The script API neither shows nor sets the newer fields (missing-action, medium, decision, M)
- `src/api.ts` `ShixuTask`/`toApiTask` (~162) and its field lists lack deadline, goals, blockedBy, waiting/since, links, estimate, spent, proposed, order. plugin-api spec 41-48, 129-131, 176-181, 236-239 and README 207-248 match the code, so it is a gap in both.
- `api.addTask("Report due friday")` sets a deadline that the returned task does not show.
- The spec's "Stability" allows adding fields without a new version. Options: (a) deadline, estimate, spent now, relations later; (b) everything, relations read-only; (c) leave.

### D-07 API: `unscheduled` and `date` lose deadline-only tasks (spec-vs-code, medium, clear, S)
- plugin-api spec 180 and README:245: `unscheduled` = "neither date nor start date". Code uses `isUnscheduled` (`src/store.ts:1483`), which also excludes tasks with a deadline. `date` (`src/api.ts:251`) ignores the deadline.
- Effect: a deadline-only task is in neither result, and the API gives no hint why.
- Fix: `date` uses the deadline of deadline-only tasks (task-operations 1163), and the spec/README text of `unscheduled` gets "nor deadline".

### D-08 Completing the focused task through the API keeps the timer running (bug, medium, clear, S)
- focus-timer "Closing or deleting the focused task" (339): "Completing or failing the focused task SHALL stop the session and record its time together with the status change".
- `store.toggle` and the batch actions call `this.onClose` (`src/store.ts:3194, 4583, 4617`); `setStatus` (3117-3129, used only by `api.complete`/`api.setStatus`) does not. `followStore` in `src/focus/timer.ts:200` does not look at the status either.
- `setStatus` also skips `reportUnblocked`, so no "is now unblocked" notice appears (task-dependencies 261).
- Fix: share the status change with `toggleTask`.

### D-09 "Move to new task" loses estimate, links, waiting and blockers (spec-vs-code, medium, clear for estimate/links/waiting/blockers; decision for spent, S)
- task-operations 598-603: "SHALL copy the title and **all other attributes** of the subtask's parent (…), except its id, block id, created date and subtasks". `moveToNewTask` (`src/store.ts:3574-3595`) copies goals and deadline but not estimate, links, waiting, since, blockedBy, spent. The bracketed list in the spec predates these fields.
- Decision: copying `spent` counts the same time twice; recommended to leave it out and say so in the spec.

### D-10 Next occurrence drops the start date and subtask priority (spec gap, medium, decision, S)
- `spawnNextRepeatIfNeeded` (`src/store.ts:3965`): a repeating `🛫 2026-12-08 📅 2026-12-10` becomes a single-day task. "Deadline of the next occurrence" keeps the deadline's distance, but the start date is silently dropped. The spec (task-operations 115-120) lists what is kept without mentioning the start date; no decision was found.
- Subtask copies also lose important, urgent, time and repeat; the spec only says "reset to open, without dates". `waiting` is dropped and `shelved` kept, neither is in the spec.
- Options: (a) shift the start date by the same distance as the deadline and keep subtask priority (recommended); (b) keep the behavior and list it in the spec.

### D-11 "Waiting for" is missing from "Default view" (missing-action, medium, clear, S)
- `src/view/sections.ts` `SECTION_NAMES` includes `waiting`, but the dropdown in `src/settings-view.ts:285ff` and settings spec 42-46 list only the others. "Goals", added in the same period, is there.

### D-12 No commands for "Goals", "Waiting for", "Recently deleted", "Activity" (missing-action, medium, clear, S)
- Every other section has one (`src/main.ts:296-303`, `src/commands.ts`; commands spec table). The names `command.openRecentlyDeleted` and `command.openActivity` already exist in both locales and are used nowhere (the only unused keys found).
- Fix: `open-goals`, `open-waiting`, `open-recently-deleted`, `open-activity`, plus spec table and README list.

### D-13 Archiving the open changes would delete text from the specs (spec-vs-spec, medium, clear, S)
- `activity-log`, `recently-deleted-tasks` and `search-query-language` are implemented and shipped but not archived (only manual checks open). Their capabilities are not in `openspec/specs`.
- MODIFIED "Sections" (main-view) of both `activity-log` and `recently-deleted-tasks` omits "Waiting for" and "Goals" (base main-view 63-66), and the `recently-deleted-tasks` version omits "Activity", so archiving them in turn removes sections and scenarios such as "Goals as the default view".
- Fix: rebase both deltas on the current text, then archive. The two remaining sets of manual checks need the user's go-ahead.

### D-14 Spec says block ids are never written on their own, but blockers write them (spec-vs-spec, medium, clear, S)
- task-file-format 553: "SHALL NOT add a block id to a task line on its own. When a script asks …"; README:214 "Nothing else writes block ids".
- task-dependencies and decision "Block ids only on blockers": choosing a blocker writes a block id (without the `sx-` prefix) on the blocker (`src/store.ts` `addBlocker`/`newBlockId`).
- Fix: name the second case in the spec and README (English and Chinese).

### D-15 Field reference docs miss newer fields (docs, medium, clear, S)
- `docs/file-format.md:49-73` lacks `🗓️` deadline, `[estimate::]`, `[spent::]`, though README:95 says it "lists every field and property".
- README token table (113-130) lacks deadline, goal, blockers, waiting/since, estimate/spent, shelved, `➕`.
- README:127 says subtasks are written with a 2-space indent; the default is a tab ("Subtask indentation").

### D-16 README describes an older version (docs, medium, clear, M)
- 23, 29 and the Chinese part: "10 views"; there are more, and "Goals" and "Waiting for" are missing from the table. "Analytics" is called "Statistics" in the UI.
- 355: quick-add languages "Chinese, English, or both"; German exists.
- 171-186: shortcuts lack Space (English part), Alt+Up/Down, Ctrl/Cmd+X/C/V; command lists lack Today panel, cut/copy/paste, move up/down, focus and list-figure commands.
- 121, 126 ff.: "Settings → Markdown fields"; the heading is "Markdown settings" (settings spec 192 agrees with the UI; 822, 839, 843, 937, 1127 use the old name).
- 118 and `settings.fieldPostponedDesc`: "auto-postponed", but moving a task to a later date by hand counts as well (task-operations "Postponed counter").
- 9, 10, 329, 470, 511: links wrapped in `google.com/search?q=…`.

## Low

- **D-17** `shixu_next_due` ignores deadline-only tasks (`src/store.ts:491`; list-figures spec "the earliest date"). task-operations 1163 says wherever tasks are *counted by date* the deadline applies. decision, S: include them, or state the exception.
- **D-18** Copy and paste keeps spent time (`copyForClipboard` spreads the task), as well as proposed, waiting and blockers; the clipboard spec names only what is dropped (block id, postponed, order, created). A pasted copy doubles the spent time in totals, while the next occurrence deliberately starts at none. decision, S (recommended: drop `spent`).
- **D-19** "New task" has a deadline and goals but no estimate, waiting, link or blocker fields; quick add recognizes none of them. The drawer offers all. decision, M. Estimate matters most, since "Fit my day" uses it.
- **D-20** "Toggle batch mode" and "Toggle hide completed" are offered in the palette in "Recently deleted" and "Activity" (`src/view/header/actions.ts:45-54` exclude only month/memos/goals/stats). Batch mode turns on invisibly: `src/view/ShixuApp.svelte:51` hides the bar there. bug, clear, S.
- **D-21** "Search tasks" in "Recently deleted"/"Activity" focuses the history search (`src/commands.ts:141`) instead of switching to "All", as it does for "Goals", which also has its own search box. The spec text (commands 127-130) names only Memos, Goals, Statistics. spec-vs-spec, clear, S.
- **D-22** commands spec table omits `update-list-figures` and `create-list-dashboard` (`src/main.ts:315-333`), although it says "The ids of all the plugin's commands". clear, S.
- **D-23** plugin-api spec 334 and README:215 list section names for `open({section})` without `goals` and `waiting`, which the code accepts. `deleted` and `activity` cannot be opened. clear, S.
- **D-24** Reset dialog of "Field names" (`src/settings-view.ts:498`) lists the names it restores without `order`, `goal` and the goal properties, though it resets them. clear, S.
- **D-25** "Warn before a deadline": invalid input is silently restored, while the neighboring number settings show a notice (`commitDeadlineWarnDays` in `src/settings-view.ts`; settings spec 1103 says "ignored"). The comment and `@tg` of `commitNeglectDays` sit above the wrong function. decision, S (recommended: notice everywhere).
- **D-26** settings spec is stale: "General settings" 13-25 lacks "Goal folder", "Neglected goals", "Warn before a deadline"; "Markdown field settings" 190-230 lacks goal, blockedBy, waiting, since, link; "List property names" 605 lacks the goal property; "Settings changed outside the plugin" 697-731 uses "Smart"/"By time" for "Priority first"/"Date first". clear, S.
- **D-27** task-file-format is incomplete: "Writing task lines" 474-482 does not say where links go (code: after spent, before `✅`); "Repeat rule syntax" 231 lacks `🗓️`, `⛔`, `🎯`, `🔗`, `📑` as markers (the parser handles all, checked); "Space after date emojis" 757 and `settings.insertSpaceAfterDateEmojiDesc` omit `🗓️`; "Configurable field names" 586 omits the newer names. quick-add-parsing 461 refers to a "task-lifecycle" spec that does not exist. clear, S.
- **D-28** Undo labels are lower case ("move …", "complete …") except `linkListGoals`, `editGoal`, `linkGoalTasks_*` ("Undone: Link 3 tasks…"). naming, clear, S.
- **D-29** `activity.revertPartly_one` takes its plural from `count` (the missed ones; `src/view/history.ts:73`) but words it for `reverted`: "Reverted 1 tasks" is possible. bug, clear, S.
- **D-30** Chinese terms: a task is `事项` in most strings but `任务` in about 50, mostly settings and "Goals" (`settings.groupsHeading`, `goals.showTasks`, `view.moveToNewTask`; `将 N 个任务关联到`), sometimes in the same view; `已将 N 条推迟一周` against the command `顺延一周`; half-width `,` and `(…)` in `settings.groupsDesc`, `view.groupsTitle`. naming, decision (which term), M.
- **D-31** `settings.fieldYesDesc` says the value is used for "important and urgent" only; shelved and proposed use it too. The help dialog mentions neither deadlines nor the search operators nor batch mode, links or the focus timer. docs, clear, S.
- **D-32** `tg trace --gaps`: every requirement of the merged specs is implemented and documented. Unverified (scenarios without a linked test): task-lists 14, planning-boards 13, task-file-format 11, task-rows 8, focus-timer 1 ("Status bar item"), quick-add-parsing 1 ("Live preview"). The unimplemented ones belong to open proposals (goal-measure-by-hand, created-date figures, slipping tasks). Partly missing `@tg` links rather than missing tests; not checked one by one. decision, M.
- **D-33** After a list is renamed, "Revert" in "Activity" no longer finds its tasks, and restoring a deleted task creates the list again under its old name (`revertEntry`, `restoreDeleted` look up the old name; `renameList` does not touch either file). Restoring this way follows the spec's letter ("created again if it is gone"). decision, S-M: rewrite the names on rename, or accept.

## Checked and consistent
- Every English and Chinese locale key has its counterpart; placeholders agree; apart from D-12 no unused keys.
- `smartSort`, quick filters, matrix, sidebar counts and statistics all use the deadline rules.
- Parsing of the deadline, goal, link and shelved markers after a custom repeat rule (run).
- Deleted tasks are kept and restored as full task lines, so no field is lost.
- Batch and single completion, deletion with blocker links, list icon/color/order/favorites on rename.
- `manifest.json`, `package.json` and `versions.json` agree on 5.4.4.
- The recurrence/auto-postpone conflict is known (`bugs-to-fix.md`), not repeated here.

## Not covered
- usage-hints, localization and statistics-and-reports specs only skimmed (headings and shared date logic), not checked scenario by scenario; list-figures only "List figures" and "List dashboard".
- Quality of the Chinese wording by a native reader; German quick-add words beyond the deadline keywords, and German date words in the search language.
- The full text of `docs/internals/search.md`; the import spec against the import script (only skimmed).
- Behavior in a running Obsidian; no finding was reproduced in the UI.
- How the branches of PR 118 and PR 120 change these findings.
