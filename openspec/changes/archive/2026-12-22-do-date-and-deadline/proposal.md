## Why

A task has one date. "I will work on it Tuesday, it is due Friday" cannot be said: the user plans
either by the day they will do it and loses the deadline, or by the deadline and finds everything on
the last day. Auto-postpone makes it worse: it moves the one date forward, so a real deadline slides
without a trace.

## What Changes

- A task may carry a **deadline** (`🗓️ YYYY-MM-DD`, Dataview's shorthand for `due`) next to its date.
  The date (`📅` or `⏳`, as chosen by "Date emoji") stays what it is today: the day the task is planned
  for. No existing line changes its meaning.
- The planning boards place a task on its date. The deadline shows as a mark in the row ("Due Fri"),
  highlighted a settable number of days before the deadline and reading "Overdue N days" once it has
  passed.
- Nothing but editing the deadline moves it: auto-postpone, the task menu, quick date buttons, drops
  and batch actions move the date only. "Postponed" keeps meaning that the date moved; a passed
  deadline counts as overdue in the "Postponed" filters and in the statistics.
- A task may have a deadline and no date (deadline-only). It sits on the day of its deadline, is never
  auto-postponed, shows on today once the deadline has passed, and gets a date as soon as the user
  moves it to a day. "Unscheduled" gets the toggle "Show deadline-only tasks" to list these tasks too.
- The drawer and the "New task" dialog get a "Deadline" date input.
- Quick add knows deadline keywords next to a date: `due friday`, `by friday`, `deadline 12/11`;
  `截止周五`, `周五截止`, `周五前`; `bis freitag`, `fällig freitag`, `frist 11.12.`.
- The next occurrence of a repeating task keeps the distance between date and deadline; a repeating
  deadline-only task repeats from its deadline.
- New setting "Warn before a deadline" (days, default 2, 0 = off). The description of "Date emoji"
  explains the deadline emoji and recommends `⏳` for vaults that also use the Tasks plugin.
- With `⏳` as the date emoji, a `📅` date next to a `⏳` date is read as the deadline (the Tasks plugin
  rewrites `🗓️` as `📅`) and written back as `🗓️`. Until now it stayed in the title. With `📅` as the
  date emoji nothing changes.

Not part of this change: a marker on the deadline's day in the planning boards, "completed late" in
reports, deadlines for lists, and the meaning of the start date (`🛫`), which stays the first day of
a multi-day task.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: the deadline attribute, its place in a written line, `📅` beside `⏳`.
- `planning-boards`: where a task with a deadline appears.
- `task-operations`: deadline-only tasks, rescheduling, overdue, next occurrence.
- `task-rows`: the deadline mark.
- `task-detail`, `new-task-dialog`: the "Deadline" input.
- `quick-add-parsing`: deadline keywords.
- `unscheduled-board`, `matrix-board`, `sidebar`: tasks with only a deadline are not unscheduled.
- `settings`: "Warn before a deadline", the hint for "Date emoji".

## Impact

- Requirements added: [[openspec:task-file-format#Deadline attribute]],
  [[openspec:task-operations#Deadline-only tasks]],
  [[openspec:task-operations#Deadlines are never moved by rescheduling]],
  [[openspec:task-operations#Planning a deadline-only task]],
  [[openspec:task-operations#Overdue by deadline]],
  [[openspec:task-operations#Deadline of the next occurrence]], [[openspec:task-rows#Deadline mark]],
  [[openspec:task-detail#Deadline input]], [[openspec:new-task-dialog#Deadline in the dialog]],
  [[openspec:quick-add-parsing#Deadlines]], [[openspec:settings#Deadline warning setting]],
  [[openspec:settings#Date emoji hint for deadlines]].
- Requirements modified: [[openspec:task-file-format#Date attributes in a task line]],
  [[openspec:task-file-format#Selectable date emoji]], [[openspec:task-file-format#Writing task lines]],
  [[openspec:planning-boards#Tasks on a day]], [[openspec:unscheduled-board#Unscheduled board]],
  [[openspec:matrix-board#Dated and undated filter]], [[openspec:sidebar#Section counts]].
- lat.md: [[lat.md/data-model#Data model#Task dates]] (and its "Overdue task"),
  [[lat.md/data-model#Data model#Postponed counter]], [[lat.md/task-lifecycle#Task lifecycle#Rescheduling]]
  and its "Auto-postpone", [[lat.md/task-lifecycle#Task lifecycle#Creating a task#Context defaults]],
  and the settings and view sections for the new setting, toggle and inputs.
- Decisions and constraints that bind the area: [[lat.md/constraints#Constraints#Tasks plugin task format]]
  (knowingly not met for `📅` users, see design), [[lat.md/decisions#Decisions#Tasks plugin emoji syntax with inline fields]],
  [[lat.md/decisions#Decisions#Read leniently, write canonically]],
  [[lat.md/decisions#Decisions#Settings never rewrite list files]],
  [[lat.md/decisions#Decisions#Auto-postpone overdue tasks]], [[lat.md/decisions#Decisions#Shelving keeps the date]],
  [[lat.md/decisions#Decisions#Next occurrence as a new copy]].
- Code: the task model and line codec, auto-postpone, rescheduling and recurrence in `src/store.ts`;
  `src/parser/quickAdd.ts`; rows, drawer, dialog, "Unscheduled", filters in `src/view/`; `src/stats.ts`;
  settings and both locale files (plus German keywords).
- Other picked ideas build on this: richer repeat rules, automation rules ("urgent when due within N
  days"), "What now?", list deadlines.
