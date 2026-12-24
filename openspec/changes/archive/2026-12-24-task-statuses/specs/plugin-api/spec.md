## ADDED Requirements

### Requirement: Version 2

`api.version` SHALL be 2, because `status` holds status IDs instead of the words `"open"`, `"done"`
and `"failed"` of version 1.

#### Scenario: Version
- **THEN** `api.version` is `2`

## MODIFIED Requirements

### Requirement: API object

While the plugin is enabled, the plugin instance SHALL have a property `api` with the number
`version` (2) and the functions `ready`, `lists`, `addTask`, `tasks`, `get`, `complete`,
`setStatus`, `update`, `remove`, `pin`, `open` and `on`. `ready()` SHALL return a promise that
resolves once the lists have been read from the vault, reading them if the view was never opened.
`lists()` SHALL return a promise of the names of the lists in the sidebar's order. Every function
except `on` SHALL return a promise and SHALL read the lists first if they have not been read.

#### Scenario: Reach the API
- **GIVEN** the plugin is enabled
- **WHEN** a script evaluates `app.plugins.plugins["quiet-tasks"].api.version`
- **THEN** the result is `2`

#### Scenario: Ready before the view was opened
- **GIVEN** Obsidian was just started, the Quiet Tasks view was not opened and the task folder holds `Inbox.md` and `Work.md`
- **WHEN** a script awaits `api.ready()` and then `api.lists()`
- **THEN** the result is `["Inbox", "Work"]`

#### Scenario: Lists in sidebar order
- **GIVEN** the user dragged `Work` above `Inbox` in the sidebar
- **THEN** `api.lists()` resolves to `["Work", "Inbox"]`

#### Scenario: Query without ready
- **GIVEN** Obsidian was just started and `Inbox.md` holds one open task
- **WHEN** a script awaits `api.tasks()` without calling `api.ready()`
- **THEN** the result holds that task

### Requirement: Stability

The functions, arguments, task fields, error codes, reference forms and section names this
capability describes SHALL keep working in later versions of the plugin while `api.version` is 2.
Later versions MAY add functions, optional arguments, query filters, task fields, values of `status` and `statusType`
and section names without changing `version`. A change that makes a described call behave
differently SHALL raise `version`. Nothing else on the plugin instance is part of the API.

#### Scenario: Version check
- **GIVEN** a script written for version 2
- **WHEN** it evaluates `api.version === 2` in a later version of the plugin that only added functions
- **THEN** the result is `true`

#### Scenario: Documented members
- **THEN** `Object.keys(api)` holds `version`, `ready`, `lists`, `addTask`, `tasks`, `get`, `complete`, `setStatus`, `update`, `remove`, `pin`, `open` and `on`

### Requirement: Task objects

The API SHALL return a task as a plain object that is a copy: it SHALL NOT change when the task
changes later, and changing it SHALL NOT change the task. It SHALL have the fields `id`, `ref`,
`list` (the list's name), `path` (the list file's path), `title`, `status` (the ID of the task's status, such as `"open"`, `"in-progress"`, `"completed"` or
`"failed"`; `"unknown"` for a box no status defines), `statusType` (`"open"`, `"in-progress"`, `"waiting"`, `"completed"`, `"failed"`, `"other"` or `"unknown"`), `date`, `startDate`, `deadline`, `completedAt`, `createdAt` and `waitingSince` (`YYYY-MM-DD` or `null`), `time`
(`HH:mm` or `null`), `repeat` (the repeat rule as written in the file, or `null`), `important`,
`urgent` and `shelved` (booleans), `postponed` (a number), `estimate` and
`spent` (the task's own times in whole minutes, 0 for none), `goals` (the names of the goals the task
names itself), `blockedBy` (the `ref` of each blocker in the lists, for any other the link as written:
`[[Note#^block]]`), `waitingFor` (the people as written: `Bob`, `[[Alice]]`), `links` (the links to notes
and web pages as written), `tags` (an array of tag names without
`#`), `note` (the note's text, lines joined by line breaks; empty if there is none), `blockId` (or
`null`), `parent` (the `id` of the parent task, or `null`) and `subtasks` (an array of task objects).

