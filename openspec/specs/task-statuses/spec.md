# task-statuses Specification

## Purpose

Defines task statuses: the statuses the user defines with their boxes, symbols and types, what each type means to the plugin, the default statuses, unknown boxes, the "Task statuses" settings page and the status menu.

## Requirements

### Requirement: Status definitions

The plugin SHALL keep a list of task statuses in its settings. Each status SHALL have an ID, one or
more boxes (a box is one character between `[` and `]`), a symbol, a label and a type. A task line
whose box is one of a status's boxes SHALL have that status; the plugin SHALL write a status as its
first box. Each box SHALL belong to at most one status, and IDs SHALL be unique.

#### Scenario: Read by any of its boxes
- **GIVEN** the status `completed` has the boxes `x` and `X`
- **WHEN** the plugin reads `- [X] a`
- **THEN** `a` has the status `completed`

#### Scenario: Written as the first box
- **GIVEN** the status `completed` has the boxes `x` and `X`
- **WHEN** a list with the task `- [X] a` is saved
- **THEN** the task is written as `- [x] a`

#### Scenario: A status of the user
- **GIVEN** the user added the status `review` with the box `r`, the label "Review" and the type "In progress"
- **WHEN** the plugin reads `- [r] Check draft`
- **THEN** `Check draft` has the status "Review" and is saved as `- [r] Check draft`

### Requirement: Status types

Every status SHALL have one of the types Open, In progress, Waiting/Blocked, Completed, Failed,
Non-task and Other; a box that no status defines SHALL have the type Unknown. A task whose status
has the type Open, In progress, Waiting/Blocked, Other or Unknown SHALL count as open wherever the
plugin tells open tasks from completed and failed ones: in counts and badges, in filters, for
"Hide completed", for subtask counts, for blockers, for overdue and for auto-postpone. A task whose
status has the type Completed SHALL count as completed, one of the type Failed as failed.

#### Scenario: In progress counts as open
- **GIVEN** the list `Work` with `- [ ] a`, `- [/] b` and `- [x] c ✅ 2026-12-05`
- **THEN** the sidebar shows 2 open tasks for `Work`
- **AND** with "Hide completed" on, `a` and `b` are shown

#### Scenario: Subtask in progress is not done
- **GIVEN** a task with the subtasks `- [/] a`, `- [x] b` and `- [ ] c`
- **THEN** its row shows `1/3`

#### Scenario: Waiting task is auto-postponed
- **GIVEN** today is 2026-12-10, auto-postpone is on and `Work.md` holds `- [&] Ask Bob 📅 2026-12-08`
- **WHEN** the view is opened
- **THEN** the line becomes `- [&] Ask Bob 📅 2026-12-10 [postponed::2]`

#### Scenario: Blocker in progress still blocks
- **GIVEN** `- [/] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]` in the list `Work`
- **THEN** `b` is blocked

### Requirement: Default statuses

A new installation, and an installation that has no saved statuses, SHALL have these statuses, in
this order:

| ID | Boxes | Label | Type |
| --- | --- | --- | --- |
| `open` | ` ` (space) | To do | Open |
| `in-progress` | `/` | In progress | In progress |
| `waiting` | `&` | Waiting | Waiting/Blocked |
| `scheduled` | `<` | Scheduled | Open |
| `unclear` | `?` | Unclear | Open |
| `completed` | `x`, `X` | Completed | Completed |
| `failed` | `-` | Failed | Failed |

A task line without a box SHALL have the status `open`. The labels of these seven IDs SHALL follow
the interface language until the user changes them. The statuses `open`, `completed` and `failed`
SHALL NOT be deleted and SHALL keep their types.

#### Scenario: Default boxes
- **WHEN** the plugin reads `- [ ] a`, `- [/] b`, `- [&] c`, `- [<] d`, `- [?] e`, `- [x] f` and `- [-] g`
- **THEN** their statuses are "To do", "In progress", "Waiting", "Scheduled", "Unclear", "Completed" and "Failed"

#### Scenario: Scheduled and unclear are open
- **GIVEN** `- [<] d` and `- [?] e`
- **THEN** both count as open, with the type Open

#### Scenario: Labels follow the language
- **GIVEN** the interface language is Chinese and the user did not change the labels
- **THEN** the status `in-progress` is labeled "进行中"

