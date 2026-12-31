## ADDED Requirements

### Requirement: Words and phrases

In a query, the plugin SHALL read a run of characters without whitespace as a word and text in
double quotes as a phrase, in which `\"` stands for a quote and `\\` for a backslash. A word or
phrase SHALL match a task whose title, one of whose note lines, one of whose tags written with its
`#`, or whose list's name contains the text, ignoring case. Outside quotes a backslash SHALL make
the next character an ordinary one. An empty query SHALL match every task.

#### Scenario: Word in each place
- **GIVEN** a task `Call bank` with the note `ask about invoice`, a task `Pay` tagged `#invoices` and a task `Review` in the list `Invoices`
- **WHEN** the query is `INVOICE`
- **THEN** all three tasks match

#### Scenario: Phrase
- **GIVEN** the tasks `Pay invoice today` and `Invoice to pay`
- **WHEN** the query is `"pay invoice"`
- **THEN** only `Pay invoice today` matches

#### Scenario: Quote inside a phrase
- **GIVEN** the task `Read "Dune"`
- **WHEN** the query is `"read \"dune\""`
- **THEN** the task matches

#### Scenario: Special characters as text
- **GIVEN** the tasks `Check status:open filter` and `Cool to -1 degrees`
- **THEN** the query `"status:open"` matches only the first, and `\-1` and `"-1"` only the second

#### Scenario: Empty query
- **WHEN** the query is empty or only spaces
- **THEN** every task matches

### Requirement: Combining terms

Terms separated by whitespace SHALL all have to match. `OR` in capital letters between terms SHALL
match when either side does, and SHALL bind weaker than whitespace. A `-` directly before a term
SHALL match when the term does not. Parentheses SHALL group terms. A quote, parenthesis, square
bracket or regular expression that is still open at the end of the query SHALL be read as closed
there. A `)` without an opening one, and an `OR` without a term on one of its sides, SHALL be left
out.

#### Scenario: All words
- **GIVEN** a task `Invoice for March` with the note `pay by Friday` and a task `Pay rent`
- **WHEN** the query is `pay invoice`
- **THEN** only `Invoice for March` matches

#### Scenario: Either word
- **GIVEN** the tasks `Send invoice`, `File receipt` and `Call bank`
- **WHEN** the query is `invoice OR receipt`
- **THEN** `Send invoice` and `File receipt` match

#### Scenario: OR binds weaker than a space
- **GIVEN** the tasks `Pay invoice`, `Send receipt`, `Pay receipt`
- **WHEN** the query is `pay invoice OR send receipt`
- **THEN** `Pay invoice` and `Send receipt` match
- **WHEN** the query is `pay (invoice OR send) receipt`
- **THEN** no task matches

#### Scenario: Exclusion
- **GIVEN** the tasks `Invoice paid`, `Invoice open` and `Rent paid`
- **THEN** the query `invoice -paid` matches only `Invoice open`, and `-(invoice paid)` matches `Invoice open` and `Rent paid`

#### Scenario: Lowercase or
- **GIVEN** the task `Black or white`
- **WHEN** the query is `black or white`
- **THEN** the task matches, with `or` read as a word

#### Scenario: Open parenthesis
- **GIVEN** the tasks `Call bank` and `Call tax office`
- **WHEN** the query is `call (bank OR tax`
- **THEN** both match

#### Scenario: Dangling OR and parenthesis
- **GIVEN** the tasks `Send invoice` and `Call bank`
- **THEN** the queries `invoice OR`, `OR invoice` and `invoice)` match only `Send invoice`, and `invoice OR OR bank` matches both

### Requirement: Regular expressions

A term that starts with `/` and runs to the next `/` not preceded by a backslash SHALL be read as a
JavaScript regular expression and tested against the same places as a word, ignoring case. A slash
inside a word SHALL NOT start one.

#### Scenario: Regular expression
- **GIVEN** the tasks `Release v2.10` and `Release notes`
- **WHEN** the query is `/v\d+\.\d+/`
- **THEN** only `Release v2.10` matches

#### Scenario: Slash inside a word
- **GIVEN** the task `Compare a/b/c`
- **WHEN** the query is `a/b/c`
- **THEN** the task matches

### Requirement: Operators

An operator SHALL be one of the names of this specification directly followed by `:` and a value,
with no space around the colon. Names and fixed values SHALL ignore case. A value SHALL be a word, a
phrase, a regular expression, or for operators that take a query (the text operators, Obsidian's
task operators, and `is:` and `has:` as "Top-level and whole-tree groups" says) a group in
parentheses. A word
with a colon whose first part is not an operator name SHALL be read as a word. Operator names SHALL
be English.

#### Scenario: Value with spaces
- **GIVEN** the lists `Side projects` and `Side`
- **WHEN** the query is `list:"Side projects"`
- **THEN** only the tasks of `Side projects` match

#### Scenario: Not an operator
- **GIVEN** the tasks `Meeting at 10:30` and `See https://example.com`
- **THEN** the query `10:30` matches the first and `https://example.com` the second

#### Scenario: Case of names
- **WHEN** the query is `Status:Open`
- **THEN** it means the same as `status:open`

#### Scenario: No Chinese operator names
- **GIVEN** the task `标签:#工作 说明`
- **WHEN** the query is `标签:#工作`
- **THEN** it is read as a word and matches that task

### Requirement: Text operators

`title:` and `note:` SHALL match their value in the title or in the note only, and `content:` in
either but not in tags or the list's name. `line:` SHALL match when its whole value matches within
the title or within a single note line. `match-case:` SHALL match its value with upper and lower
case as written, `ignore-case:` ignoring case. These operators SHALL take a word, a phrase, a
regular expression or a group.

