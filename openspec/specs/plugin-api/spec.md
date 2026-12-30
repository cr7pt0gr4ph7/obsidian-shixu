# plugin-api Specification

## Purpose

The functions the plugin offers to other plugins and to scripts (QuickAdd, Templater, Dataview JS,
the developer console) through `app.plugins.plugins["quiet-tasks"].api`: what they take, what they return,
how a task is referred to, and what stays the same between versions.

## Requirements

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

### Requirement: Task references

Every function that takes a task SHALL accept its `id`, its `ref`, an object `{ list, title }` or a
task object. An `id` SHALL identify the task until the next change event. A `ref` SHALL be
`<list>#^<block id>` for a task with a block id and `<list>#<title>` otherwise, and SHALL identify
the task also after Obsidian restarts, as long as the block id, or list and title, stay the same. A
reference by title SHALL match tasks and subtasks of that list with exactly that title: if one
matches, it is meant; if several match and exactly one of them is open, that one is meant; otherwise
the reference is ambiguous. For an ambiguous reference `get` and `open` SHALL use the first match in
the file, and `complete`, `setStatus`, `update`, `remove` and `pin` SHALL fail with the error
`ambiguous`.

#### Scenario: Ref with a block id
- **GIVEN** `Work.md` holds `- [ ] Review the plan ^review`
- **THEN** the task's `ref` is `Work#^review`
- **WHEN** the user renames the task to `Review the Q1 plan` and restarts Obsidian
- **THEN** `api.get("Work#^review")` resolves to the task with the title `Review the Q1 plan`

#### Scenario: Ref by title
- **GIVEN** `Work.md` holds `- [ ] Call Anna`
- **THEN** the task's `ref` is `Work#Call Anna`, and `api.get("Work#Call Anna")` and `api.get({ list: "Work", title: "Call Anna" })` resolve to it

#### Scenario: Title ref breaks on rename
- **GIVEN** a script stored the ref `Work#Call Anna`
- **WHEN** the user renames the task to `Call Anna back`
- **THEN** `api.get("Work#Call Anna")` resolves to `null`

#### Scenario: Open task preferred
- **GIVEN** `Home.md` holds the completed task `Water plants` and the open task `Water plants`
- **WHEN** a script awaits `api.complete("Home#Water plants")`
- **THEN** the open task is completed

#### Scenario: Ambiguous reference
- **GIVEN** `Home.md` holds two open tasks titled `Call`
- **WHEN** a script awaits `api.remove("Home#Call")`
- **THEN** the promise is rejected with an error whose `code` is `ambiguous` and no task is deleted
- **AND** `api.get("Home#Call")` resolves to the first of the two

#### Scenario: Subtask by title
- **GIVEN** the task `Trip` in `Home` has the subtask `Book flight`
- **THEN** `api.get("Home#Book flight")` resolves to the subtask, with `parent` set to the `id` of `Trip`

#### Scenario: Id after a change
- **GIVEN** a script read the task `Pay rent` and kept its `id`
- **WHEN** no change event has fired since
- **THEN** `api.get(id)` resolves to `Pay rent`

#### Scenario: Task object as reference
- **GIVEN** a script read the open task `Pay rent` into `t`
- **WHEN** it awaits `api.complete(t)`
- **THEN** `Pay rent` is completed

### Requirement: Adding tasks