### Requirement: Unknown boxes

A task line with a box that no status defines SHALL be read as a task with the type Unknown, and the
box SHALL be written back unchanged. Its row's circle SHALL show the character of the box, and the
status SHALL be named "Unknown" wherever a label is shown.

#### Scenario: Kept on save
- **WHEN** a list with the task `- [!] Call the bank` is saved
- **THEN** the task is written as `- [!] Call the bank`

#### Scenario: Shown with its character
- **GIVEN** the task `- [*] Idea for the talk`
- **THEN** its row shows `*` in the circle, and the task counts as open

#### Scenario: Deleted status
- **GIVEN** the user deletes the status "Scheduled" while `Work.md` holds `- [<] d`
- **THEN** no file is changed, and `d` is shown with `<` in its circle

### Requirement: Status symbols

The symbol of a status SHALL be the name of an icon of Obsidian's icon set, or SVG text that the
user pasted or loaded from a file on the "Task statuses" page. The row's circle SHALL show the
symbol of the task's status in the color of its list; the status `open` SHALL show an empty circle.
SVG text SHALL be shown without scripts, event handlers and references to other files or addresses.

#### Scenario: Icon name
- **GIVEN** the status "Review" has the symbol `eye`
- **THEN** the circle of `- [r] Check draft` shows the eye icon

#### Scenario: SVG from a file
- **WHEN** the user loads an SVG file as the symbol of "Review"
- **THEN** the circle of tasks with that status shows the drawing

#### Scenario: Unsafe SVG
- **WHEN** the user pastes SVG text that contains a `<script>` element and an `onload` attribute
- **THEN** the symbol is shown without them

### Requirement: Task statuses page

"Markdown settings" SHALL have a row "Task statuses" directly below "Field names" that opens the page
"Task statuses" (see settings, "Settings pages"). The page SHALL list the statuses in their order, each with its symbol, label, ID,
boxes and type, and SHALL let the user add, change, reorder and delete statuses. An ID that is
empty or already used, an empty list of boxes, a box that is not exactly one character and a box
that another status has SHALL be rejected with a notice, and the previous value SHALL be kept.
Changing or deleting a status SHALL NOT change any list file.
The symbol SHALL be drawn like the circle of a task row: filled for the types Completed and Failed, an
outline otherwise. The inputs and buttons SHALL have the same places and sizes in every row, whatever
the values.

#### Scenario: Symbols like in the task lists
- **THEN** the page shows the symbols of "Completed" and "Failed" on a filled circle and those of the other default statuses in an outlined one

#### Scenario: Open the page
- **WHEN** the user clicks "Task statuses" below "Field names" under "Markdown settings"
- **THEN** the page lists "To do", "In progress", "Waiting", "Scheduled", "Unclear", "Completed" and "Failed"

#### Scenario: Add a status
- **WHEN** the user adds a status with the ID `review`, the box `r`, the label "Review" and the type "In progress"
- **THEN** `- [r] Check draft` is shown as "Review", and the status menu offers "Review"

#### Scenario: Box already used
- **WHEN** the user enters `/` as a box of the status "Review"
- **THEN** a notice is shown and the boxes of "Review" stay as they were

#### Scenario: Built-in statuses cannot be deleted
- **THEN** "To do", "Completed" and "Failed" have no delete button and their type cannot be changed

#### Scenario: Reorder
- **WHEN** the user moves "Waiting" above "In progress"
- **THEN** the status menu lists "Waiting" before "In progress"

### Requirement: Status menu

Holding the pointer down on a row's circle for half a second, a long press on it and a right-click
on it SHALL open the status menu instead of toggling the task. The menu SHALL start with the small,
grayed out heading "Task status", which cannot be picked, and SHALL list every status in
the order of the "Task statuses" page with its symbol and label, statuses of the type Other after a
separator, and SHALL mark the task's status. Statuses of the type Non-task SHALL NOT be offered. The
task menu SHALL offer the same statuses under "Status", the detail drawer SHALL show the status as
a control that opens the menu, and the batch bar SHALL offer "Status" for the selected tasks. A long
press on the rest of a row SHALL still open the task menu.