#### Scenario: Title and note
- **GIVEN** a task `Call bank` with the note `ask about invoice`
- **THEN** `title:bank` and `note:invoice` match it, and `title:invoice` and `note:bank` do not

#### Scenario: Content leaves out tags and list
- **GIVEN** the task `Send invoice` in the list `Work`, and the task `Review` with the note `see invoice` and the task `Pay` in the list `Invoices`
- **WHEN** the query is `content:invoice`
- **THEN** `Send invoice` and `Review` match, and `Pay` does not

#### Scenario: Same line
- **GIVEN** a task `Ask bank` with the note line `invoice missing` and a task `Ask about invoice`
- **WHEN** the query is `line:(ask invoice)`
- **THEN** only `Ask about invoice` matches

#### Scenario: Case
- **GIVEN** the tasks `Update API docs` and `Visit apiary`
- **THEN** `match-case:API` matches only the first, and `api` both

#### Scenario: Group as value
- **GIVEN** the tasks `Call bank`, `Call tax office` and `Bank holiday`
- **WHEN** the query is `title:(call (bank OR tax))`
- **THEN** `Call bank` and `Call tax office` match

### Requirement: List and tag operators

`list:` SHALL match the tasks of the list whose name equals its value, ignoring case, or matches its
regular expression. `file:` SHALL match when the list's file name without extension contains the
value, `path:` when the list file's vault path does. `tag:` SHALL match a task that has exactly the
named tag, ignoring case, with or without `#` in the value; with a `/` at the end of the value it
SHALL instead match a task with a tag nested below the named one. Which tasks `tag:` looks at besides
the task itself is set by "Reach of tag and context operators". The value of `tag:` SHALL be a tag as
Obsidian defines it.

#### Scenario: List by name
- **GIVEN** the lists `Work` and `Homework`
- **WHEN** the query is `list:work`
- **THEN** only the tasks of `Work` match

#### Scenario: File and path
- **GIVEN** the list files `Lists/Projects/Alpha.md` and `Lists/Home.md`
- **THEN** `path:Projects/` matches the tasks of `Alpha`, and `file:ho` those of `Home`

#### Scenario: Exact tag
- **GIVEN** the tasks `a #work`, `b #work/client` and `c #homework`
- **THEN** `tag:#work` and `tag:work` match only `a`

#### Scenario: Nested tags
- **GIVEN** the tasks `a #work`, `b #work/client` and `c #work/client/acme`
- **THEN** `tag:#work/` matches `b` and `c`, and `tag:#work OR tag:#work/` all three

### Requirement: List expressions

`list:` with parentheses SHALL match the tasks of every list that matches the expression in them. In
it, a word, phrase or regular expression SHALL mean the list's name, as directly after `list:`;
`task:` with a value SHALL match a list in which a task or subtask, open or closed, matches the value
as a query of its own; `tag:` SHALL match a list whose file has the tag in its frontmatter, in the
property `tags` or `tag`, ignoring case, with a `/` at the end for tags nested below it. Inside
`task:`, text SHALL NOT be looked for in the list's name. The terms SHALL combine with spaces, `OR`,
`-` and parentheses. Any other operator and square brackets SHALL make the whole `list:(…)` a
problem.

#### Scenario: Lists by a task in them
- **GIVEN** the list `Bank` with the tasks `Call Anna` and `Pay rent`, and the list `Home` with the task `Clean`
- **WHEN** the query is `list:(task:call)`
- **THEN** `Call Anna` and `Pay rent` match, and `Clean` does not

#### Scenario: Task query
- **GIVEN** the list `A` with the task `Call Anna #x`, and the list `B` with the tasks `Call Ben` and `Write #x`
- **WHEN** the query is `list:(task:(call tag:#x))`
- **THEN** only the task of `A` matches

#### Scenario: Name of the list is no text of its tasks
- **GIVEN** the list `Work` with the task `Write`, and the list `Home` with the task `Work out`
- **WHEN** the query is `list:(task:work)`
- **THEN** only `Work out` matches

#### Scenario: Lists by the tags of their file
- **GIVEN** the list `Alpha` whose frontmatter has `tags: [project, area/work]`, and the list `Beta` with the task `b #project`
- **THEN** `list:(tag:#project)` and `list:(tag:#area/)` match only the tasks of `Alpha`

#### Scenario: Combined terms
- **GIVEN** the lists `Work`, `Home` and `Trips`, of which `Home` has a task `Call Anna`
- **THEN** `list:(Work OR Home)` matches the tasks of `Work` and `Home`, and `list:((Work OR Home) -task:call)` those of `Work`

#### Scenario: Change to a list
- **GIVEN** the search `list:(task:call)` in "All" and the list `Home` with the tasks `Clean` and `Write`
- **WHEN** `Write` is renamed to `Call Anna`
- **THEN** `Clean` and `Call Anna` are shown

### Requirement: Context operator

`context:` SHALL match the tasks of the context ("My contexts") whose name equals its value, ignoring
case: a task that has one of the context's tags is in it. Which tasks `context:` looks at besides the
task itself is set by "Reach of tag and context operators". A name that is no context SHALL match no
task. The value SHALL be a
word or a phrase, and the tree SHALL hold the name as typed, so that a stored query does not depend
on the contexts that exist.

#### Scenario: Tasks of a context
- **GIVEN** the context `Work` with the tag `#work` and the tasks `a #work`, `b` with the subtask `c #work`, and `d #home`
- **WHEN** the query is `context:work`
- **THEN** `a` and `b` are shown, and `d` is not

