# Search: internals

How the query language of the search box is read, stored and evaluated, with the edge cases. The
user-facing description is [../search-syntax.md](../search-syntax.md); this page is for people who
work on the plugin or call its query functions.

The examples assume that today is Saturday, 2026-12-19.

## Parts

The query language is a module without Obsidian or view dependencies, so that the search box, saved
filters, commands, links and other plugins use the same code.

| Function | Does |
| --- | --- |
| `parseQuery(text)` | Reads a text into a tree. It never fails: a text that cannot be read gives an `error` node |
| `serializeQuery(tree)` | Writes a tree as its canonical text |
| `compileQuery(tree, now)` | Prepares a tree for matching: resolves dates against `now`, lowercases text, compiles regular expressions. An `error` node compiles to a query that matches nothing |
| `matches(compiled, task, list)` | Whether one task or subtask matches |

Two guarantees hold and are tested with generated trees:

- **Round trip.** `parseQuery(serializeQuery(tree))` equals `tree`, for every valid tree.
- **Stable normal form.** `serializeQuery(parseQuery(text))` is the canonical spelling of `text`,
  and normalizing a canonical text changes nothing.
- **Every text has a tree.** `parseQuery` returns a tree for any string. A text with a problem is
  kept whole in an `error` node, and written back unchanged.

The first one is the reason for most rules on this page: the tree keeps everything a text can say,
and the canonical text can say everything a tree can hold.

## Reading a query

### Tokens

| Token | Rule |
| --- | --- |
| Word | Characters up to the next whitespace, `(`, `)` or `"`. A backslash makes the next character an ordinary one: `a\ b` is one word with a space, `\-1` a word starting with `-` |
| Phrase | `"…"`, with `\"` and `\\` inside. Curly quotes `“ ” „` open and close a phrase like `"` |
| Regular expression | `/…/` at the start of a term, with `\/` for a slash inside |
| Operator | A known name directly followed by `:` (or the full-width `：`) and a value without a space between |
| Bracket | `[field]`, `[field:value]` or `[field::value]` |
| `OR` | The word `OR` in capital letters, standing alone |
| `-` | Directly before a term |
| `(` `)` | Grouping |

### Precedence

From strongest to weakest: `-`, then terms next to each other ("and"), then `OR`.
`a b OR c -d` is `(a b) OR (c -d)`.

### Edge cases

