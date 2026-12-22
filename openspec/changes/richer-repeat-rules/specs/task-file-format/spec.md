## MODIFIED Requirements

### Requirement: Repeat rule syntax

A repeat rule the plugin understands (see recurrence "Standard repeat rules") SHALL be read
case-insensitively and written the way the Tasks plugin writes it: the normalized text of the `rrule`
library (lower-case keywords, capitalized weekday and month names, ordinals such as `1st` and `2nd`,
`every week on …` for weekday lists, `until` with a date such as `June 30, 2027`), followed by
`when done` if the rule has it. `every N weekdays` with N above 1 SHALL be written as
`every N weekdays`, which keeps its meaning in Shixu. Any other text after `🔁` SHALL be kept verbatim as a custom rule, up to
the next attribute marker (`➕`, `🛫`, `📅`, `⏳`, `⏰`, `✅`, `❌`, `⏫`, `🔺`, `[`) or tag (a `#` that
starts a tag, see "Tag recognition").

#### Scenario: Standard rule
- **WHEN** the plugin reads `- [ ] a 🔁 Every 2 Weeks`
- **THEN** the repeat rule is `every 2 weeks`

#### Scenario: Custom rule ends at the next marker
- **WHEN** the plugin reads `- [ ] a 🔁 每天 ⏳ 2026-12-05`
- **THEN** the repeat rule is `每天` and the date is 2026-12-05

#### Scenario: Custom rule ends at a tag or priority
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work ⏫`
- **THEN** the repeat rule is `每天`, the task has the tag `work` and is important

#### Scenario: Upper-case single-period rule
- **WHEN** the plugin reads `- [ ] a 🔁 EVERY WEEKDAY`
- **THEN** the repeat rule is `every weekday`

#### Scenario: Interval in days
- **WHEN** the plugin reads `- [ ] a 🔁 every 3 days`
- **THEN** the repeat rule is `every 3 days`

#### Scenario: Tag at the end of the line
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work`
- **THEN** the repeat rule is `每天` and the task has the tag `work`
- **AND** the next save writes `- [ ] a #work 🔁 每天`

#### Scenario: Text after a tag that ends a custom rule
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work 晚上`
- **THEN** the repeat rule is `每天`, the task has the tag `work` and its title is `a 晚上`

#### Scenario: `#` that does not start a tag
- **WHEN** the plugin reads `- [ ] a 🔁 每周 C# 课 #3`
- **THEN** the repeat rule is `每周 C# 课 #3` and the task has no tags

#### Scenario: Weekdays in any case
- **WHEN** the plugin reads `- [ ] a 🔁 Every Week On monday and THURSDAY`
- **THEN** the repeat rule is `every week on Monday, Thursday`

#### Scenario: Short forms written out
- **WHEN** the plugin reads and writes `- [ ] a 🔁 every tue, fri`, `- [ ] b 🔁 every 1 week` and `- [ ] c 🔁 every year in january`
- **THEN** the written lines are `- [ ] a 🔁 every week on Tuesday, Friday`, `- [ ] b 🔁 every week` and `- [ ] c 🔁 every January`

#### Scenario: Weekday interval kept
- **WHEN** the plugin reads and writes `- [ ] a 🔁 every 3 weekdays`
- **THEN** the written line is `- [ ] a 🔁 every 3 weekdays`

#### Scenario: Day of the month and when done
- **WHEN** the plugin reads `- [ ] a 🔁 Every Month On The LAST Friday When Done`
- **THEN** the repeat rule is `every month on the last Friday when done`

#### Scenario: Rule before a field
- **WHEN** the plugin reads `- [ ] a 🔁 every 10 days for 5 times when done [repeatLeft::3]`
- **THEN** the repeat rule is `every 10 days for 5 times when done` and 3 occurrences are left

#### Scenario: Until with a date
- **WHEN** the plugin reads `- [ ] a 🔁 every week until June 30, 2027 ⏰ 09:00`
- **THEN** the repeat rule is `every week until June 30, 2027` and the time is 09:00

