# File format

Quiet Tasks keeps everything in plain Markdown files that you can edit in any editor. Each kind of file
has its own folder, which you can change in the settings. If Obsidian was set to Chinese when Quiet Tasks
first started, the folders and field names have Chinese defaults instead.

| Default folder | Each file is |
| --- | --- |
| `Projects/Tasks` | A list of tasks. Subfolders are fine: `Work/Projects.md` is the list "Work/Projects" |
| `Projects/Goals` | A [goal](#goal-files) that tasks can link to |
| `Projects/Memos` | A memo: an ordinary note without special syntax. Its subfolder is its category |

## List files

```markdown
---
icon: briefcase
color: teal
---
# Work

Text above the first task describes the list.

- [ ] Prepare the review #work 📅 2026-12-10 ⏰ 14:00 [important::yes]
  > A note on the task
	- [x] Collect the numbers ✅ 2026-12-08
	- [ ] Draft the slides
- [ ] Team sync 📅 2026-12-11 🔁 every week
- [-] Vendor demo ❌ 2026-12-07
```

- **Properties** (optional) set up the list, see [List properties](#list-properties).
- **Heading:** the list's name. Quiet Tasks rewrites it to match the file name.
- **Tasks:** `- [ ]` is open, `- [x]` completed and `- [-]` failed. A plain `- text` is an open task too.
  `- [/]` is in progress, `- [&]` waiting, `- [<]` scheduled and `- [?]` unclear. Any other single character
  in the box, such as `- [!]`, is kept as written and shown with that character in the circle.
  **Settings → Markdown settings → Task statuses** defines which boxes each status uses (the first one is written), its symbol and its
  type. Lines whose box belongs to a status of the type *Non-task* are kept in the file but not shown: at the top
  level as text, below a task as part of that task's note.
- **Subtasks** are indented below their task and take the same fields.
- **Links** of a task can also stand among its subtasks, as `- [link::[[Meeting notes]]]` or `- 🔗[[Meeting notes]]`
  without a checkbox. Quiet Tasks writes them there when a link comes after a subtask, otherwise on the task line.
- **Notes** are `>` lines below their task, indented by two spaces more than the task.
- **Other text** between tasks, such as headings and paragraphs, stays where it is.

## Task fields

Fields follow the title in any order. When Quiet Tasks saves a list, it puts them into a fixed order.
Dates are written as `YYYY-MM-DD`.

"Field name" is the name to use in the long form, `[name::value]`. Fields without a name have only
the form shown.

| Field | Field name | Description |
| --- | --- | --- |
| **Dates** | | |
| `➕ 2026-12-01` | – | Day the task was created |
| `🛫 2026-12-08` | – | Start date. Together with `📅`, the task spans every day from start to end |
| `📅 2026-12-10` or `⏳ 2026-12-10` | – | Date the task is planned for. Both mean the same |
| `🗓️ 2026-12-11` | – | Deadline: the day the task must be done by |
| `⏰ 14:00` | – | Time of day |
| `✅ 2026-12-10` | – | Day the task was completed |
| `❌ 2026-12-10` | – | Day the task was marked as failed |
| **Priority** | | |
| `⏫` | `important` | Important: `[important::yes]` |
| `🔺` | `urgent` | Urgent: `[urgent::yes]` |
| **Other** | | |
| `#work` | – | Tag. `/` nests tags: `#work/review` |
| `🔁 every 2 weeks` | – | Repeats: `every`, an optional number, then `day`, `weekday`, `week`, `month` or `year`. Additions of the Tasks plugin such as `on the 15th` or `when done` are kept but do not change the next date yet. Any other text repeats daily |
| `📑` | `shelved` | Set aside on the "Shelved tasks" card: `[shelved::yes]` |
| `[proposed::yes]` | `proposed` | The `⏰` time was proposed by **Fit my day**. Removed when the task's date changes or you set the time yourself |
| `[postponed::2]` | `postponed` | Number of days the task has been pushed back |
| `[estimate::1h30m]` | `estimate` | Estimated time |
| `[spent::45m]` | `spent` | Time spent. The focus timer adds to it |
| `[order::3]` | `order` | Position within its day when sorting manually |
| `🎯[[Ship v2]]` | `goal` | Goal the task counts toward: `[goal::[[Ship v2]]]` |
| `⛔[[Work#^k3x9ab]]` | `blockedBy` | Task that has to be done first: `[blockedBy::[[Work#^k3x9ab]]]` |
| `[waiting::[[Alice]], Bob]` | `waiting` | People the task waits for, as links or plain names |
| `[since::2026-12-10]` | `since` | Day the waiting began. Only read together with `waiting` |
| `🔗[[Meeting notes]]` | `link` | Link to a note or web page: `[link::[[Meeting notes]], https://example.com]` |
| `^k3x9ab` | – | Block id that links such as `[[Work#^k3x9ab]]` point to. Always last on the line |

For several goals, blockers or links, repeat the emoji or separate the links with commas in the long form:
`[goal::[[Ship v2]], [[Learn Rust]]]`.

Quiet Tasks reads both the emoji and the long form, and writes the long form unless **Use emoji
shorthands** is on. The settings also let you choose between `📅` and `⏳`, change the subtask
indentation (a tab by default) and rename the fields under **Field names**. The built-in English and
Chinese names (`important`, `重要`) are still read after renaming, unless you gave the name to another
field.

Links stay exactly as you wrote them: nothing inside `[[Plan 📅 2026-12-03]]`, `[text](address)` or a
web address is read as a field or tag.

Fields of your own, such as `[slot::⏰ 09:00]`, stay in the title exactly as you wrote them, and nothing
inside them is read as a date, time, tag or other attribute. The same goes for a field with a value that
does not fit, such as `[estimate::by noon]`.

Text between `{{` and `}}` is a [placeholder for templates](#templates). In a list file Quiet Tasks does not fill it
in and reads nothing from inside it. Where a value is expected, as in `⏰ {{time+5m}}` or `[estimate::{{length}}]`, it is kept as that
value: the task counts as having no time or estimate until you set one, which replaces the placeholder.

## List properties

All are optional and go into the frontmatter of a list file.

| Property | Example | Description |
| --- | --- | --- |
| `default-date` | `in 3 days` | Date of new tasks: `today`, `tomorrow`, `in N days`, a weekday such as `monday` or a date such as `2027-01-31` |
| `default-tags` | `[out, errand]` | Tags of new tasks |
| `goal` | `"[[Ship v2]]"` | Goal, or a list of goals, that all tasks of the list count toward |
| `icon` | `briefcase` | Icon of the list ¹ |
| `color` | `teal` or `"#2563eb"` | Color of the list. Hex colors need the quotes ¹ |
| `tasks-open`, `tasks-done`, `tasks-progress`, `tasks-next-due`, `tasks-last-done` | `4` | Figures for Bases and Dataview, written but never read by Quiet Tasks ² |

¹ Only used while **Store list appearance in frontmatter** is on.<br>
² Only written while **Write list figures to frontmatter** is on.

## Templates

Files in the template folder are written like list files. Using one replaces the text between `{{` and `}}` by its value:

| Template | Becomes |
| --- | --- |
| `📅 {{date}}`, `📅 {{date+3d}}`, `📅 {{date-2w}}` | The day the template is used for, or a day before or after it |
| `📅 {{date+1M}}`, `📅 {{endofmonth(date)}}` | The same day of the next month, the last day of the month |
| `🛫 {{startofweek(date) + 1w}}` | The first day of the next week (see the setting **Week starts on**) |
| `⏰ {{time+30m}}` | Half an hour from now |
| `{{date:D MMM}}`, `{{date + 1w:dddd}}`, `{{time:H.mm}}` | In titles, notes and other text: a date or time in a [Moment.js format](https://momentjs.com/docs/#/displaying/format/) |
| `{{title}}` | The name of the list the template is used for |

Units are `y`, `M` (months), `w`, `d`, `h`, `m` (minutes) and `s`. Besides `startofweek` and `endofweek` there are the same
functions for `month` and `year`, and `round`, `floor` and `ceil`. All operators are listed in the
[expression parser's README](../packages/expression-parser/README.md).

A placeholder with a mistake or an unknown name stays as you wrote it, and a notice says why.

## Goal files

The file name is the goal's name, and the text of the note is yours. All properties are optional.

| Property | Example | Description |
| --- | --- | --- |
| `period` | `2027-Q1` | Year (`2027`), quarter (`2027-Q1`) or month (`2027-03`) the goal runs |
| `start`, `end` | `2027-01-15` | First and last day, used instead of `period` |
| `state` | `active` | `active`, `reached` or `dropped` |
| `target` | `12` | Number to reach |
| `unit` | `books` | What the target counts |

The names of list and goal properties can also be changed under **Field names**.