#### Scenario: Not in a context
- **GIVEN** the same context and tasks
- **WHEN** the query is `-context:Work`
- **THEN** `b` and `d` are shown, and `a` is not

#### Scenario: Name with spaces and unknown names
- **GIVEN** the context `Deep work` with the tag `#focus` and the task `a #focus`
- **THEN** `context:"deep work"` shows `a`, and `context:Garden` shows no task

### Requirement: Status and flag operators

`status:` SHALL take `open`, `done`, `failed` and `closed` (done or failed), and `in-progress` and
`waiting` for the tasks whose status has that type. `is:` SHALL take the same values with the same
meaning except `waiting`, and `important`, `urgent`, `repeating` (has a repeat rule),
`shelved`, `postponed` (postponed at least once), `overdue` (open, with a date or deadline before
today), `waiting` (open, waiting for somebody), `blocked` (has an open blocker), `actionable` (open,
neither blocked nor waiting, see task-dependencies "Actionable tasks"), `favorite` (in a list of "My
favorites") and `subtask` (has a parent task). `has:` SHALL take `note`, `subtasks` or `subtask` (at
least one direct subtask), `tag` or `tags` (any tag), `date`, `start`, `deadline`, `time`, `goal` or
`goals` (the task names a goal itself), `link` or `links` (to a note or web page), `estimate`, and
`context` or `contexts` (the task itself has a tag of any context).

#### Scenario: Status
- **GIVEN** the tasks `- [ ] a`, `- [x] b` and `- [-] c`
- **THEN** `status:open` matches `a`, `status:done` matches `b`, `status:failed` matches `c`, and `status:closed` matches `b` and `c`

#### Scenario: Status through is
- **GIVEN** the tasks `- [ ] a` and `- [x] b`
- **THEN** `is:done` matches `b` and `-is:open` matches `b`

#### Scenario: Flags
- **GIVEN** today is 2026-12-19 and the tasks `- [ ] a [important::yes]`, `- [ ] b 🔁 every week 📅 2026-12-20`, `- [ ] c 📅 2026-12-18` and `- [x] d 📅 2026-12-18 ✅ 2026-12-18`
- **THEN** `is:important` matches `a`, `is:repeating` matches `b`, and `is:overdue` matches only `c`

#### Scenario: Presence
- **GIVEN** the tasks `- [ ] a ⏰ 09:00 📅 2026-12-20`, `- [ ] b #x` and `- [ ] c` with the subtask `- [ ] d`
- **THEN** `has:time` and `has:date` match `a`, `has:tag` and `has:tags` match `b`, `has:subtasks` and `has:subtask` match `c`, and `is:subtask` matches `d`

#### Scenario: Overdue by the deadline
- **GIVEN** today is 2026-12-19 and the open tasks `a 📅 2026-12-21 🗓️ 2026-12-18`, `b 🗓️ 2026-12-18` and `c 🗓️ 2026-12-19`
- **THEN** `is:overdue` matches `a` and `b`

#### Scenario: Waiting, blocked and actionable
- **GIVEN** the list `Work` with `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]]`, `- [ ] c [waiting::Bob]`, `- [x] d [waiting::Bob]` and `- [ ] e`
- **THEN** `is:blocked` matches `b`, `is:waiting` matches `c`, and `is:actionable` matches `a` and `e`

#### Scenario: Presence of the newer fields
- **GIVEN** the tasks `a 🗓️ 2026-12-20`, `b [goal::[[Ship v2]]]`, `c [estimate::1h]`, `d` with the link `[[Plan]]`, and `e`
- **THEN** `has:deadline` matches `a`, `has:goal` and `has:goals` match `b`, `has:estimate` matches `c`, and `has:link` and `has:links` match `d`

#### Scenario: Status types
- **GIVEN** the tasks `- [/] a`, `- [&] b`, `- [ ] c [waiting::Bob]` and `- [ ] d`
- **THEN** `status:in-progress` and `is:in-progress` match `a`, `status:waiting` matches `b`, and `is:waiting` matches `c`

#### Scenario: Any context
- **GIVEN** the contexts `Work` (`#work`) and `Home` (`#home`), and the tasks `a #work`, `b` with the subtask `c #home`, and `d #x`
- **THEN** `has:context` matches `a` and `c`, and `is:(-has:(has:context))` shows only `d`

#### Scenario: Favorite lists
- **GIVEN** the list `Work` in "My favorites" with the task `a`, and the list `Home` with the task `b`
- **THEN** `is:favorite` shows `a`

### Requirement: Number operators

`postponed:` SHALL compare how often a task was postponed, `subtasks:` the number of its direct
subtasks, open and closed. The value SHALL be a whole number, a comparison with `<`, `<=`, `>` or
`>=`, or a range `a..b` including both ends. `repeat:` SHALL match a task that has a repeat rule
whose text contains the value.

#### Scenario: Comparison
- **GIVEN** the tasks `a [postponed::1]`, `b [postponed::3]` and `c`
- **THEN** `postponed:>2` matches `b`, `postponed:1` matches `a`, and `postponed:0` matches `c`

#### Scenario: Range of subtasks
- **GIVEN** a task `a` with two subtasks and a task `b` with six
- **WHEN** the query is `subtasks:2..5`
- **THEN** only `a` matches

#### Scenario: Repeat rule
- **GIVEN** the tasks `a 🔁 every week`, `b 🔁 every 2 weeks` and `c 🔁 every month`
- **THEN** `repeat:week` matches `a` and `b`, and `repeat:"every week"` only `a`

### Requirement: Estimate operator