#### Scenario: Fields of a task
- **GIVEN** `Work.md` holds `- [ ] Call Anna #phone ⏫ 📅 2026-12-07 ⏰ 15:00` with the important flag written as `⏫`
- **WHEN** a script reads the task
- **THEN** it has `list: "Work"`, `title: "Call Anna"`, `status: "open"`, `statusType: "open"`, `date: "2026-12-07"`, `time: "15:00"`, `important: true`, `urgent: false`, `tags: ["phone"]`, `blockId: null`, `parent: null` and `subtasks: []`

#### Scenario: Deadline, times and links of a task
- **GIVEN** the goal `Ship v2`, and `Work.md` holds `- [ ] Draft ^d1` and `- [ ] Review 🗓️ 2026-12-20 [goal::[[Ship v2]]] [blockedBy::[[Work#^d1]]] [waiting::[[Alice]], Bob] [since::2026-12-03] [estimate::1h30m] [spent::20m]` with a link to the note `Plan`
- **WHEN** a script reads `Review`
- **THEN** it has `deadline: "2026-12-20"`, `estimate: 90`, `spent: 20`, `goals: ["Ship v2"]`, `blockedBy: ["Work#^d1"]`, `waitingFor: ["[[Alice]]", "Bob"]`, `waitingSince: "2026-12-03"` and `links: ["[[Plan]]"]`
- **AND** `Draft` has `deadline: null`, `estimate: 0`, `spent: 0`, `waitingSince: null` and four empty arrays

#### Scenario: Status words
- **GIVEN** the lines `- [x] A ✅ 2026-12-05`, `- [-] B`, `- [/] C` and `- [!] D`
- **THEN** `A` has `status: "completed"` and `completedAt: "2026-12-05"`, and `B` has `status: "failed"`
- **AND** `C` has `status: "in-progress"` and `statusType: "in-progress"`, and `D` has `status: "unknown"` and `statusType: "unknown"`

#### Scenario: Subtasks nested
- **GIVEN** the task `Trip` with the subtasks `Book flight` and `Book hotel`
- **WHEN** a script reads `Trip`
- **THEN** its `subtasks` holds two task objects whose `parent` is the `id` of `Trip`

#### Scenario: A copy
- **GIVEN** a script read the open task `Pay rent` into `t`
- **WHEN** the user completes `Pay rent` in the view
- **THEN** `t.status` is still `"open"`
- **WHEN** the script sets `t.title = "x"`
- **THEN** the task's title in the view and in the file is still `Pay rent`

### Requirement: Changing tasks

`complete(ref, done?)` SHALL complete the task, or reopen it when `done` is `false`.
`setStatus(ref, status)` SHALL set the status with that ID (see task-statuses "Setting a status"); an
ID that no status has SHALL be an error (`invalid`). `update(ref, changes)` SHALL
change the given fields of `title`, `list`, `date`, `startDate`, `deadline`, `time`, `repeat`,
`important`, `urgent`, `shelved`, `tags`, `note`, `estimate`, `spent`, `goals`, `blockedBy`,
`waitingFor`, `waitingSince` and `links` (see "Deadline, times and links from a script"), where `null`
removes a date, time or repeat rule and `list` moves the task to the end of that list. `remove(ref)` SHALL delete the task with its subtasks and
note. Each call SHALL behave like the same change made in the view (see task-operations): a
completed repeating task spawns its next occurrence, completing or failing the focused task ends its focus
session, a notice names tasks that are no longer blocked, a changed date follows the postponed counter's
rules, and the call is one undo step. Each function SHALL return a promise of the task's object
after the change (`remove`: of nothing). A task that is already in the asked state SHALL be returned
unchanged without writing the file. An unknown field or a malformed value in `changes` SHALL be an
error (`invalid`) and SHALL change nothing.

#### Scenario: Complete
- **GIVEN** today is 2026-12-05 and `Work.md` holds `- [ ] Pay rent`
- **WHEN** a script awaits `api.complete("Work#Pay rent")`
- **THEN** the line reads `- [x] Pay rent ✅ 2026-12-05` and the result has `status: "completed"` and `completedAt: "2026-12-05"`

