# Search: internals

How the query language of the search box is read, stored and evaluated, with the edge cases. The
user-facing description is [../search-syntax.md](../search-syntax.md); this page is for people who
work on the plugin or call its query functions. Where the search and the filters differ is on the page
[Inconsistencies and limitations](inconsistencies-and-limitations.md).

The examples assume that today is Saturday, 2026-12-19.

## Parts

The query language is a module without Obsidian or view dependencies, so that the search box, saved
filters, commands, links and other plugins use the same code.

The core syntax (words, phrases, regular expressions, groups, `OR`, `-`, square brackets and
`name:value`) is read by a package of its own, [`packages/shared/query-parser`](../../packages/shared/query-parser/README.md).
It gets the list of operators from the caller: each has a name and says whether it accepts a query in
parentheses (`name:(…)`) and whether it accepts a single value (`name:word`, `name:"a phrase"`). It
returns a syntax tree with positions; `parseQuery` turns that into the tree described here, giving
operators, fields and values their meaning and making `error` nodes.

| Function | Does |
| --- | --- |
| `parseQuery(text)` | Reads a text into a tree. It never fails: a term that cannot be read becomes an `error` node in its place |
| `problemsOf(tree)` | The `error` nodes of a tree, in their order |
| `withoutErrors(tree)` | The tree with its `error` nodes left out, for matching what could be read |
| `serializeQuery(tree)` | Writes a tree as its canonical text |
| `compileQuery(tree, now, { contexts, facts })` | Prepares a tree for matching: resolves dates against `now`, looks up the contexts `context:` names, keeps the `facts` for goals, people and blockers (see [Facts](#facts)), lowercases text, compiles regular expressions. It takes a tree without `error` nodes |
| `matches(compiled, task, list, opts)` | Whether one task or subtask matches. `opts.subtask` says whether it is a subtask (for `is:subtask`) |
| `matchesDeep(compiled, task, list, opts)` | Whether a top-level task or any task below it matches |
| `locateProblems(text)` | The `error` nodes of a text with their start and end |
| `queryShowsClosed(tree)` | Whether a query shows closed tasks under "Hide completed" (see [In the view](#in-the-view)) |
| `compileListQuery(tree, now, { contexts, facts })` | A test of which lists a tree finds by themselves (see [In the view](#in-the-view)); null if it asks for none |
| `matchesName(tree, name)` | Whether a memo name matches; operators that do not work on a name count as true |

Two guarantees hold and are tested with generated trees:

- **Round trip.** `parseQuery(serializeQuery(tree))` equals `tree`, for every valid tree.
- **Stable normal form.** `serializeQuery(parseQuery(text))` is the canonical spelling of `text`,
  and normalizing a canonical text changes nothing.
- **Every text has a tree.** `parseQuery` returns a tree for any string. A term with a problem is
  kept as typed in an `error` node, next to the terms that could be read.

The first one is the reason for most rules on this page: the tree keeps everything a text can say,
and the canonical text can say everything a tree can hold.

## Reading a query

### Tokens

| Token | Rule |
| --- | --- |
| Word | Characters up to the next whitespace, `(`, `)` or a quote (`"`, `“`, `”`, `„`). A backslash makes the next character an ordinary one: `a\ b` is one word with a space, `\-1` a word starting with `-` |
| Phrase | `"…"`, with `\"` and `\\` inside (a backslash before a curly quote makes it ordinary too). Curly quotes `“ ” „` open and close a phrase like `"`. Any other backslash is kept |
| Regular expression | `/…/` at the start of a term or of an operator's value, with `\/` for a slash inside. The tree holds the source with `\/` read as `/` |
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
- **A lone `-`**, and `-` followed by a space, is a word.
- **`or` in lower case** is a word.
- **A slash inside a word** is not a regular expression: `a/b/c` and `12/24` are words.
- **Case of names.** Operator names and their fixed values ignore case: `Status:Open` is
  `status:open`.
- **Chinese operator names** are not read. Chinese date words are, because the date values come
  from the quick-add parser.
- **The value of an operator** is a word, a phrase, a regular expression or a group. `title:a:b`
  is `title:` with the word `a:b`; an operator as a value needs parentheses: `title:(tag:#x)`.

### Repairs

Some texts are incomplete rather than wrong, most of all while they are typed. They are read as
what they are about to become, without a problem and without a trace in the tree:

| Text | Read as |
| --- | --- |
| An open `"`, `(`, `[` or `/…` at the end | Closed at the end: `call (bank OR tax` is `call (bank OR tax)` |
| A `)` without an opening one | Left out: `a) b` is `a b` |
| `OR` without a term on one of its sides | Left out: `a OR` is `a`, `OR a` is `a`, `a OR OR b` is `a OR b`, `(OR)` is an empty group (an `error` with the text `(OR)`) |

These cannot be `error` nodes: a lone `OR` or `)` means something else as soon as it stands between
other terms, so a tree holding one could not be written back.

### Problems

A term that cannot be read becomes an `error` node in the place of the term. The rest of the text
is read as usual: `invoice date:tomorow` is an `and` of the word `invoice` and an `error`.

An `error` holds the term's text as typed and a code:

| Code | Term | Example of `text` |
| --- | --- | --- |
| `missing-value` | An operator without a value | `tag:` |
| `bad-value` | A value the operator does not take | `status:maybe`, `date:tomorow`, `postponed:many`, `estimate:long`, `tag:#12`, `goal:(a b)`, `list:(is:open)`, `[postponed:many]` |
| `unsupported` | Obsidian's `section:` and `block:`, with their value | `block:(dog cat)` |
| `unknown-field` | A name in square brackets that is no field | `[colour:red]` |
| `bad-regex` | A regular expression that does not compile | `/(/` |
| `empty-group` | A group, phrase, regular expression or bracket with nothing in it | `()`, `""`, `//`, `[]` |

Details:

- **The text is one term**, from its first to its last character, without the `-` before it:
  `-date:tomorow` is a `not` of the `error` with the text `date:tomorow`.
- **As typed**, case and punctuation variants included (`Status：maybe`). The one change: a quote,
  parenthesis, bracket or slash that the end of the text closed is added, so that the text is
  complete on its own (`block:"dog c` at the end gives the text `block:"dog c"`).
- **Operators that take a query** (`title:`, `note:`, `content:`, `line:`, `match-case:`,
  `ignore-case:`, `task:`, `task-todo:`, `task-done:`) are read even when their value has a
  problem: `title:(bank date:tomorow)` is an `in` node holding an `and` with an `error`, and
  `title:/(/` an `in` node holding the `error` `/(/`. Every other operator with a wrong value is
  one `error` covering name and value; its code is that of the value where the value itself is
  wrong (`list:/(/` is `bad-regex`, `list:""` is `empty-group`), `bad-value` otherwise.
- **Square brackets** with a date or number field and no value (`[date]`) are `missing-value`. A
  flag takes no value, the word for "yes" (configured or built-in), `true` or `1`, or `null`,
  `no`, `false` or `0` for a negated flag. The order field is no query field.
- **No positions and no messages.** Where a problem is in the text, and the engine's message for a
  regular expression, are not part of the node: both would differ between a text and its canonical
  form, or between devices. `locateProblems(text)` gives the start and end of each `error` in a
  text, for callers that mark them.

## The tree

### Nodes

| Node | Fields | Canonical text |
| --- | --- | --- |
| `all` | | The empty query |
| `error` | `text`; `code` | `text`, unchanged |
| `and` | `terms` (two or more) | `a b` |
| `or` | `terms` (two or more) | `a OR b` |
| `not` | `term` | `-a` |
| `word` | `value` (not empty, one line) | `invoice` |
| `phrase` | `value` (not empty, one line) | `"pay invoice"` |
| `regex` | `source` (compiles) | `/v\d+/` |
| `in` | `field`: `title`, `note`, `content` or `line`; `term` | `title:bank`, `line:(ask invoice)` |
| `case` | `sensitive`; `term` | `match-case:API`, `ignore-case:api` |
| `scope` | `scope`: `top` or `tree`; `term` | `is:(context:Work)`, `has:(is:subtask tag:#x)` (always in parentheses) |
| `list` | `by`: `name`, `file` or `path`; `term` (a `word`, `phrase` or `regex`) | `list:Work`, `path:Projects/` |
| `list-task` | `term` | `list:(task:call)`, `list:(task:(call status:open))` |
| `list-tag` | `tag` (without `#`); `nested` | `list:(tag:#work)`, `list:(tag:#work/)` |
| `context` | `term` (a `word` or `phrase`: the context's name as typed); `reach`: `auto`, `any` or `self` | `context:Work`, `context-any:"Deep work"`, `context-self:Work` |
| `tag` | `tag` (a valid tag, without `#`); `nested`; `reach`: `auto`, `any` or `self` | `tag:#work`, `tag-any:#work/`, `tag-self:#work` |
| `status` | `value`: `open`, `done`, `failed`, `closed`, `in-progress` or `waiting` | `status:open` |
| `is` | `flag`: `important`, `urgent`, `repeating`, `shelved`, `postponed`, `overdue`, `waiting`, `blocked`, `actionable`, `favorite` or `subtask` | `is:important` |
| `has` | `what`: `note`, `subtasks`, `tag`, `date`, `start`, `time`, `deadline`, `goal`, `link`, `estimate` or `context` | `has:note` |
| `number` | `field`: `postponed`, `subtasks` or `estimate`; `value` | `postponed:>2`, `estimate:<=1h30m` |
| `repeat` | `term` (a `word`, `phrase` or `regex`) | `repeat:week` |
| `goal` | `term` (a `word` or `phrase`: the goal's name as typed); `reach`: `self`, or left out | `goal:"Ship v2"`, `goal-self:"Ship v2"` |
| `waiting`, `link` | `term` (a `word`, `phrase` or `regex`) | `waiting:Alice`, `link:example.com` |
| `date` | `field`: `date`, `start`, `deadline`, `completed` or `created`; `value` | `date:this-week` |

A **number value** is an exact number, a comparison (`<`, `<=`, `>`, `>=` with a number) or a range
of two numbers. Numbers are whole and not negative. For `estimate` they are minutes, read and written
as a duration (`90` is `1h30m`).

A **date value** is one of:

| Kind | Holds | Canonical text |
| --- | --- | --- |
| Day | A calendar date | `2026-12-31` |
| | An offset from today in days, weeks or months | `+3d`, `-2w`, `+1m`, `+0d` |
| | A month and day | `12/24` |
| | A named day: `today`, `tomorrow`, `yesterday`, a weekday with `coming`, `next` or nothing before it, `weekend` with `this`, `coming`, `next` or nothing before it, `end-of-month` | `friday`, `next-friday`, `this-weekend` |
| Period | `this`, `next` or `last` with `week`, `month` or `year` | `this-week` |
| | `next` or `last` with a count of days, weeks or months | `next-7d`, `last-2w` |
| | A month or a year | `2026-12`, `2026` |
| Comparison | `<`, `<=`, `>` or `>=` with a day | `<today` |
| Range | Two days | `today..+7d` |
| Presence | `none` or `any` | `none` |

An `error` node can stand wherever a term can: alone, in an `and`, `or` or `not`, and as the term
of an `in` or `case` node. It is valid when reading its `text` alone gives exactly that node.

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
| `has:subtask`, `has:tags`, `has:goals`, `has:links` | `has:subtasks`, `has:tag`, `has:goal`, `has:link` |
| `scheduled:today`, `due:today` | `date:today`, `deadline:today` |
| `estimate:90m` | `estimate:1h30m` |
| `[goal::[[Ship v2]]]`, `[waiting::[[Alice]]]` | `goal:"Ship v2"`, `waiting:Alice` |
| `task:call` | `call` |
| `task-todo:call`, `task-done:call` | `(call status:open)`, `(call status:closed)`: an `and` node |
| `list:(Work OR -task:call)` | `(list:Work OR -list:(task:call))`: every part of a list expression says something about the list alone |
| `[important]`, `[important:yes]`, `[important::yes]` | `is:important` |
| `[shelved:null]`, `[important:no]` | `-is:shelved`, `-is:important` |
| `[postponed:>2]`, `[date:<today]` | `postponed:>2`, `date:<today` |
| `date:"next friday"`, `date:下周五` | `date:next-friday` |
| `date:月底`, `date:eom` | `date:end-of-month` |
| `date:this-friday`, `date:本周五` | `date:friday` (the same day as quick add's `this friday`) |
| `date:day-after-tomorrow`, `date:后天`, `date:in-3-days`, `date:大后天` | `date:+2d`, `date:+3d` |
| `tag:work` | `tag:#work` |
| `Status:Open`, `status：open` | `status:open` |

In brackets, a field name is looked up as the inline fields of a task line are: the configured
name first, then the built-in English and Chinese names, a configured name shadowing a built-in
one. The tree and the canonical text hold the English name, so a stored query does not depend on
the settings.

### Canonical text

- **Words.** A `word` is written bare. A backslash goes before each character that would otherwise
  end or change it: whitespace, `(`, `)`, `"` and the curly quotes `“ ” „`, `\`, every `:` and `：`, a `-`, `/` or `[` at its
  start, and the `O` of a word that is exactly `OR`. Every colon is escaped, so a stored query
  keeps its meaning when an operator is added later: the word `10:30` is written `10\:30`.
- **Phrases.** A `phrase` is written in straight double quotes with `\"` and `\\` inside, and a
  backslash before a curly quote.
- **Regular expressions** are written between slashes, with `/` inside as `\/`.
- **Operators** are written `name:value` with the English name in lower case. A value that is a
  `word`, `phrase` or `regex` is written directly after the colon, any other node in parentheses:
  `title:bank`, `title:(-bank)`, `title:(tag:#x)`, `title:(/(/)`.
- **Groups.** An `and` or `or` inside another node is written in parentheses, except an `and`
  directly inside an `or`: `a b OR c`. A `not` of a group is `-(a b)`.
- **Spacing.** One space between terms, none at the start or end.
- **Errors.** An `error` node is written as its `text`, character for character, between its
  neighbors like any other term: `status:done Date:tomorow "pay invoice"`. Reading it there gives
  the same node again, because the text is one complete term.

## Matching

`matches` answers for one task or subtask and the list it is in. It works on a tree without
`error` nodes; see [Trees with errors](#trees-with-errors) for what callers do with the others. The view shows a top-level task
when it or any task below it matches; this is the same rule the tag filter follows.

| Node | Matches when |
| --- | --- |
| `word`, `phrase` | The text is part of the title, of one note line, of `#` followed by one of the tags, or of the list's name. Case is ignored unless a `case` node says otherwise |
| `regex` | It finds a match in one of the same places |
| `scope` | `top`: the term matches the top-level task alone. `tree`: the term matches the task or a task below it, each on its own. See the consequences below |
| `in` | Its term matches in the named place only. `content` is title and note. `line` tests the whole term against the title, then against each note line on its own |
| `list` | `name`: the list's name equals a `word` or `phrase` (ignoring case), or matches a `regex`. `file` and `path`: the file name without extension, or the vault path, contains the text |
| `list-task` | A task or subtask of the list, open or closed, matches the term as a query of its own; a word inside it is not looked for in the list's name |
| `list-tag` | The frontmatter of the list's file has the tag, in `tags` or `tag` (`QueryFacts.listTags`), exactly or with `nested` below it |
| `context` | One of the tags of the context of that name (ignoring case) is on the task, or on a task below it as the reach says. A name that is no context matches nothing |
| `tag` | The task has exactly that tag (ignoring case), or with `nested` a tag that starts with it and `/`; or a task below it does, as the reach says |
| `status` | The task's status. `closed` is `done` or `failed`; `in-progress` and `waiting` ask for the type of the status, so custom statuses of that type count. `status:waiting` is the status, `is:waiting` a person waited for |
| `is` | `postponed`: the postponed count is above zero. `overdue`: the task is open and its date or deadline is before today. `waiting`, `blocked`, `actionable`: as the view's icons and filters say, from the [facts](#facts). `favorite`: the list is in "My favorites", also a fact. `subtask`: the task has a parent |
| `has` | `subtasks`: at least one direct subtask. `date`: the task has its date, whether or not it has a start date. `goal`: the task's own line names one, also when its note is missing. `estimate`: an own estimate or one on a subtask. `context`: the task itself has a tag of any context |
| `number` | `subtasks` counts direct subtasks, open and closed. `estimate` is the time the row shows: the task's own, or the sum of its subtasks'; without one no value matches, `<` and `0m` included |
| `goal` | As the goal filter: the task or a task below it names the goal (ignoring case), or the list is linked to it (not for a subtask). Under an odd number of `not` nodes only the task's own line counts; inside a `scope` node only the one task tested, and the list's goal for the top-level task. With `reach: "self"` always the task's own line alone |
| `waiting` | The task is open and waits for a person whose name contains the text |
| `link` | One of the task's links, as written in the file (`[[Note]]`, `[Title](address)`), contains the text |
| `repeat` | The task has a repeat rule and the rule's text (`every 2 weeks`) matches the term |
| `date` | See [Dates](#dates) |

Consequences worth knowing:

- **The reach of `tag` and `context`.** These two look below the task: `auto` (`tag:`, `context:`)
  matches when the task or a task below it has the tag, but under an odd number of `not` nodes it
  looks at the task itself only, like the tag filter (positive: with subtasks, negative: the task's
  own tags). `any` (`tag-any:`) always looks at the task and the tasks below it, `self`
  (`tag-self:`) always at the task alone. So `title:call tag:#x` matches a task "Call bank" whose
  subtask is tagged `#x`, `title:call tag-self:#x` does not, and `-tag:#x` keeps a parent whose
  only `#x` is on a subtask while `-tag-any:#x` drops it.
- **Otherwise a subtask inherits nothing from its parent** except the list, and a task nothing from
  its subtasks: `title:call status:open` needs both on the same task.
- **The list name matches subtasks too**, so the word `work` shows every task of the list "Work",
  on every board.
- **Exclusion looks at one task.** `-tag:#x` and `-context:Work` are true for a parent without the
  tag itself, even when a subtask has it; the parent is shown with all its subtasks. This is what the
  negative tag filter does.
- **`scope` nodes.** `is:(…)` (`top`) tests its term on the top-level task the tested task belongs
  to, so a subtask tested against it answers for its parent and never brings a parent in on its
  own; `matches` takes that task as `opts.root` (`matchesDeep` passes it). `has:(…)` (`tree`) tests
  its term on the task and on each task below it, each with its own `is:subtask`. Inside both,
  `tag` and `context` look at the one task tested, whatever their reach. A word after `is:` or
  `has:` is still a flag or presence value; the group is what makes the node, so it is always
  written in parentheses (`is:(important)`).
- **The display rule is separate from the reach.** A top-level task is shown when it or any task
  below it matches the whole query, whatever the reach: `-context-any:Work` drops `b` with the
  subtask `c #work`, but a second subtask of `b` without the tag matches on its own and brings `b`
  back.
- **`context:` holds a name, not tags.** The contexts are looked up when the query is compiled, so a
  stored query keeps working when a context's tags change, and the view compiles its query again
  when they do. A task is in a context when it has one of the context's tags; the reach decides
  whether its subtasks count, as for `tag:`.
- **`list:(…)`** is one term: a part that says nothing about a list makes all of it one `error`. A
  problem inside `task:` stays inside it, as in every operator that takes a query.
- **`list-task` and `list-tag` ask about the list**, so the answer is kept per list and asked again when
  `QueryFacts.changes` says that a task or list changed. Without that, a list of n tasks would be
  searched n times.
- **`line:` with several words** needs them in the same line: `line:(ask invoice)` does not match
  a title with "ask" and a note line with "invoice".
- **`case` reaches everything below it**, regular expressions included, and an inner `case` wins.

### Facts

Goals, people and blockers are links into other notes and lists, which a task's own fields do not
resolve. `compileQuery` takes functions that answer for them (`QueryFacts`): the goals a task and a
list name, the people an open task waits for, whether a task is blocked or actionable, and whether a
list is a favorite.
`src/queryFacts.ts` answers from the task store, with the same functions the view uses, and the search
box and `queryTasks` pass it along. Without facts no task has a goal or a person and none is blocked.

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
| `date` | From its start date to its date; one of them alone; the deadline if it has neither. These are the days on which the "Today" filter shows the task |
| `start`, `deadline`, `completed`, `created` | That one day |

A day, period or range matches when the task's days and the value's days share a day. A comparison
on `date:` looks at the last of the task's days only, so `date:<today` means "was planned to be done
by yesterday" and not "started before today". Unlike `is:overdue` it includes closed tasks and leaves
out a passed deadline of a task with a later date. `none` matches a task without that date; `any` one with
it.

Dates are compared as `YYYY-MM-DD` strings. A view left open compiles its query again when the day
changes, together with the boards' own day rollover.

### Trees with errors

`withoutErrors` leaves out every `error` node, and then every node that is left without a term: a
`not`, `in` or `case` whose term is gone, an `and` or `or` with no terms. An `and` or `or` with one
term left becomes that term. If nothing is left, the result is `all`.

| Tree of | Without errors |
| --- | --- |
| `invoice date:tomorow` | `invoice` |
| `invoice OR date:tomorow` | `invoice` |
| `invoice -block:x` | `invoice` |
| `title:(bank date:tomorow)` | `title:bank` |
| `date:tomorow` | The empty query |

Two ways to treat a tree with errors, and who uses which:

- **Lenient**: match with `withoutErrors(tree)` and show the problems. The search box does this,
  so the rows follow what could be read while a term is still wrong or unfinished.
- **Strict**: match nothing while `problemsOf(tree)` is not empty. `queryTasks` does this, so a
  plugin or a rule never acts on more tasks than its query meant.

A feature that stores queries decides for itself and says so in its own specification.

## In the view

- **The box** keeps the text as typed. It is parsed on every change, but not while an input method
  is composing a character.
- **Problems.** While the tree has an `error` node, the box is marked and a line below it shows the
  first problem as a sentence that quotes the node's text. For `bad-value` the sentence says what
  was expected: "Unknown date" for the date operators, "Not a number" for `postponed:` and
  `subtasks:`, "Not a duration" for `estimate:`, "Unknown value" otherwise. The boards filter by the tree without
  its errors, so the rows follow the rest of the query and do not vanish at a typing mistake. A
  `missing-value` error at the very end of the text, with the cursor behind it, is not shown: the
  value is about to be typed.
- **Combination with the filters.** The query, the tag and list filters, the quick filters and the
  matrix filters are separate and all must pass. The filters are not part of the tree and not
  written into the box; [The filter as a query](#the-filter-as-a-query) converts between the two.
- **The pill** shows the text as typed, not the canonical text.
- **"Hide completed".** The list boards, "Unscheduled" and "Matrix" show closed tasks during a
  search when the tree without its errors contains, anywhere, a `word`, `phrase` or `regex` that is not the value of
  a `list`, `list-task`, `context`, `repeat`, `goal`, `waiting` or `link` node, a `status` node with `done`, `failed` or `closed`, or a `date` node on
  `completed`. Otherwise the toggle decides. `status:open` therefore does not unhide anything.
- **"Matches in other views"** runs the same compiled query over the top-level tasks of all lists,
  with the subtask rule, ignoring the filters and "Hide completed".
- **"Matching lists"** and the sidebar's list search test the lists themselves with
  `compileListQuery`. It keeps the nodes `word`, `phrase`, `regex`, `list`, `list-task` and `list-tag`
  and the `and`, `or`, `not` and `case` around them, and leaves out every other node, so an `or` with
  a left out branch is decided by the others. Text is looked for in the list's name only. If no kept
  term stands outside a `not`, the query finds no lists.
- **Memos.** The memo list uses only the nodes that work on a name: `all`, `and`, `or`, `not`,
  `word`, `phrase`, `regex` and `case`. Errors are left out as on the boards. Any other node counts as true, and a note below the box
  says that operators do not apply to memos.

## The filter as a query

`src/view/filterQuery.ts` in the plugin converts the whole filter of a view into one search text and back. It is internal: nothing
in the interface uses it yet, and it is not part of the API for other plugins.

| Function | Does |
| --- | --- |
| `filterToQuery(ctx)` | The filter as a text: the chosen contexts, the tag, list and goal pills in their order, the active quick filter or matrix filters of the shown board, then the search |
| `readFilterQuery(ctx, text)` | What a text says: `contexts`, `filters`, and the rest as `query`. Changes nothing |
| `applyFilterQuery(ctx, text)` | Makes the text the whole filter: replaces the pills, the search, the filters of the shown board and the saved choice of contexts. The section stays |

**The guarantee** is the same tasks, not the same text: the filter, its text typed into the search box, and the filter read from
the text show the same tasks. A test checks this with random filters. A term becomes a control only if it means exactly that.

| Control | Written as |
| --- | --- |
| Tag, context or goal | `tag:#x`, `context:Work`, `goal:"Ship v2"` |
| The same next to a search that depends on the subtask | `is:(has:(tag:#x)) call` |
| Hidden tag, context or goal | `is:(-tag:#x)`, `is:(-context:Work)`, `is:(-goal-self:"Ship v2")` |
| Lists, hidden list | `(list:Work OR list:Home)`, `-list:Work` |
| "Unassigned", hidden "Unassigned" | `is:(-has:(has:context))`, `is:(has:(has:context))` |
| Quick filters | `is:(date:today)`, `is:(is:overdue)`, `is:(status:in-progress)`, `is:favorite`, … |

Edge cases:

- **Order.** Contexts come first and the search last. The pills keep their order, but the shown lists are one term at the place of
  the first. A text that was written and read once stays the same from then on.
- **Spelling.** The search is kept as typed when nothing else filters, or when no term becomes a control. Otherwise it is written
  in its canonical form.
- **Terms with a problem** stay in the search as typed.
- **Names.** `list:` ignores case; if two lists differ only in case, the text says `match-case:(list:Work)`. A pill for a list that
  no longer exists filters nothing and is left out.
- **"Hide completed"** gives the same result either way: none of the written terms makes a search show closed tasks.

What can't be expressed, and why `-tag:#x` stays in the search, is in
[Inconsistencies and limitations](inconsistencies-and-limitations.md#search-and-filters).

## Speed

A query is parsed and compiled once per change of the text, not once per task. A compiled `word`
is a lowercased string, a `date` two day strings, a `tag` a lowercased tag. Matching a task costs
a few string searches per text node, as the search before it did. Lowercased titles and notes are
not cached; with several thousand tasks the time goes into drawing rows, not into matching.

A regular expression runs as written. One that backtracks badly on long notes can make typing slow;
nothing guards against that.

## Adding an operator

1. Add a node type, or a value to `is`, `has` or `status`, with its canonical text.
2. Add its name to `OPERATORS` in `packages/shared/task-query/src/parse.ts`, with what it accepts. The
   query-parser package needs no change.
3. Teach `parseQuery`, `serializeQuery`, `compileQuery` and `matches` about it. The round-trip test
   generates trees from the node table and fails until all of them agree.
4. Add it to the operator list of the box and to [../search-syntax.md](../search-syntax.md).

A new name cannot change stored queries: a word with a colon is always stored with the colon
escaped. Texts typed by hand that used the name as a plain word (`due:today`, `goal:x`) change their
meaning; mention it in the release notes.
