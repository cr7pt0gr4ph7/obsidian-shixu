## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Task objects

The API SHALL return a task as a plain object that is a copy: it SHALL NOT change when the task
changes later, and changing it SHALL NOT change the task. It SHALL have the fields `id`, `ref`,
`list` (the list's name), `path` (the list file's path), `title`, `status` (`"open"`, `"done"` or
`"failed"`), `date`, `startDate`, `deadline`, `completedAt`, `createdAt` and `waitingSince` (`YYYY-MM-DD` or `null`), `time`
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
- **THEN** it has `list: "Work"`, `title: "Call Anna"`, `status: "open"`, `date: "2026-12-07"`, `time: "15:00"`, `important: true`, `urgent: false`, `tags: ["phone"]`, `blockId: null`, `parent: null` and `subtasks: []`

#### Scenario: Deadline, times and links of a task
- **GIVEN** the goal `Ship v2`, and `Work.md` holds `- [ ] Draft ^d1` and `- [ ] Review 🗓️ 2026-12-20 [goal::[[Ship v2]]] [blockedBy::[[Work#^d1]]] [waiting::[[Alice]], Bob] [since::2026-12-03] [estimate::1h30m] [spent::20m]` with a link to the note `Plan`
- **WHEN** a script reads `Review`
- **THEN** it has `deadline: "2026-12-20"`, `estimate: 90`, `spent: 20`, `goals: ["Ship v2"]`, `blockedBy: ["Work#^d1"]`, `waitingFor: ["[[Alice]]", "Bob"]`, `waitingSince: "2026-12-03"` and `links: ["[[Plan]]"]`
- **AND** `Draft` has `deadline: null`, `estimate: 0`, `spent: 0`, `waitingSince: null` and four empty arrays

#### Scenario: Status words
- **GIVEN** the lines `- [x] A ✅ 2026-12-05` and `- [-] B`
- **THEN** `A` has `status: "done"` and `completedAt: "2026-12-05"`, and `B` has `status: "failed"`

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

### Requirement: Adding tasks

`addTask(text, options?)` SHALL add a task from quick-add text, parsed like the input of the "New
task" dialog (see quick-add-parsing); `options` MAY hold `list`, `parent` (a task reference: the new
task becomes its last subtask, in the parent's list) and `defaults` (fields used where the text
gives none; values parsed from the text win, tags are combined; see task-operations "Adding a
task"). `addTask(fields)` SHALL add a task from the fields `title` (required, taken literally),
`list`, `parent`, `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `tags`,
`note`, `estimate`, `spent`, `goals`, `blockedBy`, `waitingFor`, `waitingSince`, `links` (see "Deadline,
times and links from a script") and `subtasks` (an array of titles). Without `list` and `parent` the task SHALL go to the list the
previous new task went to, otherwise to the first list. The task SHALL be appended to the end of the
list, as one undo step. Both forms SHALL return a promise of the new task's object. A list that does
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
- **GIVEN** the lists `Inbox` and `Work`, and the user's previous new task went to `Work`
- **WHEN** a script awaits `api.addTask("Call Anna")`
- **THEN** the task is added to `Work`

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

### Requirement: Changing tasks

`complete(ref, done?)` SHALL complete the task, or reopen it when `done` is `false`.
`setStatus(ref, status)` SHALL set `"open"`, `"done"` or `"failed"`. `update(ref, changes)` SHALL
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
- **THEN** the line reads `- [x] Pay rent ✅ 2026-12-05` and the result has `status: "done"` and `completedAt: "2026-12-05"`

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
- **THEN** the file is not written, no undo step is added and the result has `status: "done"`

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