#### Scenario: Complete the focused task
- **GIVEN** today is 2026-12-05 and a focus session on `- [ ] Pay rent` in `Work` has run for 18 minutes
- **WHEN** a script awaits `api.complete("Work#Pay rent")`
- **THEN** the line is `- [x] Pay rent [spent::18m] ✅ 2026-12-05`, no session is running, and one undo restores the line

#### Scenario: Complete a blocker
- **GIVEN** `Book payment` is blocked only by the open task `Send invoice`
- **WHEN** a script completes `Send invoice`
- **THEN** a notice says "Book payment is now unblocked"

#### Scenario: Reopen
- **GIVEN** the completed task `Pay rent`
- **WHEN** a script awaits `api.complete("Work#Pay rent", false)`
- **THEN** the task is open again

#### Scenario: Complete a repeating task
- **GIVEN** today is 2026-12-07 and a weekly repeating task `Gym` dated 2026-12-07
- **WHEN** a script awaits `api.complete("Home#Gym")`
- **THEN** `Gym` is completed and an open `Gym` dated 2026-12-14 exists

#### Scenario: Already completed
- **GIVEN** the completed task `Pay rent`
- **WHEN** a script awaits `api.complete("Work#Pay rent")`
- **THEN** the file is not written, no undo step is added and the result has `status: "completed"`

#### Scenario: Mark failed
- **WHEN** a script awaits `api.setStatus("Work#Call back", "failed")`
- **THEN** the task's line starts with `- [-] Call back`

#### Scenario: Update fields
- **GIVEN** today is 2026-12-05 and `Call Anna` in `Work` is dated 2026-12-05
- **WHEN** a script awaits `api.update("Work#Call Anna", { date: "2026-12-08", time: "15:00", urgent: true, tags: ["phone"] })`
- **THEN** the result has `date: "2026-12-08"`, `time: "15:00"`, `urgent: true`, `tags: ["phone"]` and `postponed: 1`

#### Scenario: Remove a date
- **GIVEN** `Call Anna` is dated 2026-12-08 at 15:00
- **WHEN** a script awaits `api.update("Work#Call Anna", { date: null, time: null })`
- **THEN** the task has neither date nor time

#### Scenario: Move to another list
- **GIVEN** the lists `Inbox` and `Work`, and `Call Anna` in `Inbox`
- **WHEN** a script awaits `api.update("Inbox#Call Anna", { list: "Work" })`
- **THEN** `Call Anna` is the last task of `Work` and the result's `ref` is `Work#Call Anna`

#### Scenario: Invalid change
- **WHEN** a script awaits `api.update("Work#Call Anna", { date: "next week", colour: "red" })`
- **THEN** the promise is rejected with an error whose `code` is `invalid` and the task is unchanged

#### Scenario: Remove
- **GIVEN** the task `Trip` with two subtasks and a note
- **WHEN** a script awaits `api.remove("Home#Trip")`
- **THEN** the task, its subtasks and its note are removed from `Home.md`
- **WHEN** the user presses Ctrl+Z in the view
- **THEN** they are restored

#### Scenario: Task not found
- **WHEN** a script awaits `api.complete("Work#No such task")`
- **THEN** the promise is rejected with an error whose `code` is `not-found`

#### Scenario: Start a task
- **WHEN** a script awaits `api.setStatus("Work#Call back", "in-progress")`
- **THEN** the task's line starts with `- [/] Call back`

#### Scenario: Unknown status ID
- **WHEN** a script awaits `api.setStatus("Work#Call back", "done")`
- **THEN** the promise is rejected with an error whose `code` is `invalid` and the task is unchanged

### Requirement: Querying tasks

