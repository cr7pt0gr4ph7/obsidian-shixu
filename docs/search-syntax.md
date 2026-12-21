# Search syntax

The search box in the top right of the Shixu view filters the tasks of the current board. Plain
words work as in any search field. On top of that the box understands a query language modeled
after [Obsidian's search](https://obsidian.md/help/plugins/search): phrases, `OR`, exclusion,
parentheses, regular expressions and operators such as `tag:#work` or `date:this-week`.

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
| `status:open` or `is:open` | Open tasks |
| `is:important` | Important tasks |
| `has:note` | Tasks with a note |
| `date:today` | Tasks planned for today |
| `date:<today status:open` | Overdue tasks |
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
`status:open` or a word starting with `-`, write `"status:open"` or `"-1"`. A single special
character can be escaped with a backslash instead: `\-1`.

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
| `file:` | `file:work` | Tasks in lists whose file name contains the text |
| `path:` | `path:Projects/` | Tasks in lists whose file path contains the text |
| `tag:` | `tag:#work` | Tasks with exactly this tag |
| `tag:` with a trailing `/` | `tag:#work/` | Tasks with a tag nested below it, such as `#work/client` |

`tag:#work` does not include nested tags; this differs from Obsidian. Write
`tag:#work OR tag:#work/` for the tag together with everything below it. The `#` is optional.

### Status and flags

| Operator | Values | Matches |
| --- | --- | --- |
| `status:` | `open` | Tasks that are not closed (`- [ ]`) |
| | `done` | Completed tasks (`- [x]`) |
| | `failed` | Failed tasks (`- [-]`) |
| | `closed` | Completed or failed tasks |
| `is:` | `open`, `done`, `failed`, `closed` | The same as `status:`, so `is:done` is `status:done` |
| | `important`, `urgent` | Tasks with that flag |
| | `repeating` | Tasks with a repeat rule |
| | `shelved` | Tasks on the shelf of "My day" and "My week" |
| | `postponed` | Tasks that were postponed at least once |
| | `overdue` | Open tasks whose date is before today |
| | `subtask` | Subtasks. `-is:subtask` keeps only top-level tasks |
| `has:` | `note` | Tasks that have a note |
| | `subtasks` or `subtask` | Tasks that have subtasks |
| | `tag` or `tags` | Tasks that have any tag |
| | `date`, `start`, `time` | Tasks that have a date, a start date or a time |

Obsidian's task operators work too. They take a query as their value:

| Operator | Same as |
| --- | --- |
| `task:call` | `call` |
| `task-todo:call` | `call status:open` |
| `task-done:call` | `call status:closed` |

`is:subtask` (the task is a subtask) and `has:subtask` (the task has subtasks) are different
questions.

### Numbers

| Operator | Example | Matches |
| --- | --- | --- |
| `postponed:` | `postponed:>2` | Tasks postponed more than twice |
| `subtasks:` | `subtasks:>=3` | Tasks with three or more direct subtasks |
| `repeat:` | `repeat:week` | Tasks whose repeat rule contains the text (`every week`, `every 2 weeks`) |

Numbers take `<`, `<=`, `>`, `>=`, a plain number (`postponed:1`) or a range (`subtasks:2..5`).

### Dates

| Operator | The date it looks at |
| --- | --- |
| `date:` | The days a task is planned for: from its start date to its date, or its date alone |
| `start:` | The start date (`🛫`) |
| `completed:` | The day the task was completed or failed (`✅`, `❌`) |
| `created:` | The day the task was created (`➕`) |

`date:` matches when any day of the task's span falls into the value, so `date:today` finds the
same tasks as the "Today" quick filter, a task running from Thursday to Monday included. With `<`
and `>` it compares the task's date, the end of the span.

Every date operator takes the same values:

| Value | Example | Meaning |
| --- | --- | --- |
| A day | `date:2026-12-31` | That day |
| | `date:today`, `tomorrow`, `yesterday` | Relative to today |
| | `date:friday`, `date:"next friday"` | The words quick add understands, in English and Chinese (`周五`, `下周五`, `月底`) |
| | `date:12/24` | Month and day, as in quick add |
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
| `[shelved:null]` | `-is:shelved` |

The double colon used in list files (`[important::yes]`) is accepted as well, so a field can be
copied from a task line into the search box.

## Chinese names

Operator names and values are English, and every one of them can also be written in Chinese,
whatever the interface language. The full-width colon `：` and curly quotes `“ ”` are read like `:`
and `"`.

| English | Chinese | | English | Chinese |
| --- | --- | --- | --- | --- |
| `list:` | `清单:` | | `is:` | `是:` |
| `tag:` | `标签:` | | `has:` | `有:` |
| `title:` | `标题:` | | `important` | `重要` |
| `note:` | `备注:` | | `urgent` | `紧急` |
| `status:` | `状态:` | | `repeating` | `重复` |
| `date:` | `日期:` | | `shelved` | `搁置` |
| `start:` | `开始:` | | `postponed` | `顺延` |
| `completed:` | `完成:` | | `overdue` | `逾期` |
| `created:` | `创建:` | | `subtask`, `subtasks` | `子任务` |
| `postponed:` | `顺延:` | | `open` | `未完成` |
| `subtasks:` | `子任务:` | | `done` | `已完成` |
| `repeat:` | `重复:` | | `failed` | `已放弃` |
| | | | `closed` | `已结束` |
| | | | `none`, `any` | `无`, `有` |
| | | | `today`, `this-week`, `next-month` | `今天`, `本周`, `下月` |

`标签:#工作 日期:本周 是:重要` is the same query as `tag:#工作 date:this-week is:important`.

If you changed the field names in the settings ("Field names"), your names work for `important`,
`urgent`, `shelved` and `postponed` too, as operators, as values of `is:` and in square brackets.

## Subtasks

A query is tested against every task and every subtask on its own. A task is shown when it matches,
or when one of its subtasks does; it then appears with its subtasks as usual.

- `tag:#x` shows a task tagged `#x`, and a task whose subtask is tagged `#x`.
- `-tag:#x` hides a task tagged `#x`, but not a task that only has a subtask tagged `#x`.
- `call status:open` needs "call" and the open status on the same task or the same subtask. A
  completed task titled "Call bank" with an open subtask "Write letter" is not shown.
- `-is:subtask` limits a query to top-level tasks, `is:subtask` to subtasks.

## What a query applies to

- **Task boards.** On "All", a single list, "My day", "My week", "My month", "Matrix", "Schedule",
  "Unscheduled" and "Recurring", the query narrows the tasks the board shows.
- **Filters.** The query is combined with the tag and list filters, the quick filters and the
  matrix filters: a task must pass all of them. The filter bar shows the query as one pill; clicking
  it clears the search.
- **Matches in other views.** Tasks that match the query but are not on the current board are
  listed below it, whatever the filters say.
- **Completed tasks.** A query that contains a word, a phrase or a regular expression searches
  completed and failed tasks as well, even while "Hide completed" is on. A query made only of
  operators follows "Hide completed", unless it asks for closed tasks itself with `status:`,
  `is:done` (or `failed`, `closed`), `completed:` or `task-done:`.
- **Memos.** In "Memos" the box searches memo names. Words, phrases, `OR`, `-`, parentheses and
  regular expressions work; operators have no meaning there and a note below the box says so.

## While you type

- With the box empty and focused, a list of the operators appears, ending in a link to this page.
- After `tag:`, `list:` and the date operators, matching tags, lists and date words are suggested.
  Arrow keys and Tab or Enter pick one; on a phone the suggestions are a row to tap.
- A quote or parenthesis that is still open is treated as closed at the end of the text, so the
  results follow along while you type.
- If a term cannot be read, the box turns red and a line below it names the problem, e.g. "Unknown
  date: `date:tomorow`". The board keeps showing the results of the last query that could be read.
- `/` focuses the box. Escape closes the suggestions, a second Escape clears the search.
- While an input method is composing a character, nothing is searched and no key picks a
  suggestion.

## Queries as data

Every query that can be read has a tree form, and every tree has a text form that reads back as
exactly the same tree. Saved filters, links, commands and other plugins work with the tree; the
text is how a tree is stored and shown.

- `parseQuery(text)` returns the tree, or the list of problems if the text cannot be read. There
  is no tree for a query with a mistake in it.
- `serializeQuery(tree)` returns the canonical text of a tree.
- `parseQuery(serializeQuery(tree))` equals `tree`, for every valid tree.

The other direction normalizes: different spellings of one query read as the same tree, and
writing that tree back gives one spelling. `是:重要 [postponed::>2] is:done` becomes
`is:important postponed:>2 status:done`. Normalizing a canonical text changes nothing.

### Nodes

| Node | Fields | Canonical text |
| --- | --- | --- |
| `all` | | The empty query |
| `and` | `terms` (two or more) | `a b` |
| `or` | `terms` (two or more) | `a OR b` |
| `not` | `term` | `-a` |
| `text` | `value` (not empty, one line) | `invoice`, `"pay invoice"` |
| `regex` | `source` (a valid regular expression) | `/v\d+/` |
| `in` | `field`: `title`, `note`, `content` or `line`; `term` | `title:bank`, `line:(ask invoice)` |
| `case` | `sensitive`; `term` | `match-case:API`, `ignore-case:api` |
| `list` | `by`: `name`, `file` or `path`; `term` (a `text` or `regex`) | `list:Work`, `path:Projects/` |
| `tag` | `tag`; `nested` | `tag:#work`, `tag:#work/` |
| `status` | `value`: `open`, `done`, `failed` or `closed` | `status:open` |
| `is` | `flag`: `important`, `urgent`, `repeating`, `shelved`, `postponed`, `overdue` or `subtask` | `is:important` |
| `has` | `what`: `note`, `subtasks`, `tag`, `date`, `start` or `time` | `has:note` |
| `number` | `field`: `postponed` or `subtasks`; `value` | `postponed:>2` |
| `repeat` | `term` (a `text` or `regex`) | `repeat:week` |
| `date` | `field`: `date`, `start`, `completed` or `created`; `value` | `date:this-week` |

A number value is an exact number, a comparison (`<`, `<=`, `>`, `>=` with a number) or a range.

A date value is a day, a period, a comparison with a day, a range of two days, `none` or `any`. A
day is a calendar date (`2026-12-31`), an offset from today (`+3d`), a month and day without a year
(`12/24`) or a named day (`today`, `friday`, `next-friday`, `end-of-month`). Relative values stay
relative in the tree: `date:this-week` is stored as "this week", not as the dates of the week it
was typed in, so a saved filter keeps its meaning.

The tree keeps its shape. Parentheses that group terms of the same kind give a nested node:
`(a b) c` is an `and` holding an `and`, and is written back with its parentheses. Nothing is
simplified or reordered, and `--a` is a `not` inside a `not`.

### Canonical text

- **Names and values are English.** Chinese names, configured field names, the square-bracket form
  and `::` are read, but never written.
- **One spelling per meaning.** `is:done` is written `status:done`, `has:tags` is `has:tag`,
  `has:subtask` is `has:subtasks`, `date:"next friday"` is `date:next-friday`. `task-todo:call`
  is `call status:open`, and `task:call` is `call`; when they stand among other terms they are
  written as a group, `(call status:open)`.
- **Text is quoted unless it is plain.** A `text` value made only of letters and digits of any
  script, `_` and `#` is written bare, unless it is the word `OR`. Everything else is written in
  double quotes, with `\"` and `\\` inside: `"10:30"`, `"-1"`, `"pay invoice"`, `"OR"`. Text
  with a colon is always quoted, so a stored query cannot change its meaning when an operator is
  added later.
- **A phrase is not a node of its own.** `"invoice"` and `invoice` are the same `text`.
- **Regular expressions** are written between slashes, with `/` inside as `\/`.
- **Groups.** An `and` or `or` inside another node is written in parentheses, except an `and`
  directly inside an `or`, which needs none: `a b OR c`. A `not` of a group is `-(a b)`.
- **Spacing.** Terms are separated by one space, with none at the start or end.

## Differences from Obsidian

| Obsidian | In Shixu |
| --- | --- |
| A query matches a note | A query matches a task or a subtask |
| `tag:#work` includes `#work/client` | `tag:#work` is exact; `tag:#work/` asks for nested tags |
| `file:`, `path:` | The file of the task's list |
| `content:` | The task's title and note |
| `line:` | The title, or one line of the note |
| `task:`, `task-todo:`, `task-done:` | The same, see [Status and flags](#status-and-flags) |
| `[property:value]` | The task's fields, see [Fields in square brackets](#fields-in-square-brackets) |
| `section:`, `block:` | Not supported: a task has no sections or blocks. The box reports "Not supported in Shixu" |

A word followed by a colon that is not an operator, such as `10:30` or `https://example.com`, is
searched as plain text.

## Examples

| Query | Finds |
| --- | --- |
| `invoice -tag:#billing status:open` | Open tasks mentioning "invoice" that are not tagged `#billing` |
| `date:<today status:open` | Everything overdue |
| `list:Work (is:important OR is:urgent) date:this-week` | This week's priority tasks in "Work" |
| `completed:last-week -is:subtask` | Top-level tasks finished last week |
| `date:none created:<-30d -is:repeating status:open` | Open tasks without a date that are older than 30 days |
| `tag:#work postponed:>2` | Work tasks that were postponed more than twice |
| `has:subtasks -has:date "release"` | Unplanned tasks with subtasks that mention "release" |
| `date:today..+7d has:time` | Appointments of the coming week |
| `(tag:#home OR list:Family) is:shelved` | Shelved tasks around the house |
| `title:/^(call\|email)\b/ status:open` | Open tasks whose title starts with "call" or "email" |
