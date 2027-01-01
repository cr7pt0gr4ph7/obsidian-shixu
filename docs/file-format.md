# File format

Quiet Tasks keeps everything in plain Markdown files that you can edit in any editor. Each kind of file has its own
folder, which you can change in the [settings](settings.md).

| Setting | Default folder | Each file is |
| --- | --- | --- |
| **Task folder** | `Projects/Tasks` | A list of tasks. Subfolders are fine: `Work/Projects.md` is the list "Work/Projects". |
| **Goal folder** | `Projects/Goals` | A [goal](#goal-files) that tasks can link to. |
| **Memo folder** | `Projects/Memos` | A memo: an ordinary note without special syntax. Its subfolder is its category. |
| **Template folder** | `Projects/Templates` | A [template](#templates) for tasks (in `Tasks`) or lists (in `Lists`). |

If Obsidian was set to Chinese when Quiet Tasks first started, the folders and field names have Chinese defaults instead.
You can reset the field names to the defaults of the plugin's current language under
**Settings → Quiet Tasks → Folders & files → Field names** with **Reset to defaults**.

## List files

```md title="Projects/Tasks/Work.md"
---
icon: briefcase
color: teal
---
# Work

- [ ] Prepare the review #work 📅 2026-12-10 ⏰ 14:00
  > A note on the task
	- [x] Collect the numbers ✅ 2026-12-08
	- [ ] Draft the slides
- [ ] Team sync 📅 2026-12-11 🔁 every week
- [-] Vendor demo ❌ 2026-12-07
```

- **Properties** at the top are optional and [set up the list](#list-properties).
- **The heading** is the list's name. Quiet Tasks rewrites it to match the file name.
- **Tasks** start with `- [ ]` when open, `- [x]` when completed and `- [-]` when failed. A plain `- text` is an open task
  too. There are [more statuses](#task-status).
- **Subtasks** are indented below their task and take the same fields.
- **Notes** are `>` lines below their task, indented by two spaces more than the task.
- **Links** of a task can also stand among its subtasks, as `- [link::[[Meeting notes]]]` or `- 🔗[[Meeting notes]]`
  without a checkbox. Quiet Tasks writes them there when a link comes after a subtask, otherwise on the task line.
- **Other text** between tasks, such as headings and paragraphs, stays where it is. Text above the first task describes the
  list.

## Task fields

Apart from the status, fields follow the title in any order. When Quiet Tasks saves a list, it puts them into a fixed order. Fields with a long
name can also be written as `[name::value]`. Dates are written as `YYYY-MM-DD`.

> **Emoji or long form?** Quiet Tasks reads both. It writes the emoji unless you turn that off for a field under
> **Settings → Folders & files → Field names**.

### How fields are written

The defaults suit most vaults, so you don't have to set anything up. If you'd rather have your files written differently,
you can adjust many of the details.

These settings are under **Settings → Quiet Tasks → Folders & files**:

- **Date emoji:** `📅` or `⏳`.
- **Subtask indentation:** by default a tab or four spaces, as set in Obsidian's editor.
- **Field names:** the long names of fields, and for each field whether it is written as its emoji. After you rename a field, its built-in English and Chinese names (`important`,
  `重要`) are still read, unless you gave the name to another field. The names of list and goal properties can be changed
  there too.

### Dates

| Field | Long name | Meaning |
| --- | --- | --- |
| `🛫 2026-12-08` | `start` | Start date. Together with `📅`, the task spans every day from start to end. |
| `📅 2026-12-10` | `scheduled` | Date the task is planned for. `⏳` means the same. |
| `🗓️ 2026-12-11` | `due` | Deadline: the day the task must be done by. |
| `⏰ 14:00` | `time` | Time of day. |
| `🔁 every 2 weeks` | `repeat` | Repeats: `every`, an optional number, then `day`, `weekday`, `week`, `month` or `year`. |
| `➕ 2026-12-01` | `created` | Day the task was created. |
| `✅ 2026-12-10` | `completion` | Day the task was completed. |
| `❌ 2026-12-10` | `cancelled` | Day the task was marked as failed. |

The long names are those of Dataview and the Tasks plugin, so `[scheduled::2026-12-10]` is the date and
`[due::2026-12-11]` the deadline, whichever emoji you use for the date.

Additions of the Tasks plugin to a repeat rule, such as `on the 15th` or `when done`, are kept but do not change the next
date yet. Any other text after `🔁` repeats daily.

### Priority

| Field | Long name | Meaning |
| --- | --- | --- |
| `⏫` | `important` | Important: `[important::yes]` |
| `🔺` | `urgent` | Urgent: `[urgent::yes]` |

### Planning and links

| Field | Long name | Meaning |
| --- | --- | --- |
| `#work` | – | Tag. `/` nests tags: `#work/review` |
| `[estimate::1h30m]` | `estimate` | Estimated time. |
| `[spent::45m]` | `spent` | Time spent. The focus timer adds to it. |
| `[waiting::[[Alice]], Bob]` | `waiting` | People the task waits for, as links or plain names. |
| `[since::2026-12-10]` | `since` | Day the waiting began. Only read together with `waiting`. |
| `⛔[[Work#^k3x9ab]]` | `blockedBy` | Task that has to be done first. |
| `🎯[[Ship v2]]` | `goal` | Goal the task counts toward. |
| `🔗[[Meeting notes]]` | `link` | Link to a note or web page. |
| `↪️[[Meeting notes]]` | `source` | Note the task was captured from. |
| `📑` | `shelved` | Set aside on the "Shelved tasks" card: `[shelved::yes]` |
| `^k3x9ab` | – | Block id that links such as `[[Work#^k3x9ab]]` point to. Always last on the line. |

For several goals, blockers or links, repeat the emoji or separate the links with commas in the long form:
`[goal::[[Ship v2]], [[Learn Rust]]]`.

### Fields Quiet Tasks sets

Quiet Tasks also stores a few things about a task that you usually don't type yourself. It updates
these fields when you postpone, sort or plan your tasks.

| Field | Long name | Meaning |
| --- | --- | --- |
| `[postponed::2]` | `postponed` | Number of days the task has been pushed back. |
| `[order::3]` | `order` | Position within its day when sorting manually. |
| `[proposed::yes]` | `proposed` | The `⏰` time was proposed by [Fit my day](fit-my-day.md). Removed when the task's date changes or you set the time yourself. |

### What is left as you wrote it

- **Links:** nothing inside `[[Plan 📅 2026-12-03]]`, `[text](address)` or a web address is read as a field or tag.
- **Fields of your own**, such as `[slot::⏰ 09:00]`, stay in the title, and nothing inside them is read as a date, time or
  tag. The same goes for a field with a value that does not fit, such as `[estimate::by noon]`.
- **Placeholders:** text between `{{` and `}}` is only filled in [in templates](#templates). In a list file, a task with
  `⏰ {{time+5m}}` or `[estimate::{{length}}]` counts as having no time or estimate until you set one, which replaces the
  placeholder.

### Task status

The box at the start of a task shows its status:

```md title="Projects/Tasks/Workshop.md"
# Workshop

- [ ] Send the invitations 📅 2026-12-14
- [/] Draft the outline
- [&] Get the budget approved
- [<] Book the room 📅 2026-12-18
- [?] Offer a second date
- [x] Choose a topic ✅ 2026-12-07
- [-] Find a sponsor ❌ 2026-12-09
```

**Settings → Quiet Tasks → Folders & files → Task statuses** defines which boxes each status uses (the first one is written), its symbol
and its type. Lines whose box belongs to a status of the type *Non-task* are kept in the file but not shown as tasks.

By default, there are these seven statuses:

| Box | Status |
| --- | --- |
| `[ ]` | Open |
| `[/]` | In progress |
| `[&]` | Waiting |
| `[<]` | Scheduled |
| `[?]` | Unclear |
| `[x]` | Completed |
| `[-]` | Failed |

Any other single character in the box, such as `[!]`, is kept as written and shown with that character in the circle.

## List properties

All are optional and go between the `---` lines at the top of a list file.

```md title="Projects/Tasks/Errands.md"
---
default-date: tomorrow
default-tags: [out, errand]
goal: "[[Simplify the household]]"
icon: shopping-cart
color: teal
---
# Errands

- [ ] Return the library books #out #errand 📅 2026-12-11
```

| Property | Example | Meaning |
| --- | --- | --- |
| `default-date` | `in 3 days` | Date of new tasks: `today`, `tomorrow`, `in N days`, a weekday such as `monday` or a date such as `2027-01-31`. |
| `default-tags` | `[out, errand]` | Tags of new tasks. |
| `goal` | `"[[Ship v2]]"` | Goal, or a list of goals, that all tasks of the list count toward. |
| `icon`, `color` | `briefcase`, `teal` | How the list looks in Quiet Tasks. A hex color needs quotes: `"#2563eb"`. |
| `layout` | `board` | `list`, `board` or `matrix`. |
| `list-group-by`, `board-group-by` | `status` | How the list and board layouts are grouped: by `status` or by `list`. |

Icon, color, layout and grouping are only used while **Store list appearance in frontmatter** is on. It is off at first.

While **Write list figures to frontmatter** is on, Quiet Tasks also writes `tasks-open`, `tasks-done`, `tasks-progress`,
`tasks-next-due` and `tasks-last-done` for Bases and Dataview. It never reads them.

## Goal files

The file name is the goal's name, and the text of the note is yours. All properties are optional.

```md title="Projects/Goals/Read 12 books.md"
---
period: 2027
state: active
target: 12
unit: books
---
One book a month, at least four of them non-fiction.
```

| Property | Example | Meaning |
| --- | --- | --- |
| `period` | `2027-Q1` | Year (`2027`), quarter (`2027-Q1`) or month (`2027-03`) the goal runs. |
| `start`, `end` | `2027-01-15` | First and last day, used instead of `period`. |
| `state` | `active` | `active`, `reached` or `dropped`. |
| `target`, `unit` | `12`, `books` | Number to reach, and what it counts. |

[Learn more about Goals](views.md#goals-and-memos)

## Templates

Templates are written like list files. Using one replaces the text between `{{` and `}}` by its value.

```md title="Projects/Templates/Lists/Trip.md"
---
icon: plane
---
# Trip

- [ ] Book the train to {{title}} 📅 {{date}}
- [ ] Pack 🛫 {{date+1w}} 📅 {{date+9d}}
- [ ] Water the plants 📅 {{date+9d}} ⏰ 18:00
```

You can use these placeholders:

| Template | Becomes |
| --- | --- |
| `📅 {{date}}`, `📅 {{date+3d}}`, `📅 {{date-2w}}` | The day the template is used for, or a day before or after it. |
| `📅 {{date+1M}}`, `📅 {{endofmonth(date)}}` | The same day of the next month, the last day of the month. |
| `🛫 {{startofweek(date) + 1w}}` | The first day of the next week (see the setting **Week starts on**). |
| `⏰ {{time+30m}}` | Half an hour from now. |
| `{{date:D MMM}}`, `{{date + 1w:dddd}}`, `{{time:H.mm}}` | In titles, notes and other text: a date or time in a [Moment.js format](https://momentjs.com/docs/#/displaying/format/). |
| `{{title}}` | The name of the list the template is used for. |

Units are `y`, `M` (months), `w`, `d`, `h`, `m` (minutes) and `s`. Besides `startofweek` and `endofweek` there are the same
functions for `month` and `year`, and `round`, `floor` and `ceil`. All operators are listed in the
[expression parser's README](../packages/shared/expression-parser/README.md).

A placeholder with a mistake or an unknown name stays as you wrote it, and a notice says why.
