## Why

Shixu computes the next occurrence only for `every [N] day|weekday|week|month|year`; any other text
after `🔁` is kept as a custom rule and repeats on the next day. Common repeating work does not fit:

- Chores such as "water the plants every 10 days" should count from the day they were last done, not
  from a fixed schedule (the Tasks plugin's `when done`).
- Meetings and bills fall on set days: "every Monday and Thursday", "every month on the last day",
  "every month on the 2nd Tuesday".
- A series cannot end ("until June 30", "10 sessions"), and one occurrence cannot be skipped without
  completing or failing it.
- A known bug (`bugs-to-fix.md`, "Overdue repeating tasks get their next date counted from today"):
  auto-postpone moves an overdue repeating task to today before it is completed, so its next date is
  counted from the wrong day. `📅 2026-12-03 🔁 every 2 weeks`, completed on 2026-12-05, gets
  2026-12-19 instead of 2026-12-17.

## What Changes

- **Every rule the Tasks plugin understands**, read with the same library (`rrule`) and the same
  pre-processing as the Tasks plugin, so a rule means the same in both. Among them:
  - repeat from completion: `every 10 days when done` (any understood rule can end in `when done`);
  - weekly on one or more weekdays: `every week on Monday, Thursday`, `every tue, fri`,
    `every 2 weeks on Friday`;
  - monthly on days or weekdays: `every month on the 15th`, `every month on the 1st and 15th`,
    `every month on the last`, `every month on the 2nd Tuesday`, `every month on the 2nd last Friday`,
    `every 3 months on the 1st`;
  - yearly on months and days: `every January on the 15th`, `every April and December on the 1st
    and 24th`, `every February on the last`;
  - rules within a day (`every day at 9`, `every 3 hours`), which repeat on the next day, since Shixu
    tasks have dates, not times of repetition.
  Rules are written back in the Tasks plugin's normalized form (`every tue, fri` becomes
  `every week on Tuesday, Friday`). One knowing difference: `every 3 weekdays` keeps Shixu's meaning
  (three working days later), while the Tasks plugin reads it as Monday to Friday of every third week.
- **End of a series**, in the rule as the Tasks plugin writes it: `every week until June 30, 2027`
  (no occurrence after that date) and `every week for 10 times`. For a count, Shixu keeps
  `for 10 times` in the rule as the user's intent and counts down the occurrences left in a field,
  `[repeatLeft::3]`, because each copy would otherwise start counting again. The Tasks plugin documents
  both as unreliable (its `until` drifts by a day, and its count never ends); Shixu ends the series
  exactly.
- **Skip this occurrence**: in the task menu, in the detail drawer and in the batch bar. The skipped
  occurrence stays in the file as a closed line `- [-] … [skipped::yes] ❌ <date>` (the Tasks plugin
  reads it as cancelled), and the next occurrence is inserted after it. Shixu shows it as "Skipped";
  counts, progress, statistics and reports leave it out.
- **Picking a rule**: the repeat selector of the detail drawer and the "New task" dialog offers rules
  derived from the task's date ("Weekly on Tuesday", "Monthly on the 15th", "Monthly on the 3rd
  Tuesday", "Monthly on the last day") and "Custom…", which opens an editor: every N
  days/weeks/months/years, weekday buttons, the day of the month, "Count from completion", an end
  (never, on a date, after N times), a "Rule" text field that takes any rule of the Tasks plugin, and
  a preview of the next three dates. A checkbox "Count from
  completion" under the selector turns `when done` on and off.
- **Quick add** understands the new rules in English and Chinese: `every mon and thu` / `每周一、四` /
  `每周一三五`, `every month on the 15th` / `每月15号`, `every 2nd tuesday` / `每月第2个周二`,
  `every month on the last day` / `每月最后一天` / `每月底`, `every 10 days when done` /
  `每10天 完成后` / `完成后每10天`, `every march 11` / `每年3月11日`, `until 6/30` / `直到6月30日`,
  `3 times` / `共3次`. Any other rule of the Tasks plugin can be typed in the "Rule" field of the
  "Custom repeat" editor.
  `every monday` / `每周一` now write `every week on Monday`, so moving one occurrence does not move
  the series.
