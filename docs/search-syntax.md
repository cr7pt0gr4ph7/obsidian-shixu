# Search syntax

The search box in the top right filters the tasks you are looking at. Plain words work as in any
search field, and operators such as `tag:#work` or `date:this-week` narrow it down.

If you know [Obsidian's search](https://obsidian.md/help/plugins/search), you know most of this
already.

The examples on this page assume that today is Saturday, 2026-12-19.

## Quick reference

| You type | You get |
| --- | --- |
| `invoice` | Tasks whose title, note, tags or list name contain "invoice" |
| `pay invoice` | Tasks that contain both words |
| `"pay invoice"` | Tasks that contain exactly this text |
| `invoice OR receipt` | Tasks that contain either word |
| `invoice -paid` | Tasks that contain "invoice" but not "paid" |
| `call (bank OR tax)` | "call" together with "bank" or "tax" |
| `/v\d+\.\d+/` | Tasks matching a regular expression |
| `tag:#work` | Tasks tagged `#work` |
| `list:Work` | Tasks in the list "Work" |
| `context:Work` | Tasks in the context "Work" of "My contexts" |
| `status:open` or `is:open` | Open tasks |
| `is:important` | Important tasks |
| `has:note` | Tasks with a note |
| `date:today` | Tasks planned for today |
| `is:overdue` | Open tasks whose date or deadline has passed |
| `deadline:next-7d` | Tasks that must be done within the next 7 days |
| `goal:"Ship v2"` | Tasks that count for the goal "Ship v2" |
| `waiting:Alice` | Tasks that wait for Alice |
| `estimate:<=30m` | Tasks planned to take half an hour or less |
| `completed:last-week` | Tasks finished last week |

## Words and phrases

A word matches a task when the task's title, its note, one of its `#tags` or the name of its list
contains the word. Upper and lower case make no difference, and the word may be part of a longer
word: `invoice` finds `Invoices`.

Several words must all match, in any order and in any of these places: `pay invoice` finds a task
titled `Invoice for March` whose note says `pay by Friday`.

Put text in double quotes to search for it exactly as written, spaces included: `"pay invoice"`.
Write `\"` for a quote inside a phrase.

Quotes also turn off the special meaning of every character on this page. To find the text
`status:open` or a word starting with `-`, write `"status:open"` or `"-1"`.

## Combining terms

| Syntax | Meaning |
| --- | --- |
| `a b` | Both `a` and `b` |
| `a OR b` | `a` or `b`. `OR` must be in capital letters |
| `-a` | Not `a` |
| `( )` | Grouping |

`OR` binds weaker than a space: `pay invoice OR send receipt` means "(pay and invoice) or (send and
receipt)". Use parentheses to say something else: `pay (invoice OR receipt)`.

`-` works on words, phrases, operators and groups: `-invoice`, `-"pay invoice"`, `-tag:#work`,
`-(invoice paid)`. The last one hides tasks that contain both words.

## Regular expressions

Text between slashes is a JavaScript regular expression: `/\d{4}-\d{2}-\d{2}/` finds tasks that
mention a date. It is tested against the same places as a word and ignores case unless you use
`match-case:`. Regular expressions can be used as the value of text operators too:
`title:/^call\b/`.

## Operators

An operator has the form `name:value`, without a space after the colon. A value with spaces needs
quotes (`list:"Side projects"`). A value in parentheses is a query of its own
(`title:(bank OR tax)`).

### Where to look

| Operator | Example | Matches |
| --- | --- | --- |
| `title:` | `title:bank` | The title contains the text |
| `note:` | `note:invoice` | The note contains the text |
| `content:` | `content:bank` | Title or note, but not tags or the list name |
| `line:` | `line:(ask invoice)` | The title or a single line of the note matches the whole value |
| `match-case:` | `match-case:API` | The text, with upper and lower case as typed |
| `ignore-case:` | `ignore-case:api` | The text, ignoring case (the default) |

### Lists and tags

| Operator | Example | Matches |
| --- | --- | --- |
| `list:` | `list:Work` | Tasks in the list with exactly this name (ignoring case) |
| `list:(…)` | `list:(task:call)` | Tasks in lists that match what is in the parentheses, see below |
| `file:` | `file:work` | Tasks in lists whose file name contains the text |
| `path:` | `path:Projects/` | Tasks in lists whose file path contains the text |
| `tag:` | `tag:#work` | Tasks with exactly this tag, or with a subtask that has it |
| `tag:` with a trailing `/` | `tag:#work/` | Tasks with a tag nested below it, such as `#work/client` |
| `tag-any:`, `tag-self:` | `tag-self:#work` | Like `tag:`, see below |
| `context:` | `context:Work` | Tasks in the context with this name (ignoring case), or with a subtask in it |
| `context-any:`, `context-self:` | `context-self:Work` | Like `context:`, see below |