`tasks(query?)` SHALL return a promise of the tasks that match every filter given in `query`: `list`
(a list name), `tag` (a tag of the task itself, with or without `#`), `status` (a status ID or `"any"`), `statusType` (a status type as in "Task objects";
without `status` and `statusType`, the tasks that count as open), `date` (`"today"`, `"tomorrow"`, a `YYYY-MM-DD` date or
`{ from, to }`: tasks whose date, or range from start date to date, covers a day of it; for a deadline-only task,
its deadline), `unscheduled` (`true`: tasks with neither date, start date nor deadline), `important`, `urgent` and `shelved`
(booleans), and `text` (text contained, ignoring case, in the task's own title, note, tags or list name,
not in its subtasks). The result SHALL hold top-level tasks only,
each with its subtasks, in the sidebar's list order and then the order in the file. With
`subtasks: true`, subtasks SHALL be matched too and returned as results of their own. A list that
does not exist SHALL be an error (`unknown-list`).

#### Scenario: Open tasks by default
- **GIVEN** `Inbox.md` holds the open task `A`, the completed task `B` and the failed task `C`
- **WHEN** a script awaits `api.tasks()`
- **THEN** the result holds only `A`
- **WHEN** it awaits `api.tasks({ status: "any" })`
- **THEN** the result holds `A`, `B` and `C` in this order

#### Scenario: Today's tasks
- **GIVEN** today is 2026-12-05, `A` is dated 2026-12-05, `B` is dated 2026-12-06 and `C` starts on 2026-12-04 and is dated 2026-12-06
- **WHEN** a script awaits `api.tasks({ date: "today" })`
- **THEN** the result holds `A` and `C`

#### Scenario: Date range
- **GIVEN** tasks dated 2026-12-07, 2026-12-10 and 2026-12-15
- **WHEN** a script awaits `api.tasks({ date: { from: "2026-12-07", to: "2026-12-13" } })`
- **THEN** the result holds the tasks dated 2026-12-07 and 2026-12-10

#### Scenario: Filters combined
- **GIVEN** `Work` holds `A #phone` (important), `B #phone` and `C` (important), and `Home` holds `D #phone` (important)
- **WHEN** a script awaits `api.tasks({ list: "Work", tag: "phone", important: true })`
- **THEN** the result holds only `A`

#### Scenario: Unscheduled
- **GIVEN** `A` has no dates, `B` has only a start date and `C` is dated
- **WHEN** a script awaits `api.tasks({ unscheduled: true })`
- **THEN** the result holds only `A`

#### Scenario: Deadline-only task
- **GIVEN** today is 2026-12-05, `A` has only the deadline 2026-12-05 and `B` is dated 2026-12-08 with the deadline 2026-12-05
- **WHEN** a script awaits `api.tasks({ date: "today" })`
- **THEN** the result holds only `A`
- **WHEN** it awaits `api.tasks({ unscheduled: true })`
- **THEN** the result holds neither

#### Scenario: Completed in a list
- **GIVEN** `Work` holds the open task `A` and the completed task `B`
- **WHEN** a script awaits `api.tasks({ list: "Work", status: "completed" })`
- **THEN** the result holds only `B`

#### Scenario: Subtasks nested by default
- **GIVEN** the open task `Trip` with the open subtask `Book flight #travel`
- **WHEN** a script awaits `api.tasks({ tag: "travel" })`
- **THEN** the result is empty
- **WHEN** it awaits `api.tasks({ tag: "travel", subtasks: true })`
- **THEN** the result holds `Book flight`, whose `parent` is the `id` of `Trip`

#### Scenario: Order
- **GIVEN** the sidebar shows `Work` above `Inbox`, `Work.md` holds `A` then `B`, and `Inbox.md` holds `C`
- **THEN** `api.tasks()` resolves to `A`, `B`, `C` in this order

#### Scenario: Unknown list
- **WHEN** a script awaits `api.tasks({ list: "Nope" })`
- **THEN** the promise is rejected with an error whose `code` is `unknown-list`

#### Scenario: By status type
- **GIVEN** `Work` holds `- [ ] A`, `- [/] B` and `- [&] C`
- **WHEN** a script awaits `api.tasks({ statusType: "in-progress" })`
- **THEN** the result holds only `B`
- **WHEN** it awaits `api.tasks()`
- **THEN** the result holds `A`, `B` and `C`