`estimate:` SHALL compare the estimated time that a task's row shows: its own estimate, or without one
the sum of its subtasks'. The value SHALL be a duration as in the file (`30m`, `1h30m`), a comparison
with one, or a range of two. A task without an estimate SHALL match none of them.

#### Scenario: Compare estimates
- **GIVEN** the tasks `a [estimate::30m]`, `b [estimate::2h]`, `c`, and `d` with the subtasks `d1 [estimate::30m]` and `d2 [estimate::45m]`
- **THEN** `estimate:<=30m` matches `a` and `d1`, `estimate:>1h` matches `b` and `d`, `estimate:1h..2h` matches `b` and `d`, and `-has:estimate` matches only `c`

#### Scenario: Not a duration
- **WHEN** the text `estimate:long` is read
- **THEN** it is a problem with the code `bad-value`

### Requirement: Goal, waiting and link operators

`goal:` SHALL take the exact name of a goal, ignoring case, and match as the goal filter does: tasks
that name the goal themselves or on a subtask, and the tasks of lists linked to it; under an odd number
of `-` only a goal the task names itself counts, and inside `is:(…)` and `has:(…)` only the one task
tested. `goal-self:` SHALL match only the tasks whose own line names the goal, wherever it stands.
`waiting:` SHALL match an open task that waits for somebody whose name contains the value.
`link:` SHALL match a task with a link that contains the value, in its address, note name or title.

#### Scenario: Goal
- **GIVEN** the list `Website` linked to the goal `Ship v2` with the task `a`, and the list `Work` with `b [goal::[[Ship v2]]]`, `c` with the subtask `c1 [goal::[[Ship v2]]]`, and `d [goal::[[Learn piano]]]`
- **THEN** `goal:"ship v2"` shows `a`, `b` and `c`, and `-goal:"ship v2"` shows `a`, `c` and `d`

#### Scenario: Goal of the task itself
- **GIVEN** the lists of the scenario "Goal"
- **THEN** `is:(goal-self:"Ship v2")` shows only `b`, and `is:(-goal-self:"Ship v2")` shows `a`, `c` and `d`

#### Scenario: Person
- **GIVEN** the tasks `- [ ] a [waiting::[[Alice Smith]]]`, `- [ ] b [waiting::Bob]` and `- [x] c [waiting::Bob]`
- **THEN** `waiting:alice` matches `a` and `waiting:bob` matches `b`

#### Scenario: Link
- **GIVEN** the task `a` with the link `[[Plan]]` and the task `b` with the link `[Docs](https://example.com/x)`
- **THEN** `link:plan` matches `a`, and `link:example.com` and `link:docs` match `b`

### Requirement: Date operators

`date:` SHALL look at the days a task is planned for, the days on which the quick filter "Today" shows
it: from its start date to its date, one of them alone, or for a task with neither its deadline (see
task-operations "Deadline-only tasks"), or for a completed or failed task without any of these its completion
date (see planning-boards "Tasks on a day"). `deadline:`, `start:`, `completed:` and `created:` SHALL look at
the deadline, the start date, the day of completion or failure, and the creation date. `scheduled:`
SHALL mean the same as `date:` and `due:` the same as `deadline:`. A
day, period or range as value SHALL match when it shares at least one day with the task's days; a
comparison SHALL compare a single date, for `date:` the last of the task's days. `none` SHALL match a
task without that date (for `date:` an unscheduled one, also when it is completed) and `any` one with it.

#### Scenario: Planned span
- **GIVEN** today is 2026-12-19 and the tasks `a 🛫 2026-12-17 📅 2026-12-21`, `b 📅 2026-12-19` and `c 📅 2026-12-20`
- **WHEN** the query is `date:today`
- **THEN** `a` and `b` match

#### Scenario: Comparison uses the date
- **GIVEN** today is 2026-12-19 and the tasks `a 🛫 2026-12-17 📅 2026-12-21` and `b 📅 2026-12-18`
- **WHEN** the query is `date:<today`
- **THEN** only `b` matches

#### Scenario: Other dates
- **GIVEN** today is 2026-12-19 and the tasks `- [x] a ✅ 2026-12-10`, `- [-] b ❌ 2026-12-19` and `- [ ] c ➕ 2026-11-01`
- **THEN** `completed:today` matches `b`, `completed:<today` matches `a`, and `created:2026-11` matches `c`

#### Scenario: None and any
- **GIVEN** the tasks `a 📅 2026-12-19`, `b 🛫 2026-12-19` and `c`
- **THEN** `date:none` matches `c`, `date:any` matches `a` and `b`, and `start:any` matches `b`

#### Scenario: Deadline
- **GIVEN** today is 2026-12-19 and the tasks `a 📅 2026-12-19 🗓️ 2026-12-23`, `b 🗓️ 2026-12-19` and `c 📅 2026-12-23`
- **THEN** `deadline:today` and `due:today` match `b`, `deadline:next-7d` matches `a` and `b`, and `deadline:none` matches `c`

#### Scenario: Same tasks as the Today filter
- **GIVEN** today is 2026-12-19 and the tasks `a 📅 2026-12-19`, `b 🛫 2026-12-17 📅 2026-12-21`, `c 🗓️ 2026-12-19`, `d 📅 2026-12-21 🗓️ 2026-12-19`, `e 📅 2026-12-18` and `f 🛫 2026-12-19`
- **THEN** `date:today` and `scheduled:today` match `a`, `b`, `c` and `f`, the tasks that the quick filter "Today" shows