- **Empty text** or only whitespace is the `all` node: every task matches.
- **Unknown operator names.** `10:30`, `https://example.com` and `foo:bar` are words, colon
  included. Only the names listed in [Nodes](#nodes) are operators.
- **Operator without a value.** `tag:` followed by a space or the end of the text is a problem
  ("Missing value"), not a word; while the cursor is right behind it, the box does not report it.
- **A lone `-`**, and `-` followed by a space, is a word.
- **`OR` at the start or end**, or two in a row, is a problem ("Nothing to combine"). `or` in lower
  case is a word.
- **Open quote, parenthesis or bracket.** Closed at the end of the text without a problem, because
  it is the normal state while typing. A closing `)` without an opening one is a problem.
- **Empty group or phrase.** `()` and `""` are problems.
- **A slash inside a word** is not a regular expression: `a/b/c` and `12/24` are words. A regular
  expression starts a term.
- **A regular expression that does not compile** is a problem carrying the engine's message.
- **Unsupported Obsidian operators.** `section:` and `block:` are problems ("Not supported in
  Shixu").
- **Case of names.** Operator names and their fixed values ignore case: `Status:Open` is
  `status:open`.
- **Chinese operator names** are not read. Chinese date words are, because the date values come
  from the quick-add parser.

### Problems

A text with at least one problem is not read in part: the whole text becomes one `error` node,
which is then the tree's only node. It holds the text exactly as given, leading and trailing
whitespace included, and all problems found, not only the first, in the order of their position.

A problem has a code, the start and end position in the text, and for some codes a detail:

| Code | Raised by | Detail |
| --- | --- | --- |
| `missing-value` | `tag:` without a value | The operator's name |
| `bad-value` | A value the operator does not take: `status:maybe`, `date:tomorow`, `postponed:many`, `tag:#12` | The operator's name |
| `unsupported` | `section:`, `block:` | The operator's name |
| `unknown-field` | `[colour:red]` | The field's name |
| `bad-regex` | A regular expression that does not compile | The engine's message |
| `nothing-to-combine` | `OR` at the start or end, or twice in a row | |
| `unexpected-close` | `)` or `]` without an opening one | |
| `empty-group` | `()`, `""`, `//`, `[]` | |

The code, not a message, is stored, so a tree is the same in every interface language; the box
turns a code into a sentence when it shows it.

## The tree

### Nodes

| Node | Fields | Canonical text |
| --- | --- | --- |
| `all` | | The empty query |
| `error` | `text`; `problems` (one or more) | `text`, unchanged |
| `and` | `terms` (two or more) | `a b` |
| `or` | `terms` (two or more) | `a OR b` |
| `not` | `term` | `-a` |
| `word` | `value` (not empty, one line) | `invoice` |
| `phrase` | `value` (not empty, one line) | `"pay invoice"` |
| `regex` | `source` (compiles) | `/v\d+/` |
| `in` | `field`: `title`, `note`, `content` or `line`; `term` | `title:bank`, `line:(ask invoice)` |
| `case` | `sensitive`; `term` | `match-case:API`, `ignore-case:api` |
| `list` | `by`: `name`, `file` or `path`; `term` (a `word`, `phrase` or `regex`) | `list:Work`, `path:Projects/` |
| `tag` | `tag` (a valid tag, without `#`); `nested` | `tag:#work`, `tag:#work/` |
| `status` | `value`: `open`, `done`, `failed` or `closed` | `status:open` |
| `is` | `flag`: `important`, `urgent`, `repeating`, `shelved`, `postponed`, `overdue` or `subtask` | `is:important` |
| `has` | `what`: `note`, `subtasks`, `tag`, `date`, `start` or `time` | `has:note` |
| `number` | `field`: `postponed` or `subtasks`; `value` | `postponed:>2` |
| `repeat` | `term` (a `word`, `phrase` or `regex`) | `repeat:week` |
| `date` | `field`: `date`, `start`, `completed` or `created`; `value` | `date:this-week` |

A **number value** is an exact number, a comparison (`<`, `<=`, `>`, `>=` with a number) or a range
of two numbers. Numbers are whole and not negative.

A **date value** is one of:

| Kind | Holds | Canonical text |
| --- | --- | --- |
| Day | A calendar date | `2026-12-31` |
| | An offset from today in days, weeks or months | `+3d`, `-2w`, `+1m`, `+0d` |
| | A month and day | `12/24` |
| | A named day: `today`, `tomorrow`, `yesterday`, a weekday with `this`, `coming`, `next` or nothing before it, `weekend` with the same words, `end-of-month` | `friday`, `next-friday` |
| Period | `this`, `next` or `last` with `week`, `month` or `year` | `this-week` |
| | `next` or `last` with a count of days, weeks or months | `next-7d`, `last-2w` |
| | A month or a year | `2026-12`, `2026` |
| Comparison | `<`, `<=`, `>` or `>=` with a day | `<today` |
| Range | Two days | `today..+7d` |
| Presence | `none` or `any` | `none` |

An `error` node is valid when reading its `text` gives exactly its `problems`. It is always the
whole tree: it has no place inside an `and`, `or`, `not` or operator. A tree that could be read
contains no `error` node.

### What the tree keeps

- **Words and phrases are different nodes**, although they match the same way: `invoice` is a
  `word`, `"invoice"` a `phrase`. A value after an operator keeps the distinction too
  (`list:Work`, `list:"Work"`).
- **The shape.** Parentheses around terms of the same kind give a nested node: `(a b) c` is an
  `and` holding an `and`. Nothing is flattened, simplified or reordered; `--a` is a `not` in a
  `not`. Parentheses around a single term leave no trace: `(a)` is `a`.
- **Relative dates stay relative.** `date:this-week` holds "this week", not the dates of the week
  it was typed in. They are resolved by `compileQuery`.

### What the tree drops

Spellings that mean the same read as the same tree:

| Text | Tree of |
| --- | --- |
| `is:open`, `is:done`, `is:failed`, `is:closed` | `status:` with that value |
| `has:subtask`, `has:tags` | `has:subtasks`, `has:tag` |
| `task:call` | `call` |
| `task-todo:call`, `task-done:call` | `(call status:open)`, `(call status:closed)`: an `and` node |
| `[important]`, `[important:yes]`, `[important::yes]` | `is:important` |
| `[shelved:null]`, `[important:no]` | `-is:shelved`, `-is:important` |
| `[postponed:>2]`, `[date:<today]` | `postponed:>2`, `date:<today` |
| `date:"next friday"`, `date:下周五` | `date:next-friday` |
| `date:月底`, `date:eom` | `date:end-of-month` |
| `tag:work` | `tag:#work` |
| `Status:Open`, `status：open` | `status:open` |

In brackets, a field name is looked up as the inline fields of a task line are: the configured
name first, then the built-in English and Chinese names, a configured name shadowing a built-in
one. The tree and the canonical text hold the English name, so a stored query does not depend on
the settings.

### Canonical text

- **Words.** A `word` is written bare. A backslash goes before each character that would otherwise
  end or change it: whitespace, `(`, `)`, `"`, `\`, every `:` and `：`, a `-`, `/` or `[` at its
  start, and the `O` of a word that is exactly `OR`. Every colon is escaped, so a stored query
  keeps its meaning when an operator is added later: the word `10:30` is written `10\:30`.
- **Phrases.** A `phrase` is written in straight double quotes with `\"` and `\\` inside.
- **Regular expressions** are written between slashes, with `/` inside as `\/`.
- **Operators** are written `name:value` with the English name in lower case. A value that is an
  `and`, `or` or `not` node is written in parentheses.
- **Groups.** An `and` or `or` inside another node is written in parentheses, except an `and`
  directly inside an `or`: `a b OR c`. A `not` of a group is `-(a b)`.
- **Spacing.** One space between terms, none at the start or end.
- **Errors.** An `error` node is written as its `text`, character for character. Reading that text
  finds the same problems again, which is what makes the round trip hold for it.

## Matching

`matches` answers for one task or subtask and the list it is in. The view shows a top-level task
when it or any task below it matches; this is the same rule the tag filter follows.

| Node | Matches when |
| --- | --- |
| `error` | Never |
| `word`, `phrase` | The text is part of the title, of one note line, of `#` followed by one of the tags, or of the list's name. Case is ignored unless a `case` node says otherwise |
| `regex` | It finds a match in one of the same places |
| `in` | Its term matches in the named place only. `content` is title and note. `line` tests the whole term against the title, then against each note line on its own |
| `list` | `name`: the list's name equals a `word` or `phrase` (ignoring case), or matches a `regex`. `file` and `path`: the file name without extension, or the vault path, contains the text |
| `tag` | The task has exactly that tag (ignoring case), or with `nested` a tag that starts with it and `/` |
| `status` | The task's status. `closed` is `done` or `failed` |
| `is` | `postponed`: the postponed count is above zero. `overdue`: the task is open and its date is before today. `subtask`: the task has a parent |
| `has` | `subtasks`: at least one direct subtask. `date`: the task has its date, whether or not it has a start date |
| `number` | `subtasks` counts direct subtasks, open and closed |
| `repeat` | The task has a repeat rule and the rule's text (`every 2 weeks`) matches the term |
| `date` | See [Dates](#dates) |

Consequences worth knowing:

- **A subtask inherits nothing from its parent** except the list. `tag:#x title:call` needs both on
  the same task.
- **The list name matches subtasks too**, so the word `work` shows every task of the list "Work",
  as before the query language existed.
- **Exclusion looks at one task.** `-tag:#x` is true for a parent without the tag, even when a
  subtask has it; the parent is shown with all its subtasks. This is what the negative tag filter
  does.
- **`line:` with several words** needs them in the same line: `line:(ask invoice)` does not match
  a title with "ask" and a note line with "invoice".
- **`case` reaches everything below it**, regular expressions included, and an inner `case` wins.

### Dates

`compileQuery` turns a date value into a first and a last day, either of which can be open.

| Value | Days |
| --- | --- |
| A day | That day |
| `friday`, `next-friday`, `weekend`, `end-of-month`, … | As quick add resolves the same words; weeks run from Monday to Sunday |
| `12/24` | That day in the current year. Unlike quick add, a past date does not move to the next year: searches look back as often as ahead |
| `+1m` | The same day next month, or its last day (`2027-01-31` plus one month is `2027-02-28`) |
| `this-week` | Monday to Sunday of the current week |
| `next-7d` | Today and the 7 days after it. `last-7d`: the 7 days before today, and today |
| `next-2w`, `last-1m` | The same with 14 days, or from the same day of the month |
| `<day`, `>day` | Everything before, or after, that day. `<=` and `>=` include it |
| `a..b` | From `a` to `b`, both included. A range whose end is before its start matches nothing |

A task's days for each field:

| Field | Days of the task |
| --- | --- |
| `date` | From its start date to its date; the date alone without a start date; nothing without a date, even if there is a start date |
| `start`, `completed`, `created` | That one day |

A day, period or range matches when the task's days and the value's days share a day. A comparison
on `date:` looks at the task's date only, so `date:<today` means "should have been done by
yesterday" and not "started before today". `none` matches a task without that date; `any` one with
it.

Dates are compared as `YYYY-MM-DD` strings. A view left open compiles its query again when the day
changes, together with the boards' own day rollover.

## In the view

- **The box** keeps the text as typed. It is parsed on every change, but not while an input method
  is composing a character.
- **Problems.** While the tree is an `error` node, the box is marked and a line below it shows the
  first problem as a sentence. The boards do not use the `error` node: they keep the last tree
  that could be read, so the rows do not vanish at every typing mistake. With no such tree yet,
  they are not filtered. Anything that stores a query (a saved filter, a link) stores the text of
  the `error` node and shows no tasks for it, together with the problem.
- **Combination with the filters.** The query, the tag and list filters, the quick filters and the
  matrix filters are separate and all must pass. The filters are not part of the tree and not
  written into the box.
- **The pill** shows the text as typed, not the canonical text.
- **"Hide completed".** The list boards, "Unscheduled" and "Matrix" show closed tasks during a
  search when the tree contains, anywhere, a `word`, `phrase` or `regex` that is not the value of
  a `list` or `repeat` node, a `status` node with `done`, `failed` or `closed`, or a `date` node on
  `completed`. Otherwise the toggle decides. `status:open` therefore does not unhide anything.
- **"Matches in other views"** runs the same compiled query over the top-level tasks of all lists,
  with the subtask rule, ignoring the filters and "Hide completed".
- **Memos.** The memo list uses only the nodes that work on a name: `all`, `and`, `or`, `not`,
  `word`, `phrase`, `regex` and `case`. An `error` node is handled as on the boards. Any other node counts as true, and a note below the box
  says that operators do not apply to memos.

## Speed

A query is parsed and compiled once per change of the text, not once per task. A compiled `word`
is a lowercased string, a `date` two day strings, a `tag` a lowercased tag. Matching a task costs
a few string searches per text node, as the search before it did. Lowercased titles and notes are
not cached; with several thousand tasks the time goes into drawing rows, not into matching.

A regular expression runs as written. One that backtracks badly on long notes can make typing slow;
nothing guards against that.

## Adding an operator

1. Add a node type, or a value to `is`, `has` or `status`, with its canonical text.
2. Teach `parseQuery`, `serializeQuery`, `compileQuery` and `matches` about it. The round-trip test
   generates trees from the node table and fails until all of them agree.
3. Add it to the operator list of the box and to [../search-syntax.md](../search-syntax.md).

A new name cannot change stored queries: a word with a colon is always stored with the colon
escaped. Texts typed by hand that used the name as a plain word (`estimate:30`) change their
meaning; mention it in the release notes.