#### Scenario: Hold the circle
- **WHEN** the user holds the mouse button down on the circle of `- [ ] a` for half a second
- **THEN** the status menu opens with "To do" marked, and `a` is not completed

#### Scenario: Heading
- **WHEN** the user right-clicks the circle of `- [ ] a`
- **THEN** the status menu starts with the heading "Task status", grayed out, and clicking it changes nothing

#### Scenario: Pick a status
- **WHEN** the user picks "In progress" in the status menu of `- [ ] a`
- **THEN** the line becomes `- [/] a`

#### Scenario: Long press on a phone
- **GIVEN** a phone
- **WHEN** the user long-presses the circle of a row
- **THEN** the status menu opens
- **WHEN** the user long-presses the title of the row
- **THEN** the task menu opens, with the entry "Status"

#### Scenario: Several tasks
- **GIVEN** batch mode with `a` and `b` selected
- **WHEN** the user picks "Status" → "Waiting" in the batch bar
- **THEN** both lines start with `- [&]`, in one undo step

#### Scenario: Status in the drawer
- **WHEN** the user opens `- [/] a` in the detail drawer
- **THEN** the drawer shows "In progress" with its symbol, and clicking it opens the status menu

### Requirement: Setting a status

Setting a status of the type Completed SHALL complete the task as clicking the circle does: it sets
the completion date and creates the next occurrence of a repeating task. Setting a status of the
type Failed SHALL set the failure date and create no next occurrence. Setting any other status SHALL
remove the completion date and write no date. Setting a status SHALL be one undo step, and setting
the status a task already has SHALL change nothing. The next occurrence of a repeating task and its
subtasks SHALL have the status `open`.

#### Scenario: Start a task
- **WHEN** the user sets `- [ ] Review 📅 2026-12-05 🔁 every week` to "In progress"
- **THEN** the line becomes `- [/] Review 📅 2026-12-05 🔁 every week` and no other task is created

#### Scenario: Complete from the menu
- **GIVEN** today is 2026-12-05
- **WHEN** the user sets `- [/] Review 📅 2026-12-05 🔁 every week` to "Completed"
- **THEN** the list holds `- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05` followed by `- [ ] Review 📅 2026-12-12 🔁 every week`

#### Scenario: Back from completed
- **WHEN** the user sets `- [x] a ✅ 2026-12-05` to "Waiting"
- **THEN** the line becomes `- [&] a`

#### Scenario: Fail from the menu
- **GIVEN** today is 2026-12-05
- **WHEN** the user sets `- [/] a` to "Failed"
- **THEN** the line becomes `- [-] a ❌ 2026-12-05`

### Requirement: Tasks of the type Other

A task whose status has the type Other SHALL never be overdue: its date SHALL NOT be highlighted, it
SHALL NOT be shown under "Overdue" or as overdue on today, and auto-postpone SHALL leave it alone.

#### Scenario: Not overdue
- **GIVEN** today is 2026-12-10, auto-postpone is on, and the user added the status "Idea" with the box `I` and the type Other
- **WHEN** the view is opened with `- [I] Podcast 📅 2026-12-08` in `Home.md`
- **THEN** the line is unchanged, and the quick filter "Overdue" does not show `Podcast`

### Requirement: Non-task lines

A line whose status has the type Non-task SHALL stay in its place in the list file with its note and
subtasks, and SHALL NOT be shown on any board or counted in any count, statistic or report.

#### Scenario: Left out
- **GIVEN** the user added the status "Quote" with the box `"` and the type Non-task, and `Home.md` holds `- [ ] a`, `- ["] Said by Anna` and `- [ ] b`
- **THEN** the list `Home` shows `a` and `b` and counts 2 open tasks
- **WHEN** the user completes `a`
- **THEN** `Home.md` still holds `- ["] Said by Anna` between `a` and `b`

### Requirement: Status types in Priority first

In the sort mode "Priority first", among tasks that count as open, tasks whose status has the type In
progress SHALL come first and tasks whose status has the type Waiting/Blocked last; within each of
the three groups the order SHALL be as before.

#### Scenario: In progress first, waiting last
- **GIVEN** the open tasks `- [&] a`, `- [ ] b` and `- [/] c` without dates or priority, in this order
- **WHEN** the sort mode is "Priority first"
- **THEN** they are shown as `c`, `b`, `a`