#### Scenario: Completed task without a date
- **GIVEN** today is 2026-12-19 and the tasks `- [x] a ✅ 2026-12-19` and `- [x] b 📅 2026-12-18 ✅ 2026-12-19`
- **THEN** `date:today` and `date:none` match only `a`, and `date:any` matches only `b`

### Requirement: Date values

A date value SHALL be one of the following, relative values being worked out against the current
day whenever the query is evaluated. Weeks SHALL run from Monday to Sunday. Words separated by
spaces in the table SHALL also be accepted joined by hyphens, and the hyphenated form in quotes
with spaces.

| Value | Days |
| --- | --- |
| `YYYY-MM-DD` | That day |
| `today`, `tomorrow`, `yesterday` | Relative to today |
| The weekday, weekend and end-of-month words of quick-add-parsing "Dates" and "Weekday dates", in English and Chinese | As quick add resolves them |
| `M/D` | That day in the current year |
| `+Nd`, `-Nd`, `+Nw`, `-Nw`, `+Nm`, `-Nm` | Today plus or minus N days, weeks or months (clamped to the end of the month) |
| `this-week`, `next-week`, `last-week` | That calendar week |
| `this-month`, `next-month`, `last-month`, `this-year`, `next-year`, `last-year` | That calendar month or year |
| `next-Nd`, `next-Nw`, `next-Nm` | Today up to the day N days, weeks or months ahead |
| `last-Nd`, `last-Nw`, `last-Nm` | The day N days, weeks or months ago up to today |
| `YYYY-MM`, `YYYY` | That month or year |
| `<day`, `<=day`, `>day`, `>=day` | Before, up to, after, from that day |
| `day..day` | From the first to the second day, both included; nothing if the second is earlier |
| `none`, `any` | No date, any date |

#### Scenario: Periods
- **GIVEN** today is Saturday, 2026-12-19, and tasks dated 2026-12-13, 2026-12-14, 2026-12-20 and 2026-12-21
- **THEN** `date:this-week` matches those of 2026-12-14 and 2026-12-20, `date:next-week` that of 2026-12-21 and `date:last-week` that of 2026-12-13

#### Scenario: Offsets and counted periods
- **GIVEN** today is 2026-12-19 and tasks dated 2026-12-19, 2026-12-26 and 2026-12-27
- **THEN** `date:+7d` matches that of 2026-12-26, `date:next-7d` those of 2026-12-19 and 2026-12-26, and `date:today..+8d` all three

#### Scenario: Weekday words
- **GIVEN** today is Saturday, 2026-12-19, and tasks dated 2026-12-25 and 2026-12-31
- **THEN** `date:friday`, `date:next-friday`, `date:"next friday"` and `date:下周五` match that of 2026-12-25, and `date:月底` and `date:end-of-month` that of 2026-12-31

#### Scenario: Month and day
- **GIVEN** today is 2026-12-19 and tasks dated 2026-01-05 and 2027-01-05
- **WHEN** the query is `date:1/5`
- **THEN** only that of 2026-01-05 matches

#### Scenario: Month and year
- **GIVEN** tasks completed on 2026-11-30 and 2026-12-01
- **THEN** `completed:2026-12` matches the second and `completed:2026` both

#### Scenario: Day change
- **GIVEN** a view left open with the search `date:today` and a task dated 2026-12-20
- **WHEN** the day changes from 2026-12-19 to 2026-12-20
- **THEN** the task is shown

### Requirement: Fields in square brackets

The plugin SHALL read `[field]`, `[field:value]` and `[field::value]` as the operator for that
field: `important`, `urgent` and `shelved` as the flags of `is:`, `postponed` and `subtasks` as
numbers, `estimate` as a duration, `date`, `start`, `deadline`, `completed` and `created` (also
`scheduled` and `due`) as dates, and `goal` and `waiting` as their operators, whose value MAY be a link
as in a task line. A field name SHALL be looked up as in
a task line: the configured field name first, then the built-in English and Chinese names, a
configured name shadowing a built-in one. For a flag, no value or the configured or built-in word
for "yes" SHALL mean the flag is set, and `null` or `no` that it is not.

#### Scenario: Same as the operators
- **WHEN** a query uses square brackets
- **THEN** `[important]` means the same as `is:important`, `[postponed:>2]` as `postponed:>2`, `[date:<today]` as `date:<today` and `[shelved:null]` as `-is:shelved`

#### Scenario: Copied from a task line
- **GIVEN** the tasks `a [important::yes]` and `b`
- **WHEN** the query is `[important::yes]`
- **THEN** only `a` matches

#### Scenario: Goal and person copied from a task line
- **WHEN** a query uses `[goal::[[Ship v2]]]`, `[waiting::[[Alice]]]` or `[estimate::1h]`
- **THEN** it means the same as `goal:"Ship v2"`, `waiting:Alice` or `estimate:1h`

#### Scenario: Configured and built-in names
- **GIVEN** the field name for "important" is configured as `prio`, and the tasks `a [prio::yes]` and `b`
- **THEN** `[prio]`, `[重要]` and `[important]` match only `a`

#### Scenario: Date fields copied from a task line
- **GIVEN** the deadline field is configured as `by`, and the tasks `a [scheduled::2026-12-05] [by::2026-12-09]` and `b 📅 2026-12-06`
- **THEN** `[scheduled::2026-12-05]` and `[by::2026-12-09]` match only `a`, and `[scheduled]` matches both

### Requirement: Obsidian task operators

`task:` SHALL match its value as a query, `task-todo:` its value on open tasks only, and
`task-done:` its value on completed or failed tasks only.

#### Scenario: Task operators
- **GIVEN** the tasks `- [ ] Call bank`, `- [x] Call tax office` and `- [ ] Email bank`
- **THEN** `task:call` matches the first two, `task-todo:call` the first, and `task-done:(call OR email)` the second