`list:(…)` finds the tasks of every list that matches what is in the parentheses:

| Inside `list:(…)` | Example | Matches lists |
| --- | --- | --- |
| A name | `list:(Work OR Home)` | With that name |
| `task:` | `list:(task:call)` | That contain a task or subtask matching `call`, open or completed. The list's own name doesn't count |
| | `list:(task:(call status:open))` | The same with a whole query |
| `tag:` | `list:(tag:#project)` | With the tag in the frontmatter of the list file (`tags: [project]`); `tag:#project/` for nested tags |

They combine with spaces, `OR`, `-` and parentheses: `list:(tag:#project -task:(status:open))` finds
the tasks of project lists without an open task. Other operators don't work directly inside
`list:(…)`.

`context:` looks at the context's tags: a task is in "Work" when it has one of them. A name that is
no context finds nothing, and a name with spaces needs quotes: `context:"Deep work"`.

`tag:` and `context:` work like the tag filter: they also find a task whose subtask has the tag or
is in the context, but with `-` they look at the task itself, so `-tag:#work` hides only the tasks
tagged `#work` themselves. Two variants say it explicitly:

| Operator | Looks at |
| --- | --- |
| `tag:`, `context:` | The task and its subtasks; with `-` the task itself |
| `tag-any:`, `context-any:` | The task and its subtasks, also with `-`: `-context-any:Work` hides a task with a subtask in "Work" |
| `tag-self:`, `context-self:` | The task itself, also without `-`: `title:call tag-self:#x` needs both on the same task |

`tag:#work` does not include nested tags; this differs from Obsidian. Write
`tag:#work OR tag:#work/` for the tag together with everything below it. The `#` is optional.

### Status and flags

| Operator | Values | Matches |
| --- | --- | --- |
| `status:` | `open` | Tasks that are not closed (`- [ ]`) |
| | `done` | Completed tasks (`- [x]`) |
| | `failed` | Failed tasks (`- [-]`) |
| | `closed` | Completed or failed tasks |
| | `in-progress`, `waiting` | Tasks whose status has the type In progress or Waiting/Blocked (`- [/]`, `- [&]`) |
| `is:` | `open`, `done`, `failed`, `closed`, `in-progress` | The same as `status:`, so `is:done` is `status:done` |
| | `important`, `urgent` | Tasks with that flag |
| | `repeating` | Tasks with a repeat rule |
| | `shelved` | Tasks on the shelf of "My day" and "My week" |
| | `postponed` | Tasks that were postponed at least once |
| | `overdue` | Open tasks whose date or deadline is before today, as the "Overdue" quick filter |
| | `waiting` | Open tasks that wait for somebody, whatever their status |
| | `blocked` | Tasks blocked by an open task |
| | `actionable` | Open tasks that are neither blocked nor waiting |
| | `favorite` | Tasks in a list of "My favorites" |
| | `subtask` | Subtasks. `-is:subtask` keeps only top-level tasks |
| `has:` | `note` | Tasks that have a note |
| | `subtasks` or `subtask` | Tasks that have subtasks |
| | `tag` or `tags` | Tasks that have any tag |
| | `date`, `start`, `deadline`, `time` | Tasks that have a date, a start date, a deadline or a time |
| | `goal` or `goals` | Tasks that name a goal themselves |
| | `link` or `links` | Tasks with a link to a note or web page |
| | `estimate` | Tasks with an estimated time, their own or their subtasks' |
| | `context` or `contexts` | Tasks that have a tag of one of your contexts themselves. `is:(-has:(has:context))` shows what "Unassigned" shows |

Obsidian's task operators work too. They take a query as their value:

| Operator | Same as |
| --- | --- |
| `task:call` | `call` |
| `task-todo:call` | `call status:open` |
| `task-done:call` | `call status:closed` |

`is:subtask` (the task is a subtask) and `has:subtask` (the task has subtasks) are different
questions.

### Goals, people and links

| Operator | Example | Matches |
| --- | --- | --- |
| `goal:` | `goal:"Ship v2"` | Tasks that count for the goal with this name (ignoring case): they or a subtask name it, or their list is linked to it. `-goal:` hides only the tasks that name it themselves |
| `goal-self:` | `goal-self:"Ship v2"` | Tasks that name the goal themselves, without their subtasks and the goals of their list |
| `waiting:` | `waiting:Alice` | Open tasks that wait for somebody whose name contains the text |
| `link:` | `link:example.com` | Tasks with a link whose address, note name or title contains the text |

### Numbers