`addTask(text, options?)` SHALL add a task from quick-add text, parsed like the input of the "New
task" dialog (see quick-add-parsing); `options` MAY hold `list`, `parent` (a task reference: the new
task becomes its last subtask, in the parent's list) and `defaults` (fields used where the text
gives none; values parsed from the text win, tags are combined; see task-operations "Adding a
task"). `addTask(fields)` SHALL add a task from the fields `title` (required, taken literally),
`list`, `parent`, `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `tags`,
`note`, `estimate`, `spent`, `goals`, `blockedBy`, `waitingFor`, `waitingSince`, `links` (see "Deadline,
times and links from a script") and `subtasks` (an array of titles). Without `list` and `parent` the task SHALL go to the list for
tasks from outside (see task-lists "Default list for incoming tasks"). The task SHALL be appended to the end of the
list, as one undo step. Both forms SHALL return a promise of the new task's object. A `list` that does
not exist SHALL be an error (`unknown-list`) and SHALL NOT be created; an empty title SHALL be an
error (`invalid`).

#### Scenario: Add from text
- **GIVEN** the lists `Inbox` and `Work`
- **WHEN** a script awaits `api.addTask("Call Anna #phone", { list: "Work" })`
- **THEN** `Call Anna` is the last task of `Work` with the tag `phone`, and the result has `list: "Work"`, `title: "Call Anna"` and `tags: ["phone"]`

#### Scenario: Defaults and parsed values
- **WHEN** a script awaits `api.addTask("Call Anna #phone", { list: "Work", defaults: { date: "2026-12-06", tags: ["calls"], important: true } })`
- **THEN** the new task has `date: "2026-12-06"`, `important: true` and the tags `phone` and `calls`

#### Scenario: Add from fields
- **WHEN** a script awaits `api.addTask({ title: "Buy milk #1", list: "Inbox", date: "2026-12-06", time: "09:30", urgent: true, tags: ["shop"], note: "2 litres", subtasks: ["Check the fridge"] })`
- **THEN** the new task has the title `Buy milk #1`, `date: "2026-12-06"`, `time: "09:30"`, `urgent: true`, `tags: ["shop"]`, `note: "2 litres"` and one open subtask `Check the fridge`

#### Scenario: Add with deadline, times and links
- **GIVEN** today is 2026-12-05, the goal `Ship v2` and the task `Draft` in `Work` without a block id
- **WHEN** a script awaits `api.addTask({ title: "Review", list: "Work", deadline: "2026-12-20", estimate: "1h30m", goals: ["ship v2"], blockedBy: ["Work#Draft"], waitingFor: ["Bob"], links: ["https://example.com"] })`
- **THEN** the new task has `deadline: "2026-12-20"`, `estimate: 90`, `goals: ["Ship v2"]`, `waitingFor: ["Bob"]`, `waitingSince: "2026-12-05"` and `links: ["https://example.com"]`, `Draft` has a block id, and `blockedBy` holds the `ref` of `Draft`
- **AND** one undo removes the task and the block id

#### Scenario: Subtask of a task
- **GIVEN** the task `Trip` in `Home`
- **WHEN** a script awaits `api.addTask("Book flight", { parent: "Home#Trip" })`
- **THEN** `Book flight` is the last subtask of `Trip` and the result has `list: "Home"`

#### Scenario: Default list
- **GIVEN** the lists `Inbox` and `Work`, "Default list for incoming tasks" is `Inbox`, and the user's previous new task went to `Work`
- **WHEN** a script awaits `api.addTask("Call Anna")`
- **THEN** the task is added to `Inbox`

#### Scenario: Invalid task creates no list
- **GIVEN** "Default list for incoming tasks" is `Errands`, which does not exist yet
- **WHEN** a script awaits `api.addTask({ title: "Call Anna", goals: ["No such goal"] })`
- **THEN** the promise is rejected and `Errands.md` is not created

#### Scenario: Unknown list
- **GIVEN** the lists `Inbox` and `Work`
- **WHEN** a script awaits `api.addTask("Call Anna", { list: "Wrok" })`
- **THEN** the promise is rejected with an error whose `code` is `unknown-list`, and no file is created or changed

#### Scenario: Empty title
- **WHEN** a script awaits `api.addTask({ title: "  " })`
- **THEN** the promise is rejected with an error whose `code` is `invalid`

#### Scenario: Undo in the view
- **GIVEN** the Quiet Tasks view is open and a script added `Call Anna`
- **WHEN** the user presses Ctrl+Z in the view
- **THEN** `Call Anna` is removed again