### Requirement: Reach of tag and context operators

`tag:` and `context:` SHALL match a task when the task or a task below it has the tag or is in the
context, and under an odd number of `-` SHALL look at the task itself only, as the tag filter does:
`tag:#x` finds a task with a tagged subtask, and `-tag:#x` hides only the tasks tagged themselves.
`tag-any:` and `context-any:` SHALL always look at the task and the tasks below it, `tag-self:` and
`context-self:` always at the task itself only. They take the same values as `tag:` and `context:`.

#### Scenario: Tag on a subtask
- **GIVEN** the tasks `a #x`, `b` with the subtask `c #x`, and `d`
- **THEN** `tag:#x` matches `a`, `b` and `c`, `title:b tag:#x` matches `b`, and `-tag:#x` matches `b` and `d`

#### Scenario: Always with subtasks
- **GIVEN** the same tasks, and the context `Work` with the tag `#x`
- **THEN** `tag-any:#x` and `context-any:Work` match `a`, `b` and `c`, and `-tag-any:#x` and `-context-any:Work` match only `d`

#### Scenario: Only the task itself
- **GIVEN** the same tasks and context
- **THEN** `tag-self:#x` and `context-self:Work` match `a` and `c`, `title:b tag-self:#x` matches no task, and `-tag-self:#x` and `-context-self:Work` match `b` and `d`

### Requirement: Top-level and whole-tree groups

`is:` and `has:` followed by a group in parentheses SHALL take a query. `is:(Q)` SHALL match when the
top-level task alone matches `Q`; when a subtask is tested, `is:(Q)` SHALL test its top-level task,
so that no subtask brings its parent in through it. `has:(Q)` SHALL match when the task or a task
below it matches `Q`, each tested on its own. Inside both, `tag:` and `context:` and their variants
SHALL look at the one task tested. `is:` and `has:` with a word keep their meaning as flags and
presence values.

#### Scenario: Only the top-level task
- **GIVEN** the contexts `Work` (`#work`), `Home` (`#home`) and `Car` (`#car`), and the tasks `a #work`, `b` with the subtask `c #work`, `d #home #car` and `e #home`
- **THEN** `is:(context:Work)` shows only `a`, and `is:(context:Work OR context:Home -context:Car)` shows `a` and `e`

#### Scenario: Task or a task below it
- **GIVEN** the same contexts and tasks
- **THEN** `has:(context:Work)` shows `a` and `b`, and `has:(title:b context:Work)` shows no task

#### Scenario: Subtasks in a context
- **GIVEN** the same contexts and tasks
- **WHEN** the query is `has:(is:subtask context:Work)`
- **THEN** only `b` is shown, and `a` is not

#### Scenario: In Waiting for
- **GIVEN** the task `a` with the subtask `b #x [waiting::Bob]`
- **WHEN** "Waiting for" is searched for `is:(tag:#x)`
- **THEN** `b` is not shown, and with `is:(title:a)` it is

### Requirement: Subtasks in queries

A query SHALL be tested against a task or subtask on its own, with its own title, note, tags, flags
and dates and the list it is in; only the tag and context operators and `has:(…)` also look at the
tasks below it, and `is:(…)` at its top-level task (see "Reach of tag and context operators" and
"Top-level and whole-tree groups"). The view and the query function SHALL show a top-level task when it
or any task below it matches the whole query.

#### Scenario: Subtask matches
- **GIVEN** the task `Taxes` with the subtask `Send invoice #x`
- **THEN** `invoice` and `tag:#x` show `Taxes`

#### Scenario: Terms on the same task
- **GIVEN** the completed task `Call bank` with the open subtask `Write letter`
- **WHEN** the query is `call status:open`
- **THEN** `Call bank` is not shown

#### Scenario: Exclusion looks at one task
- **GIVEN** the task `a #x` and the task `b` with the subtask `c #x`
- **WHEN** the query is `-tag:#x`
- **THEN** `b` is shown and `a` is not

#### Scenario: Top-level tasks only
- **GIVEN** the task `Release` with the subtask `Release notes`, and the task `Plan` with the subtask `Release date`
- **WHEN** the query is `release -is:subtask`
- **THEN** only `Release` is shown

### Requirement: Punctuation variants

The plugin SHALL read the curly quotes `“`, `”` and `„` like `"`, and the full-width colon `：` like
`:` after an operator name and inside square brackets.

#### Scenario: Curly quotes
- **GIVEN** the task `Pay invoice today`
- **WHEN** the query is `“pay invoice”`
- **THEN** the task matches

#### Scenario: Full-width colon
- **WHEN** the query is `status：open`
- **THEN** it means the same as `status:open`

### Requirement: Query problems

A term that cannot be read SHALL be a problem with one of these codes, and SHALL NOT keep the rest
of the query from being read:

| Code | Term |
| --- | --- |
| `missing-value` | An operator followed by whitespace, `)` or the end (`tag:`) |
| `bad-value` | An operator with a value it does not take (`status:maybe`, `date:tomorow`, `postponed:many`, `estimate:long`, `tag:#12`, `goal:(a b)`, `list:(is:open)`, `[postponed:many]`) |
| `unsupported` | Obsidian's `section:` and `block:`, with their value |
| `unknown-field` | Square brackets with a name that is no field (`[colour:red]`) |
| `bad-regex` | A regular expression that does not compile |
| `empty-group` | `()`, `""`, `//` or `[]` |