| Operator | Example | Matches |
| --- | --- | --- |
| `postponed:` | `postponed:>2` | Tasks postponed more than twice |
| `subtasks:` | `subtasks:>=3` | Tasks with three or more direct subtasks |
| `repeat:` | `repeat:week` | Tasks whose repeat rule contains the text (`every week`, `every 2 weeks`) |

Numbers take `<`, `<=`, `>`, `>=`, a plain number (`postponed:1`) or a range (`subtasks:2..5`).

`estimate:` compares the estimated time shown on a task's row: its own estimate, or the sum of its
subtasks' if it has none. It takes durations in the same forms: `estimate:30m`, `estimate:>1h30m`,
`estimate:30m..2h`. A task without an estimate never matches; find these with `-has:estimate`.

### Dates

| Operator | The date it looks at |
| --- | --- |
| `date:` or `scheduled:` | The days a task is planned for: from its start date to its date, one of them alone, or its deadline if it has neither. A completed or failed task without any of these counts on the day it was completed |
| `start:` | The start date (`🛫`) |
| `deadline:` or `due:` | The deadline (`🗓️`): the day the task must be done by |
| `completed:` | The day the task was completed or failed (`✅`, `❌`) |
| `created:` | The day the task was created (`➕`) |

`date:` matches when any day of the task's span falls into the value, so `date:today` finds the
same tasks as the "Today" quick filter, a task running from Thursday to Monday included. With `<`
and `>` it compares the last of these days.

Every date operator takes the same values:

| Value | Example | Meaning |
| --- | --- | --- |
| A day | `date:2026-12-31` | That day |
| | `date:today`, `tomorrow`, `yesterday` | Relative to today |
| | `date:friday`, `date:"next friday"` | The date words quick add understands, in English and Chinese (`周五`, `下周五`, `月底`) |
| | `date:12/24` | Month and day of the current year |
| | `date:+3d`, `-2w`, `+1m` | Today plus or minus days, weeks or months |
| A period | `date:this-week`, `next-week`, `last-week` | A week from Monday to Sunday |
| | `date:this-month`, `next-month`, `last-month` | A calendar month |
| | `date:this-year`, `last-year` | A calendar year |
| | `date:next-7d`, `completed:last-30d` | Today and the following 7 days; the past 30 days and today |
| | `date:2026-12`, `date:2026` | A month or a year |
| Before or after | `date:<today` | Before today |
| | `date:<=2026-12-31` | On or before that day |
| | `created:>-30d` | Later than 30 days ago |
| A range | `date:2026-12-01..2026-12-31` | From the first day to the last, both included |
| | `date:today..+7d` | The same, with relative days |
| Presence | `date:none` | No such date |
| | `date:any` | Any such date |

Values with spaces can also be written with hyphens: `date:next-friday` is the same as
`date:"next friday"`.

Relative dates are worked out again whenever the day changes, so a query such as `date:this-week`
stays correct in a view that is left open.

## Fields in square brackets

Obsidian's property syntax reaches the same fields as the operators. Both forms mean the same:

| Brackets | Operator |
| --- | --- |
| `[important]` | `is:important` |
| `[postponed:>2]` | `postponed:>2` |
| `[date:<today]` | `date:<today` |
| `[deadline:this-week]` | `deadline:this-week` |
| `[estimate:>1h]` | `estimate:>1h` |
| `[goal::[[Ship v2]]]`, `[waiting::[[Alice]]]` | `goal:"Ship v2"`, `waiting:Alice` |
| `[shelved:null]` | `-is:shelved` |

The double colon used in list files (`[important::yes]`) is accepted as well, so a field can be
copied from a task line into the search box. Inside the brackets the field names from the settings
("Field names") work too, next to the built-in English and Chinese names.

## Subtasks

A query is tested against every task and every subtask on its own. A task is shown when it matches,
or when one of its subtasks does; it then appears with its subtasks as usual.

- `tag:#x` shows a task tagged `#x`, and a task whose subtask is tagged `#x`.
- `-tag:#x` hides a task tagged `#x`, but not a task that only has a subtask tagged `#x`;
  `-tag-any:#x` hides that one too.
- `call status:open` needs "call" and the open status on the same task or the same subtask. Only
  `tag:` and `context:` also look at the subtasks of the task they test. A
  completed task titled "Call bank" with an open subtask "Write letter" is not shown.
- `-is:subtask` limits a query to top-level tasks, `is:subtask` to subtasks.

Two groups say exactly which task a part of the query is about:

| Group | Matches when |
| --- | --- |
| `is:(…)` | The top-level task itself matches what is in the parentheses. Subtasks don't count, not even to show their parent: `is:(context:Work OR context:Home -context:Car)` shows the tasks that are in "Work" or "Home" themselves, and not in "Car" |
| `has:(…)` | The task, or one of the tasks below it, matches what is in the parentheses, each on its own: `has:(is:subtask context:Work)` shows the tasks with a subtask in "Work", but not a task that is in "Work" only itself |