### Requirement: Querying tasks

`tasks(query?)` SHALL return a promise of the tasks that match every filter given in `query`: `list`
(a list name), `tag` (a tag of the task itself, with or without `#`, ignoring case), `status` (a status ID or `"any"`), `statusType` (a status type as in "Task objects";
without `status` and `statusType`, the tasks that count as open), `date` (`"today"`, `"tomorrow"`, a `YYYY-MM-DD` date or
`{ from, to }`: tasks whose date, or range from start date to date, covers a day of it; for a deadline-only task,
its deadline, and for a completed or failed task without any of these dates, its completion date), `unscheduled` (`true`: tasks with neither date, start date nor deadline), `important`, `urgent` and `shelved`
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

#### Scenario: Tag in another case
- **GIVEN** the open tasks `A #Phone` and `B #phone`
- **WHEN** a script awaits `api.tasks({ tag: "phone" })`
- **THEN** the result holds `A` and `B`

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

#### Scenario: Completed today without a date
- **GIVEN** today is 2026-12-05 and the completed task `A` has only the completion date 2026-12-05
- **WHEN** a script awaits `api.tasks({ status: "completed", date: "today" })`
- **THEN** the result holds `A`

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

### Requirement: Deadline, times and links from a script

`addTask` (as fields and in `defaults`) and `update` SHALL take these fields; an array SHALL replace the
old values, and an empty one SHALL remove them:

| Field | Values |
| --- | --- |
| `deadline`, `waitingSince` | `YYYY-MM-DD`, or `null` to remove it |
| `estimate`, `spent` | Whole minutes or a duration as in the file (`"1h30m"`); `0` or `null` removes it |
| `goals` | Names of goals, ignoring case. A goal the task names already MAY stay when its note is missing |
| `blockedBy` | Task references, or the link `[[Note#^block]]` to a task in a note outside the lists |
| `waitingFor` | People: a name, or a link (`[[Alice]]`) |
| `links` | Links to notes (`[[Note]]`) and web pages (an address, or `[Title](address)`); other text is the note of that name, as in the drawer |

A blocker without a block id SHALL get one, in the same undo step. As in the view, `waitingSince` SHALL
be today when the first person is added without it, and SHALL go with the last person. The names of goals
that do not exist, blockers that are the task itself, its parent or a task blocked by it (directly or
through others), texts that are no person or link, and `waitingSince` without a person SHALL be an error
(`invalid`); a blocker's reference that matches no task or several SHALL be the error `not-found` or
`ambiguous`. An error SHALL change nothing.

#### Scenario: Update deadline and times
- **GIVEN** the task `Review` in `Work` with `🗓️ 2026-12-20` and `[estimate::2h]`
- **WHEN** a script awaits `api.update("Work#Review", { deadline: "2026-12-22", estimate: null, spent: 45 })`
- **THEN** the task has the deadline 2026-12-22, no estimate and `[spent::45m]`, and one undo restores the line

#### Scenario: Update blockers
- **GIVEN** `Review` in `Work` is blocked by `Draft ^d1` in `Work`, and `Pay` in `Home` has no block id
- **WHEN** a script awaits `api.update("Work#Review", { blockedBy: ["Work#^d1", "Home#Pay"] })`
- **THEN** `Review` is blocked by both, its link to `Draft` is unchanged and `Pay` has a block id
- **WHEN** a script awaits `api.update("Work#Review", { blockedBy: [] })`
- **THEN** `Review` is not blocked

#### Scenario: Circular blocker
- **GIVEN** `Review` is blocked by `Draft`
- **WHEN** a script awaits `api.update("Work#Draft", { blockedBy: ["Work#Review"] })`
- **THEN** the promise is rejected with an error whose `code` is `invalid` and no file is written