#### Scenario: Rule the plugin does not understand
- **WHEN** the plugin reads `- [ ] a 🔁 every other week-ish`
- **THEN** the repeat rule is the custom rule `every other week-ish`, kept verbatim

### Requirement: Status and field attributes

The plugin SHALL also read and remove these attributes:

| Syntax | Attribute |
| --- | --- |
| `✅ YYYY-MM-DD` | completion date |
| `❌ YYYY-MM-DD` | failure date (stored as the completion date) |
| `[important::yes]` or `⏫` | important |
| `[urgent::yes]` or `🔺` | urgent |
| `[shelved::yes]` or `📑` | shelved (see "Shelved marker") |
| `[postponed::N]` | number of days the task was postponed |
| `[order::N]` | manual position within a day (may be negative or fractional) |
| `[repeatLeft::N]` | occurrences left in a repeating series, this one included (see recurrence "End of a series") |
| `[skipped::yes]` | a closed (`[-]`) task is a skipped occurrence, not a failed task |
| `#tag` | tag |

#### Scenario: Failed task date
- **WHEN** the plugin reads `- [-] a ❌ 2026-12-05`
- **THEN** the task is failed and its completion date is 2026-12-05

#### Scenario: Links stay in the title
- **WHEN** the plugin reads `- [ ] Read [[Note#Section]] #123`
- **THEN** the title is `Read [[Note#Section]] #123` and the task has no tags

#### Scenario: Priority emojis
- **WHEN** the plugin reads `- [ ] a ⏫ 🔺`
- **THEN** the task is important and urgent and titled `a`

#### Scenario: Order field
- **WHEN** the plugin reads `- [ ] a [order::-1.5]`
- **THEN** the task's manual position within its day is -1.5

#### Scenario: Completion date
- **WHEN** the plugin reads `- [x] a ✅ 2026-12-05`
- **THEN** the task is completed with the completion date 2026-12-05

#### Scenario: Postponed field
- **WHEN** the plugin reads `- [ ] a [postponed::3]`
- **THEN** the task was postponed 3 days and the title is `a`

#### Scenario: Occurrences left field
- **WHEN** the plugin reads `- [ ] a 🔁 every week for 10 times [repeatLeft::5]`
- **THEN** 5 occurrences are left and the title is `a`

#### Scenario: Skipped occurrence
- **WHEN** the plugin reads `- [-] a 📅 2026-12-05 🔁 every week [skipped::yes] ❌ 2026-12-05`
- **THEN** the task is a skipped occurrence, closed on 2026-12-05, and not a failed task

#### Scenario: Skipped mark on an open task
- **WHEN** the plugin reads `- [ ] a [skipped::yes]`
- **THEN** the task is open, the mark is ignored and the next save writes `- [ ] a`

### Requirement: Writing task lines

When saving a list the plugin SHALL write each task as
`- [<status>] <title>` followed, in this order, by: its tags (`#tag`), `➕` created date, `🛫` start
date, the date with the selected date emoji, `⏰` time, `🔁` repeat rule, `[repeatLeft::N]` (only with a repeat
rule), important, urgent, shelved, `[postponed::N]` (only when
N > 0), `[order::N]` (only when set), `[skipped::yes]` (only for a skipped occurrence), and `✅`
completion date (`❌` for failed and skipped tasks). Note lines SHALL be written as `  > text` and
subtasks SHALL be indented by two spaces per level, notes before subtasks.

#### Scenario: Round trip
- **WHEN** the plugin reads and writes `- [ ] a #t ➕ 2026-12-01 📅 2026-12-03 ⏰ 09:30 🔁 every month [important::yes]`
- **THEN** the written line is identical

#### Scenario: Completed task
- **WHEN** a completed task with completion date 2026-12-05 is written
- **THEN** the line ends with `✅ 2026-12-05`

#### Scenario: Attribute order
- **GIVEN** the default English field names
- **WHEN** the plugin reads and writes `- [ ] t #a 🔺 ⏫ [postponed::2] [order::3] 🔁 every day ⏰ 10:00 📅 2026-12-03 🛫 2026-12-02 ➕ 2026-12-01`
- **THEN** the written line is `- [ ] t #a ➕ 2026-12-01 🛫 2026-12-02 📅 2026-12-03 ⏰ 10:00 🔁 every day [important::yes] [urgent::yes] [postponed::2] [order::3]`