- **Display**: rows show the new rules in short form ("↻ Weekly on Mon, Thu", "↻ Monthly on the 2nd
  Tue", "↻ Every 10 days when done", "· until 6/30", "· 3 left"; in Chinese "每周一、四",
  "每月第2个周二", "完成后每10天", "至6/30", "剩3次"). On the Recurring board, every understood rule goes
  into the column of its period ("Every 2 weeks" and "Weekly on Mon, Thu" into "Weekly"); "Custom"
  keeps only rules the plugin does not understand.
- **Auto-postpone and repeating tasks**: auto-postpone leaves open tasks with a repeat rule alone,
  unless the rule counts from completion. Such a task keeps its date, is shown as overdue on today,
  and its next occurrence is counted from its schedule. Custom rules now also roll past today, like
  the others. This resolves the conflict recorded in `bugs-to-fix.md`.
- **Two dates per task** (prepared for the separate change "Deadline and do-date as two dates"): when
  a task has a do-date (`⏳`) and a deadline (`📅`), a rule counting from completion counts the do-date
  from the completion date, and the deadline keeps its distance to it.

Not part of this change:

- A confirmation dialog for postponing every overdue task by hand. The user asked for one ("Move all
  to today" / "Move all except repeating" / "Cancel"), but `v2` has no such action in its interface
  (the store's `postponeAllOverdue` is not called anywhere). The dialog belongs to whichever change
  adds that action, for example the automation rules.
- Recognizing Chinese rules typed by hand in a file (`🔁 每月15号`): they stay custom rules, kept
  verbatim.
- Habit statistics per series (bookmarked idea "Habit tracking"), routines that reset without copies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `recurrence`: the understood rules (every rule of the Tasks plugin), the next date of each, repeat from completion, the end of a
  series, rule names, and the repeat selector with its "Custom…" editor.
- `task-file-format`: repeat rule syntax and its normalized form, the fields `repeatLeft` and
  `skipped`, their place in a written line, and their configurable names.
- `quick-add-parsing`: the new repeat words in English and Chinese; `every monday` writes the weekday.
- `task-operations`: next occurrences respect the end of a series and the completion date; skipping
  an occurrence; skipped occurrences in counts; auto-postpone leaves repeating tasks alone; "Skip" in
  the batch bar; reopening a skipped occurrence.
- `task-rows`: rule names with the end of a series; "Skipped <date>" meta; "Skip this occurrence" in
  the task menu.
- `task-detail`: "Count from completion" and "Skip this occurrence" in the drawer; completing on
  another day counts a `when done` rule from that day.
- `new-task-dialog`: the repeat selector offers the date-derived rules and "Custom…".
- `recurring-board`: columns by the period of every understood rule.
- `settings`: field name inputs and initial names for the three new fields.

## Impact

- Requirements added: [[openspec:recurrence#Weekly repeat on several weekdays]],
  [[openspec:recurrence#Monthly repeat on a day]], [[openspec:recurrence#Repeat from completion]],
  [[openspec:recurrence#End of a series]], [[openspec:recurrence#Repeat selector]],
  [[openspec:recurrence#Custom repeat editor]],
  [[openspec:quick-add-parsing#Repeat on several weekdays]],
  [[openspec:quick-add-parsing#Repeat on a day of the month]],
  [[openspec:quick-add-parsing#Repeat on a day of the year]],
  [[openspec:quick-add-parsing#Repeat from completion words]],
  [[openspec:quick-add-parsing#Series end words]],
  [[openspec:task-operations#Skipping an occurrence]],
  [[openspec:task-operations#Skipped occurrences in counts]].
- Requirements modified: [[openspec:recurrence#Standard repeat rules]],
  [[openspec:recurrence#Next occurrence date]], [[openspec:recurrence#Human-readable rule names]],
  [[openspec:task-file-format#Repeat rule syntax]],
  [[openspec:task-file-format#Status and field attributes]],
  [[openspec:task-file-format#Writing task lines]],
  [[openspec:task-file-format#Configurable field names]],
  [[openspec:quick-add-parsing#Weekly repeat on a weekday]],
  [[openspec:task-operations#Completing, failing and reopening]],
  [[openspec:task-operations#Next occurrence of repeating tasks]],
  [[openspec:task-operations#Automatic postponing of overdue tasks]],
  [[openspec:task-operations#Batch actions]], [[openspec:task-rows#Row meta information]],
  [[openspec:task-rows#Meta of completed tasks]], [[openspec:task-rows#Task menu]],
  [[openspec:task-detail#Dates, time and repeat]],
  [[openspec:task-detail#Completing on another day]], [[openspec:new-task-dialog#Dialog fields]],
  [[openspec:recurring-board#Recurring board]], [[openspec:settings#Markdown field settings]],
  [[openspec:settings#Initial field names]].
- Requirements that stay as they are and that this change must not disturb:
  [[openspec:main-view#Day rollover]] (overdue repeating tasks now keep their dates on a new day),
  [[openspec:planning-boards#My day]] (overdue tasks are shown on today),
  [[openspec:task-operations#Postponed counter]] (an overdue repeating task shows "Postponed N days"
  without a stored counter), [[openspec:task-operations#Undo]] (skipping is one undo step),
  [[openspec:task-file-format#Block ids at the end of task lines]] (the next occurrence of a skipped
  task gets no block id either), [[openspec:task-file-format#Selectable date emoji]].
- lat.md sections touched: [[data-model#Repeat rule]] (the understood rules, series end, skipped
  occurrence), [[data-model#Field names]], [[data-model#Task status]] (skipped as a kind of closed
  task), [[task-lifecycle#Closing and reopening]] (skipping),
  [[task-lifecycle#Rescheduling#Auto-postpone]] (its `-contradicts` edge to
  [[openspec:recurrence#Next occurrence date]] is resolved), [[task-lifecycle#Creating a task#Quick add]],
  [[view]] (repeat selector, Recurring board, rows), and new decisions in `decisions.md`.
- Decisions that bind the area: [[decisions#Next occurrence as a new copy]] (kept; a skip also
  leaves a line), [[decisions#Auto-postpone overdue tasks]] (narrowed: repeating tasks are left
  alone, as [[decisions#Shelving keeps the date]] already does for shelved tasks),
  [[decisions#Tasks plugin emoji syntax with inline fields]], [[decisions#Read leniently, write canonically]]
  (rules are read in any case and written in the Tasks plugin's casing),
  [[decisions#Configurable field names]] (the three new fields are configurable),
  [[decisions#Count top-level tasks in statistics]], [[decisions#Undo by file snapshots]],
  [[decisions#Task identity from content]].
- Constraints: [[constraints#Tasks plugin task format]] (every rule is Tasks plugin syntax; the end
  of a series cannot be, so it is a field), [[constraints#Inline field syntax]],
  [[constraints#Vault files change outside the plugin]].
- Code: a new dependency on `rrule` (the version range the Tasks plugin uses, `^2.8.1`; about 48 KB
  minified), wrapped in `src/parser/dates.ts` (rule reading with the Tasks plugin's pre-processing,
  normalized writing, naming and computing the next date;
  `nextOccurrence`, `humanRepeat`, `canonicalRepeat`), the task line reader and writer, `src/store.ts`
  (`spawnNextRepeatIfNeeded`, `applyAutoPostpone`, a new skip action, batch skip), `src/parser/quickAdd.ts`,
  the repeat selector and a new "Custom repeat" editor under `src/view/` (used by `TaskDetail.svelte`
  and `AddTask.svelte`), `src/view/task/row.ts`, the task menu, the batch bar,
  `src/view/boards/RepeatBoard.svelte`, counting code of the planning boards, statistics and reports,
  field name settings, English and Chinese texts.
- Files: rules written by the plugin may now contain `on …`, `when done`,
  `until …` and `for N times`; lines may carry `[repeatLeft::N]` and `[skipped::yes]`. Existing lines
  are read as before; when a list is saved, understood rules are written in the normalized form.
- Tests: the next-date tests in `test/ui/recurrence.test.ts` that fail with auto-postpone on (see
  `bugs-to-fix.md`) pass with the default settings; the entry is removed from `bugs-to-fix.md`.