Inside both groups, `tag:` and `context:` (and their `-any` and `-self` variants) look at the one
task being tested. Without parentheses `is:` and `has:` work as listed above (`is:important`,
`has:note`).

## What a query applies to

- **Task boards.** On "All", a single list, "My day", "My week", "My month", "Matrix", "Schedule",
  "Unscheduled", "Recurring" and "Waiting for", the query narrows the tasks the board shows. A word is
  looked for in the same places on all of them, the list's name included.
- **Goals.** The search box of "Goals" searches the names of the goals. It has a text of its own: a
  search on the task boards is still there when you come back.
- **Filters.** The query is combined with the tag and list filters, the quick filters and the
  matrix filters: a task must pass all of them. The filter bar shows the query as one pill; clicking
  it clears the search.
- **Matches in other views.** Tasks that match the query but are not on the current board are
  listed below it, whatever the filters say.
- **Matching lists.** Below them, the lists the query finds: words, phrases and regular expressions
  are looked for in the list's name, and `list:`, `file:` and `path:` find lists as well. Other
  operators are ignored, and a query that only leaves something out (`-work`) lists none. Clicking a
  list opens it and clears the search. The search box of "My lists" in the sidebar takes the same queries.
- **Completed tasks.** A query that contains a word, a phrase or a regular expression searches
  completed and failed tasks as well, even while "Hide completed" is on. A query made only of
  operators follows "Hide completed", unless it asks for closed tasks itself with `status:`,
  `is:done` (or `failed`, `closed`), `completed:` or `task-done:`.
- **Memos.** In "Memos" the box searches memo names. Words, phrases, `OR`, `-`, parentheses and
  regular expressions work; operators have no meaning there and a note below the box says so.

## While you type

- With the box empty and focused, a list of the operators appears, ending in a link to this page.
  Picking an operator writes its name into the box.
- A quote or parenthesis that is still open is treated as closed at the end of the text, so the
  results follow along while you type.
- If a term cannot be read, the box turns red and a line below it names the problem, e.g. "Unknown
  date: `date:tomorow`". The board is filtered by the rest of the query until the term is fixed.
- An `OR` that still waits for its second term is ignored until you type it.
- `/` or Ctrl/Cmd+F focuses the box. Escape closes the operator list, then leaves the box, then clears the search.
- Operator names are English. Curly quotes `“ ”` and the full-width colon `：` are read like `"` and
  `:`, so a phone keyboard or a Chinese input method does not get in the way.

## Differences from Obsidian

| Obsidian | In Quiet Tasks |
| --- | --- |
| A query matches a note | A query matches a task or a subtask |
| `tag:#work` includes `#work/client` | `tag:#work` is exact; `tag:#work/` asks for nested tags |
| `file:`, `path:` | The file of the task's list |
| `content:` | The task's title and note |
| `line:` | The title, or one line of the note |
| `task:`, `task-todo:`, `task-done:` | The same, see [Status and flags](#status-and-flags) |
| `[property:value]` | The task's fields, see [Fields in square brackets](#fields-in-square-brackets) |
| `section:`, `block:` | Not supported: a task has no sections or blocks. The box reports "Not supported in Quiet Tasks" |

A word followed by a colon that is not an operator, such as `10:30` or `https://example.com`, is
searched as plain text.

For the exact rules, the edge cases and the tree form of a query that other features and plugins
use, see [internals/search.md](internals/search.md).

## Examples

| Query | Finds |
| --- | --- |
| `invoice -tag:#billing status:open` | Open tasks mentioning "invoice" that are not tagged `#billing` |
| `is:overdue -is:postponed` | Overdue tasks that were never postponed |
| `due:this-week is:actionable` | Tasks with a deadline this week that can be done now |
| `goal:"Ship v2" estimate:<=30m status:open` | Short open tasks for the goal "Ship v2" |
| `list:Work (is:important OR is:urgent) date:this-week` | This week's priority tasks in "Work" |
| `completed:last-week -is:subtask` | Top-level tasks finished last week |
| `date:none created:<-30d -is:repeating status:open` | Open tasks without a date that are older than 30 days |
| `tag:#work postponed:>2` | Work tasks that were postponed more than twice |
| `has:subtasks -has:date "release"` | Unplanned tasks with subtasks that mention "release" |
| `has:(is:subtask status:open is:overdue)` | Tasks with an overdue open subtask |
| `date:today..+7d has:time` | Appointments of the coming week |
| `(tag:#home OR list:Family) is:shelved` | Shelved tasks around the house |
| `-context:Work -context:Home status:open` | Open tasks in neither context |
| `title:/^(call\|email)\b/ status:open` | Open tasks whose title starts with "call" or "email" |