#### Scenario: Waiting for somebody
- **GIVEN** today is 2026-12-05 and the task `Review`
- **WHEN** a script awaits `api.update("Work#Review", { waitingFor: ["[[Alice]]"] })`
- **THEN** the line has `[waiting::[[Alice]]]` and `[since::2026-12-05]`
- **WHEN** a script awaits `api.update("Work#Review", { waitingFor: [] })`
- **THEN** the line has neither field

#### Scenario: Goals and links
- **GIVEN** the goals `Ship v2` and `Learn piano`, and `Review` names `Ship v2`
- **WHEN** a script awaits `api.update("Work#Review", { goals: ["Learn piano"], links: ["[[Plan]]"] })`
- **THEN** the task has `goals: ["Learn piano"]` and `links: ["[[Plan]]"]`

#### Scenario: Unknown goal
- **GIVEN** no goal `Fly` exists
- **WHEN** a script awaits `api.update("Work#Review", { goals: ["Fly"], estimate: 30 })`
- **THEN** the promise is rejected with an error whose `code` is `invalid` and the task is unchanged

### Requirement: Pinning a task

`pin(ref)` SHALL give the task a block id if it has none (see task-file-format "Block ids written on
request") and return a promise of the task's object, whose `ref` then has the form
`<list>#^<block id>`. It SHALL be one undo step. A task that has a block id SHALL be returned
unchanged without writing the file.

#### Scenario: Pin and rename
- **GIVEN** `Work.md` holds `- [ ] Call Anna`
- **WHEN** a script awaits `api.pin("Work#Call Anna")` and stores the result's `ref`
- **THEN** the `ref` has the form `Work#^qx-` plus six characters
- **WHEN** the user renames the task to `Call Anna back`
- **THEN** `api.get` with the stored `ref` resolves to the task with the title `Call Anna back`

#### Scenario: Already pinned
- **GIVEN** `Work.md` holds `- [ ] Review the plan ^review`
- **WHEN** a script awaits `api.pin("Work#Review the plan")`
- **THEN** the file is not written and the result's `ref` is `Work#^review`

#### Scenario: Pinned task moved to another list
- **GIVEN** a pinned task with the ref `Inbox#^qx-k3m9q2`
- **WHEN** the user moves it to `Work`
- **THEN** its `ref` is `Work#^qx-k3m9q2` and `api.get("Inbox#^qx-k3m9q2")` resolves to `null`

#### Scenario: Undo a pin
- **GIVEN** a script pinned `Call Anna`
- **WHEN** the user presses Ctrl+Z in the view
- **THEN** the task line has no block id again

### Requirement: Opening the view from a script

`open(target)` SHALL make the Quiet Tasks view the active, focused tab, opening it if needed (see
main-view "Opening the view"), and show: for `{ section }` that section, named `all`, `matrix`,
`schedule`, `unscheduled`, `recurring`, `waiting`, `memos`, `day`, `week`, `month`, `goals` or `stats`; for `{ list }`
the section of that list; for `{ task }` the section of the task's list with the task selected and
shown in the detail drawer, its parent expanded if it is a subtask. Without an argument it SHALL
only open the view. It SHALL return a promise that resolves once the view shows the target. An
unknown section SHALL be an error (`invalid`), an unknown list `unknown-list`, an unknown task
`not-found`.

#### Scenario: Open a section
- **GIVEN** a note is the active tab
- **WHEN** a script awaits `api.open({ section: "matrix" })`
- **THEN** the Quiet Tasks view is the active tab and shows "Matrix"

#### Scenario: Open a list
- **WHEN** a script awaits `api.open({ list: "Work" })`
- **THEN** the view shows the section of the list `Work`

#### Scenario: Open a task
- **GIVEN** the completed task `Pay rent` in `Home`, and "Hide completed" is on
- **WHEN** a script awaits `api.open({ task: "Home#Pay rent" })`
- **THEN** the view shows the section of `Home` and the detail drawer shows `Pay rent`

#### Scenario: Open a subtask
- **GIVEN** the task `Trip` in `Home` with the subtask `Book flight`
- **WHEN** a script awaits `api.open({ task: "Home#Book flight" })`
- **THEN** `Trip` is expanded and the detail drawer shows `Book flight`

#### Scenario: Unknown section
- **WHEN** a script awaits `api.open({ section: "quadrant" })`
- **THEN** the promise is rejected with an error whose `code` is `invalid` and the view does not change

### Requirement: Change event

`on("change", callback)` SHALL register a function that is called, without arguments, after tasks or
lists changed: through the API, in the view, by undo, by automatic postponing, or after a change
made outside the plugin was read. Several changes made in one step (a batch action, one API call)
SHALL cause one call. `on` SHALL return a function that removes the callback. An error thrown by a
callback SHALL NOT keep the change from being saved or other callbacks from being called. Callbacks
SHALL be removed when the plugin is disabled.

#### Scenario: Change in the view
- **GIVEN** a script registered a callback with `api.on("change", cb)`
- **WHEN** the user completes a task in the view
- **THEN** `cb` is called once, and `api.get` then resolves to the task with `status: "done"`

#### Scenario: Change outside the plugin
- **GIVEN** a script registered a callback
- **WHEN** the user adds a task line to `Work.md` in the Markdown editor
- **THEN** the callback is called, and `api.tasks({ list: "Work" })` then holds the new task

#### Scenario: One call per batch
- **GIVEN** a script registered a callback
- **WHEN** the user completes five tasks with one batch action
- **THEN** the callback is called once

#### Scenario: Unsubscribe
- **GIVEN** `const off = api.on("change", cb)`
- **WHEN** the script calls `off()` and the user then completes a task
- **THEN** `cb` is not called

#### Scenario: Failing callback
- **GIVEN** two registered callbacks, the first of which throws
- **WHEN** a script awaits `api.complete("Work#Pay rent")`
- **THEN** the promise resolves, the task is completed in the file and the second callback is called

### Requirement: Errors

A function of the API that fails SHALL reject its promise with an `Error` that has a `code`:
`not-found` (no task matches the reference), `ambiguous` (see "Task references"), `unknown-list` or
`invalid` (a missing or malformed argument). `get` SHALL resolve to `null` for a reference that matches
no task instead of failing. A failed call SHALL NOT change any file.

#### Scenario: get resolves to null
- **WHEN** a script awaits `api.get("Work#No such task")`
- **THEN** the result is `null`

#### Scenario: Code on the error
- **WHEN** a script runs `api.complete("Work#No such task").catch(e => e.code)`
- **THEN** the result is `"not-found"`

#### Scenario: Malformed reference
- **WHEN** a script awaits `api.complete(42)`
- **THEN** the promise is rejected with an error whose `code` is `invalid`

### Requirement: Shared state with the view

The API and the Quiet Tasks view SHALL work on the same tasks: a change made through the API SHALL be
shown by an open view without reloading it, and the API SHALL return what the view shows, also
after the plugin was disabled and enabled again while the view was open.

#### Scenario: API change appears in the view
- **GIVEN** the Quiet Tasks view is open on "All"
- **WHEN** a script awaits `api.addTask("Call Anna", { list: "Work" })`
- **THEN** the view shows `Call Anna` under `Work`

#### Scenario: View change is returned by the API
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user renames `Call Anna` to `Call Anna back` in the view
- **THEN** `api.tasks({ text: "back" })` resolves to that task

#### Scenario: After disabling and enabling the plugin
- **GIVEN** the Quiet Tasks view is open, and the user disables and enables the plugin in Obsidian's settings
- **WHEN** a script awaits `app.plugins.plugins["quiet-tasks"].api.addTask("Call Anna", { list: "Work" })`
- **THEN** the open view shows `Call Anna`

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

### Requirement: Version 2

`api.version` SHALL be 2, because `status` holds status IDs instead of the words `"open"`, `"done"`
and `"failed"` of version 1.

#### Scenario: Version
- **THEN** `api.version` is `2`