An operator that takes a query SHALL be read even when its value has a problem; the problem is then
the term inside the value. The plugin SHALL be able to give, for a text, the start and end of every
problem in it.

#### Scenario: Bad value among good terms
- **WHEN** the text `invoice date:tomorow status:open` is read
- **THEN** it has one problem, `bad-value` for `date:tomorow`, at the characters 8 to 20, and the terms `invoice` and `status:open` are read as usual

#### Scenario: Several problems
- **WHEN** the text `block:(dog cat) x /(/ tag:` is read
- **THEN** it has the problems `unsupported` for `block:(dog cat)`, `bad-regex` for `/(/` and `missing-value` for `tag:`, in this order

#### Scenario: Problem inside a value
- **WHEN** the text `title:(bank date:tomorow)` is read
- **THEN** the problem is `bad-value` for `date:tomorow`, inside the value of `title:`

#### Scenario: Whole operator as problem
- **WHEN** the text `goal:(a b)` is read
- **THEN** the problem is `bad-value` for `goal:(a b)`

#### Scenario: Open quote is no problem
- **WHEN** the text `"pay inv` is read
- **THEN** it has no problem

### Requirement: Matching a query with problems

To match a query that has problems, the plugin SHALL leave out every term with a problem, then
every `-`, operator or group left without a term, and match what remains; if nothing remains, every
task matches. The view SHALL match this way. `queryTasks` SHALL instead return no task for a query
with a problem.

#### Scenario: Rest of the query
- **GIVEN** the tasks `Send invoice` and `Call bank`
- **THEN** `invoice date:tomorow`, `invoice OR date:tomorow`, `invoice -block:x` and `title:(invoice date:tomorow)` match only `Send invoice` in the view

#### Scenario: Nothing remains
- **GIVEN** the tasks `Send invoice` and `Call bank`
- **WHEN** the query in the view is `date:tomorow`
- **THEN** both match

### Requirement: Query tree

The plugin SHALL read every text into a tree of these nodes:

| Node | Holds |
| --- | --- |
| `all` | Nothing: the empty query |
| `error` | The text of a term with a problem, as typed, and the problem's code; wherever a term can stand |
| `and`, `or` | Two or more terms |
| `not` | One term |
| `word`, `phrase` | The text |
| `regex` | The source |
| `in` | `title`, `note`, `content` or `line`, and a term |
| `case` | Whether case matters, and a term |
| `list` | `name`, `file` or `path`, and a word, phrase or regex |
| `list-task` | A term: `list:(task:…)` |
| `list-tag` | The tag and whether nested tags are meant: `list:(tag:…)` |
| `context` | A word or phrase: the context's name; the reach (`auto`, `any`, `self`) |
| `scope` | `top` (`is:(…)`) or `tree` (`has:(…)`), and a term |
| `tag` | The tag, whether nested tags are meant, and the reach (`auto`, `any`, `self`) |
| `status`, `is`, `has` | The value |
| `number` | `postponed`, `subtasks` or `estimate` (in minutes), and a number value |
| `repeat` | A word, phrase or regex |
| `goal` | A word or phrase: the goal's name |
| `waiting`, `link` | A word, phrase or regex |
| `date` | `date`, `start`, `deadline`, `completed` or `created`, and a date value |

The tree SHALL keep the difference between a word and a phrase, the nesting that parentheses give to
terms of the same kind, the order of terms, and relative date values as relative. Parentheses around
a single term SHALL leave no node. Spellings with the same meaning SHALL give the same tree: `is:`
with a status value as `status`, `has:subtask`, `has:tags`, `has:goals` and `has:links` as `has:subtasks`, `has:tag`, `has:goal` and
`has:link`, `scheduled:` as `date:`, `due:` as `deadline:`,
`task:` as its value, `task-todo:` and `task-done:` as an `and` of the value and a `status`, square
brackets as their operator, a date value with spaces or in Chinese as its hyphenated English form,
and names in any case or with punctuation variants as their plain lowercase form.

#### Scenario: Word and phrase
- **WHEN** the texts `invoice` and `"invoice"` are read
- **THEN** `invoice` is read as a `word` and `"invoice"` as a `phrase`, both with the text `invoice`

#### Scenario: Nesting is kept
- **WHEN** the texts `(a b) c`, `a b c` and `(a)` are read
- **THEN** `(a b) c` is read as an `and` of an `and` (of `a` and `b`) and `c`, `a b c` as one `and` of three words, and `(a)` as the word `a`

#### Scenario: Same meaning, same tree
- **WHEN** texts with the same meaning are read
- **THEN** `is:done` and `status:done` are read as the same tree, as are `[postponed::>2]` and `postponed:>2`, `date:"next friday"`, `date:下周五` and `date:next-friday`, and `task-todo:call` and `(call status:open)`

#### Scenario: Relative date stays relative
- **GIVEN** the text `date:this-week` is read on 2026-12-19
- **THEN** the tree holds "this week", and matches a task dated 2026-12-30 when evaluated on 2026-12-28

#### Scenario: Term with a problem
- **WHEN** the text `invoice -Date:tomorow` is read
- **THEN** the tree is an `and` of the word `invoice` and a `not` of an `error` with the text `Date:tomorow` and the code `bad-value`

#### Scenario: Error text is a complete term
- **WHEN** the text `x block:"dog c` is read
- **THEN** the `error` holds the text `block:"dog c"`, with the quote that the end of the text closed

#### Scenario: Repairs leave no node
- **WHEN** the texts `a OR`, `a) b` and `OR` are read
- **THEN** the trees are the word `a`, an `and` of `a` and `b`, and `all`

### Requirement: Canonical query text