#### Scenario: Zero postponed days not written
- **WHEN** the plugin reads and writes `- [-] f ❌ 2026-12-05 [postponed::0]`
- **THEN** the written line is `- [-] f ❌ 2026-12-05`

#### Scenario: Notes before subtasks
- **GIVEN** a task `p` with the note line `n` and the subtask `c`, which has the subtask `d`
- **WHEN** the list is written
- **THEN** the lines are `- [ ] p`, `  > n`, `  - [ ] c` and `    - [ ] d`

#### Scenario: Tab indentation is normalized
- **WHEN** the plugin reads and writes `- [ ] p` with the tab-indented subtask `- [ ] c`
- **THEN** the subtask is written as `  - [ ] c`

#### Scenario: Order of the new fields
- **GIVEN** the default English field names
- **WHEN** the plugin reads and writes `- [-] s ❌ 2026-12-05 [skipped::yes] [important::yes] [repeatLeft::2] 🔁 every week for 4 times 📅 2026-12-05`
- **THEN** the written line is `- [-] s 📅 2026-12-05 🔁 every week for 4 times [repeatLeft::2] [important::yes] [skipped::yes] ❌ 2026-12-05`

#### Scenario: Occurrences left without a rule are dropped
- **WHEN** the plugin reads and writes `- [ ] a [repeatLeft::2]`
- **THEN** the written line is `- [ ] a`

### Requirement: Configurable field names

The names used for the important, urgent, shelved, postponed, order, repeat-left and skipped fields and the word for "yes" SHALL be configurable. When reading, the plugin SHALL recognize
for each field its configured name and its built-in English name (`important`, `urgent`, `shelved`,
`postponed`, `order`, `repeatLeft`, `skipped`) and Chinese name (`重要`, `紧急`, `搁置`, `顺延`,
`排序`, `剩余次数`, `跳过`), case-insensitively, except built-in names that are
configured for another field: a configured name SHALL only be recognized for the field it is
configured for.

#### Scenario: Built-in names are always read
- **GIVEN** the field names are set to `prio-a`, `prio-b`, `delayed`, `pos`, `y`
- **WHEN** the plugin reads `- [ ] a [重要::是] [urgent::true]`
- **THEN** the task is important and urgent

#### Scenario: Configured names are read and written
- **GIVEN** the field names are set to `prio`, `rush`, `delay`, `pos` and `y`
- **WHEN** the plugin reads and writes `- [ ] a [prio::y] [rush::yes] [delay::2] [pos::1]`
- **THEN** the task is important and urgent, was postponed 2 days, has the position 1 and is written as `- [ ] a [prio::y] [rush::y] [delay::2] [pos::1]`

#### Scenario: Case-insensitive names
- **WHEN** the plugin reads `- [ ] a [Important::YES]`
- **THEN** the task is important

#### Scenario: A configured name shadows another field's built-in name
- **GIVEN** the important field is named `urgent` and the urgent field is named `other`
- **WHEN** the plugin reads `- [ ] a [urgent::yes]`, `- [ ] b [important::yes]`, `- [ ] c [紧急::yes]` and `- [ ] d [other::yes]`
- **THEN** `a` and `b` are important and not urgent, and `c` and `d` are urgent and not important

#### Scenario: Written lines read back the same
- **GIVEN** the important field is named `important`, the urgent field is named `重要` and the word
  for "yes" is `是`
- **WHEN** an urgent task that is not important is saved and the list is read again
- **THEN** the line contains `[重要::是]` and the task is urgent and not important

#### Scenario: Chinese names of the repeat fields
- **GIVEN** the English field names are configured
- **WHEN** the plugin reads `- [-] a 🔁 every week for 3 times [剩余次数::2] [跳过::是] ❌ 2026-12-05`
- **THEN** 2 occurrences are left, the task is a skipped occurrence, and the next save writes `[repeatLeft::2]` and `[skipped::yes]`