The plugin SHALL write every tree as one text, its canonical text, by these rules:

| Part | Written as |
| --- | --- |
| Operator names and fixed values | Lower case English |
| Terms | Separated by one space, none at the ends |
| `word` | Bare, with a backslash before whitespace, `(`, `)`, `"`, `“`, `”`, `„`, `\`, every `:` and `：`, a leading `-`, `/` or `[`, and the first letter of the word `OR` |
| `phrase` | In straight double quotes, with `\"`, `\\` and a backslash before `“`, `”` and `„` |
| `regex` | Between slashes, with `\/` for a slash |
| `tag` | With `#`, and a `/` at the end when nested tags are meant |
| The reach of `tag` and `context` | In the name: `tag:`, `tag-any:`, `tag-self:` |
| `list-task`, `list-tag` | In parentheses of their own: `list:(task:call)`, `list:(tag:#work)`. Terms combined inside `list:(…)` are combined `list:` terms |
| `scope` | `is:` or `has:`, always followed by its term in parentheses |
| `and`, `or` inside another node | In parentheses, except an `and` directly inside an `or` |
| `error` | Its text, unchanged, in its place among the other terms |
| The value of an operator that takes a query | Directly after the colon for a `word`, `phrase` or `regex`, otherwise in parentheses |

#### Scenario: Normalized spelling
- **WHEN** the text `[postponed::>2]  IS:Done “pay invoice” tag:work` is read and written
- **THEN** the result is `postponed:>2 status:done "pay invoice" tag:#work`

#### Scenario: Escaped words
- **WHEN** the texts `10:30`, `"10:30"` and `\OR` are read and written
- **THEN** the results are `10\:30`, `"10:30"` and `\OR`

#### Scenario: Parentheses
- **WHEN** the texts `a b OR c`, `a (b OR c)`, `(a b) c` and `task-todo:call x` are read and written
- **THEN** the results are `a b OR c`, `a (b OR c)`, `(a b) c` and `(call status:open) x`

#### Scenario: Error text unchanged
- **WHEN** the text `IS:Done   Status:maybe  “x y”` is read and written
- **THEN** the result is `status:done Status:maybe "x y"`

#### Scenario: Operator values
- **WHEN** the texts `title:(bank)`, `title:(-bank)`, `title:(tag:x)` and `title:/(/` are read and written
- **THEN** the results are `title:bank`, `title:(-bank)`, `title:(tag:#x)` and `title:(/(/)`

### Requirement: Query round trip

Reading the canonical text of a tree SHALL give that same tree, for every tree whose nodes hold what
"Query tree" allows (text not empty and on one line, a regular expression that compiles, a valid
tag, an `error` whose text, read alone, gives exactly that node). Writing the tree of a canonical text SHALL give
that text again.

#### Scenario: Tree to text to tree
- **GIVEN** an `and` of the word `OR`, the phrase `a "b"`, a `not` of an `or` of `status` `done` and a `date` on `completed` with "last 30 days", and an `and` of the words `x` and `y:z`
- **WHEN** the tree is written and the text read again
- **THEN** the text is `\OR "a \"b\"" -(status:done OR completed:last-30d) (x y\:z)` and the tree is the same

#### Scenario: Tree with errors
- **GIVEN** an `or` of an `and` of the `error` `tag:` (`missing-value`) and the word `x`, and a `not` of the `error` `block:(a b)` (`unsupported`)
- **WHEN** it is written and read again
- **THEN** the text is `tag: x OR -block:(a b)` and the tree is the same

#### Scenario: Errors in a group
- **GIVEN** an `and` of the word `x` and an `and` of the word `y` and the `error` `tag:`
- **WHEN** it is written and read again
- **THEN** the text is `x (y tag:)` and the tree is the same

#### Scenario: Canonical text is stable
- **WHEN** the text `status:done "pay invoice" tag:#work` is read and written
- **THEN** the result is the same text

### Requirement: Query functions for other plugins

The plugin SHALL offer these functions to other plugins as `app.plugins.plugins["quiet-tasks"].queries`. Trees
SHALL be plain data that can be stored as JSON.

| Function | Result |
| --- | --- |
| `parseQuery(text)` | The tree of the text |
| `serializeQuery(tree)` | The canonical text of the tree |
| `problemsOf(tree)` | The `error` nodes of the tree, in their order |
| `queryTasks(query)` | For a text or a tree: the top-level tasks of all lists that match it or have a subtask matching it, each with its list's name, in the order of the lists and of the tasks in their files. The view's filters, its search box and "Hide completed" are ignored. No task for a query with a problem |

#### Scenario: Query from another plugin
- **GIVEN** today is 2026-12-19, and the list `Work` holds `- [ ] Plan [important::yes] 📅 2026-12-21` and `- [x] Old [important::yes] ✅ 2026-12-01`
- **WHEN** another plugin calls `queryTasks("is:important status:open")`
- **THEN** it gets one task, `Plan`, with the list name `Work`

#### Scenario: Tree as JSON
- **WHEN** another plugin stores `JSON.stringify(parseQuery("tag:#x date:this-week"))` and later calls `queryTasks` with the parsed JSON
- **THEN** the result is the same as for the text

#### Scenario: Query with a problem
- **WHEN** another plugin calls `queryTasks("date:tomorow")`
- **THEN** it gets no task, and `problemsOf(parseQuery("date:tomorow"))` holds one `error` with the code `bad-value`

#### Scenario: Problem next to good terms
- **GIVEN** the list `Work` holds `- [ ] Send invoice`
- **WHEN** another plugin calls `queryTasks("invoice date:tomorow")`
- **THEN** it gets no task
