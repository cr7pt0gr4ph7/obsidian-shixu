## MODIFIED Requirements

### Requirement: Standard repeat rules

The plugin SHALL understand these repeat rules, each optionally with an interval N:

| Rule | Example |
| --- | --- |
| `every [N] day(s)` | `every day`, `every 3 days` |
| `every [N] weekday(s)` (Monday to Friday) | `every weekday`, `every 3 weekdays` |
| `every [N] week(s)`, optionally `on` one or more weekdays | `every week`, `every 2 weeks on Friday`, `every week on Monday, Thursday` |
| `every [N] month(s)`, optionally `on the` a day of the month, `last`, an ordinal weekday or `last` and a weekday | `every month`, `every month on the 15th`, `every month on the last`, `every month on the 2nd Tuesday`, `every 3 months on the last Friday` |
| `every [N] year(s)` | `every year`, `every 2 years` |

Any understood rule MAY end in `when done` (see "Repeat from completion"). Every other rule is a
custom rule. The detail drawer and the "New task" dialog SHALL offer rules in a repeat selector (see
"Repeat selector"); a task with any other rule SHALL show that rule as an extra option in the detail
drawer.

#### Scenario: Custom rule in the drawer
- **GIVEN** a task with `🔁 every 2 weeks`
- **WHEN** the user opens it in the detail drawer
- **THEN** the repeat selector shows "Every 2 weeks" as the selected option

#### Scenario: Options in the dialog
- **WHEN** the user opens the repeat selector in "New task" with "No date", or in the detail drawer of a task without a date and without a repeat rule
- **THEN** it offers "No repeat", "Daily", "Every weekday", "Weekly", "Monthly", "Yearly" and "Custom…"

#### Scenario: Interval rules
- **GIVEN** the interface is English
- **WHEN** tasks repeat `every 3 weekdays` and `every 2 months`
- **THEN** the rules are shown as "Every 3 weekdays" and "Every 2 months" and their next dates advance by 3 weekdays and 2 months

#### Scenario: Weekday and day-of-month rules are understood
- **WHEN** tasks repeat `every week on Monday, Thursday`, `every month on the last` and `every month on the 2nd Tuesday when done`
- **THEN** none of them is a custom rule

#### Scenario: Non-standard rule in the drawer
- **GIVEN** a task with `🔁 每天`
- **WHEN** the user opens it in the detail drawer
- **THEN** the repeat selector shows `每天` as the selected extra option

#### Scenario: Unknown rule is custom
- **WHEN** a task repeats `every month on the 2nd last Friday` or `每天`
- **THEN** the rule is a custom rule

### Requirement: Next occurrence date

The next date SHALL be computed from a reference date: the task's date (or today if it has none), or
for a rule ending in `when done` its completion date. For an understood rule it SHALL be the first
date after the reference date that matches the rule, counting periods in steps of the interval from
the reference date's own day, week (weeks start on Monday), month or year; it SHALL then be advanced
by whole periods until it is after today. Plain months and years (`every month`, `every year`) SHALL
be added with end-of-month clamping (January 31 + 1 month = February 28 or 29). A monthly rule on a
day of the month or an ordinal weekday SHALL skip months that lack that day. `every weekday` SHALL
skip Saturdays and Sundays. A custom rule SHALL give the day after the task's date, advanced by days
until it is after today.

#### Scenario: Overdue monthly task rolls into the future
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-11-01 🔁 every month` is completed
- **THEN** the next occurrence is dated 2027-01-01

#### Scenario: Month end
- **GIVEN** today is 2026-01-01
- **WHEN** the task `📅 2026-01-31 🔁 every month` is completed
- **THEN** the next occurrence is dated 2026-02-28

#### Scenario: Weekday after Friday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-04 🔁 every weekday` is completed
- **THEN** the next occurrence is dated Monday 2026-12-07

#### Scenario: Task without a date
- **GIVEN** today is 2026-12-05
- **WHEN** the task `🔁 every day` without a date is completed
- **THEN** the next occurrence is dated 2026-12-06

#### Scenario: Future task
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-10 🔁 every day` is completed
- **THEN** the next occurrence is dated 2026-12-11

#### Scenario: Interval
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-03 🔁 every 2 weeks` is completed
- **THEN** the next occurrence is dated 2026-12-17

#### Scenario: Leap day
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2024-02-29 🔁 every year` is completed
- **THEN** the next occurrence is dated 2027-02-28

#### Scenario: Weekday interval
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-04 🔁 every 3 weekdays` is completed
- **THEN** the next occurrence is dated Wednesday 2026-12-09

#### Scenario: Custom rule
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-01 🔁 每天` is completed
- **THEN** the next occurrence is dated 2026-12-06

#### Scenario: Custom rule on a future task
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-10 🔁 每天` is completed
- **THEN** the next occurrence is dated 2026-12-11

#### Scenario: Next weekday in the same week
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-07 🔁 every week on Monday, Thursday` is completed
- **THEN** the next occurrence is dated Thursday 2026-12-10

#### Scenario: First weekday of the next week
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-10 🔁 every week on Monday, Thursday` is completed
- **THEN** the next occurrence is dated Monday 2026-12-14

#### Scenario: Weekdays every two weeks
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-04 🔁 every 2 weeks on Monday, Friday` is completed
- **THEN** the next occurrence is dated Monday 2026-12-14

#### Scenario: Overdue weekday rule rolls into the future
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-11-23 🔁 every week on Monday` is completed
- **THEN** the next occurrence is dated Monday 2026-12-07

#### Scenario: Day of the month later in the same month
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-03 🔁 every month on the 15th` is completed
- **THEN** the next occurrence is dated 2026-12-15

#### Scenario: Day of the month in the next month
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-15 🔁 every month on the 15th` is completed
- **THEN** the next occurrence is dated 2027-01-15

#### Scenario: Months without the day are skipped
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2027-01-31 🔁 every month on the 31st` is completed
- **THEN** the next occurrence is dated 2027-03-31

#### Scenario: Last day of the month
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2027-01-31 🔁 every month on the last` is completed
- **THEN** the next occurrence is dated 2027-02-28

#### Scenario: Ordinal weekday
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-08 🔁 every month on the 2nd Tuesday` is completed
- **THEN** the next occurrence is dated 2027-01-12

#### Scenario: Last weekday of the month
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-25 🔁 every month on the last Friday` is completed
- **THEN** the next occurrence is dated 2027-01-29

#### Scenario: Day of the month with an interval
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-01 🔁 every 3 months on the 1st` is completed
- **THEN** the next occurrence is dated 2027-03-01

### Requirement: Human-readable rule names

Understood rules SHALL be shown localized; custom rules SHALL be shown verbatim. An interval of 1
SHALL be shown like the single-period rule. Weekday names SHALL be abbreviated. A rule ending in
`when done` SHALL be named as the rule without it, followed by "when done" (Chinese: preceded by
`完成后`).

#### Scenario: Interval of one
- **WHEN** a task repeats `every 1 week`
- **THEN** `every 1 week` is shown as "Weekly"

#### Scenario: English names
- **GIVEN** the interface is English
- **THEN** `every day`, `every weekday`, `every 2 weeks` and `every 3 months` are shown as "Daily", "Every weekday", "Every 2 weeks" and "Every 3 months"

#### Scenario: Chinese names
- **GIVEN** the interface is Chinese
- **THEN** `every day`, `every weekday` and `every 2 weeks` are shown as "每天", "每个工作日" and "每2周"

#### Scenario: Custom rule verbatim
- **WHEN** a task repeats `每月15号`
- **THEN** the rule is shown as `每月15号`

#### Scenario: English names of the new rules
- **GIVEN** the interface is English
- **THEN** `every week on Monday`, `every week on Monday, Thursday`, `every 2 weeks on Friday`,
  `every month on the 15th`, `every month on the 2nd Tuesday`, `every month on the last`,
  `every month on the last Friday`, `every 3 months on the 1st` and `every 10 days when done` are
  shown as "Weekly on Mon", "Weekly on Mon, Thu", "Every 2 weeks on Fri", "Monthly on the 15th",
  "Monthly on the 2nd Tue", "Monthly on the last day", "Monthly on the last Fri", "Every 3 months on
  the 1st" and "Every 10 days when done"

#### Scenario: Chinese names of the new rules
- **GIVEN** the interface is Chinese
- **THEN** `every week on Monday`, `every week on Monday, Thursday`, `every 2 weeks on Friday`,
  `every month on the 15th`, `every month on the 2nd Tuesday`, `every month on the last`,
  `every month on the last Friday` and `every 10 days when done` are shown as "每周一", "每周一、四",
  "每2周的周五", "每月15日", "每月第2个周二", "每月最后一天", "每月最后一个周五" and "完成后每10天"

## ADDED Requirements

### Requirement: Weekly repeat on several weekdays

A weekly rule with `on` and a list of weekdays SHALL repeat on each listed weekday of every N-th
week, counted from the week of the reference date. The plugin SHALL write the weekdays in the order
Monday to Sunday, separated by `, `.

#### Scenario: Three weekdays
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-09 🔁 every week on Monday, Wednesday, Friday` is completed
- **THEN** the next occurrence is dated Friday 2026-12-11

#### Scenario: Weekdays written in order
- **WHEN** the plugin reads and writes `- [ ] a 🔁 every week on thursday and monday`
- **THEN** the written line is `- [ ] a 🔁 every week on Monday, Thursday`

### Requirement: Monthly repeat on a day

A monthly rule with `on the` SHALL repeat on the given day of the month (`1st` … `31st`), on the last
day (`last`), on the given occurrence of a weekday (`1st` … `4th` and a weekday) or on the last such
weekday (`last` and a weekday), in every N-th month counted from the month of the reference date.

#### Scenario: Last Friday every three months
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-25 🔁 every 3 months on the last Friday` is completed
- **THEN** the next occurrence is dated 2027-03-26

#### Scenario: First Monday
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-07 🔁 every month on the 1st Monday` is completed
- **THEN** the next occurrence is dated 2027-01-04

### Requirement: Repeat from completion

A rule ending in `when done` SHALL count the next occurrence from the task's completion date (the date
after `✅`, which may be an earlier day chosen with "Completed on…") instead of the task's date, and
then advance it by whole periods until it is after today. When a task has both a do-date (`⏳`) and a
deadline (`📅`), the do-date SHALL be counted from the completion date and the deadline SHALL keep its
distance to the do-date; with any other rule both dates SHALL move by the same number of days, counted
from the deadline.

#### Scenario: Ten days after completion
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-01 🔁 every 10 days when done` is completed
- **THEN** the next occurrence is dated 2026-12-15

#### Scenario: Completed on an earlier day
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-01 🔁 every 10 days when done` is completed with "Completed on…" and the date 2026-12-02
- **THEN** the next occurrence is dated 2026-12-12

#### Scenario: Completion long ago rolls into the future
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-11-15 🔁 every 3 days when done` is completed with "Completed on…" and the date 2026-11-20
- **THEN** the next occurrence is dated 2026-12-08

#### Scenario: Weekday after completion
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-01 🔁 every week on Monday when done` is completed
- **THEN** the next occurrence is dated Monday 2026-12-07

#### Scenario: Task without a date
- **GIVEN** today is 2026-12-05
- **WHEN** the task `🔁 every 10 days when done` without a date is completed
- **THEN** the next occurrence is dated 2026-12-15

### Requirement: End of a series

A repeating task SHALL end its series when it carries `[repeatUntil::YYYY-MM-DD]` and its next date
would be after that date, or when it carries `[repeatLeft::N]` with N of 1 or less. The next occurrence
of a series that has not ended SHALL keep `[repeatUntil::…]` and SHALL get `[repeatLeft::N-1]`. These
fields SHALL be ignored on a task without a repeat rule.

#### Scenario: Until a date
- **GIVEN** today is 2026-12-05
- **WHEN** the task `- [ ] Swim 📅 2026-12-05 🔁 every week [repeatUntil::2026-12-15]` is completed
- **THEN** the next occurrence is `- [ ] Swim 📅 2026-12-12 🔁 every week [repeatUntil::2026-12-15]`

#### Scenario: Past the end date
- **GIVEN** today is 2026-12-12
- **WHEN** the task `- [ ] Swim 📅 2026-12-12 🔁 every week [repeatUntil::2026-12-15]` is completed
- **THEN** no next occurrence is created

#### Scenario: Occurrences left
- **GIVEN** today is 2026-12-05
- **WHEN** the task `- [ ] Physio 📅 2026-12-05 🔁 every week [repeatLeft::3]` is completed
- **THEN** the next occurrence is `- [ ] Physio 📅 2026-12-12 🔁 every week [repeatLeft::2]`

#### Scenario: Last occurrence
- **WHEN** the task `- [ ] Physio 📅 2026-12-19 🔁 every week [repeatLeft::1]` is completed
- **THEN** no next occurrence is created

### Requirement: Repeat selector

The detail drawer and the "New task" dialog SHALL offer a repeat selector. For a task without a date
it SHALL offer "No repeat", "Daily", "Every weekday", "Weekly", "Monthly", "Yearly" and "Custom…".
For a task with a date (in the dialog: its due date input) it SHALL offer, in this order:

| Option | Rule |
| --- | --- |
| "No repeat" | none |
| "Daily" | `every day` |
| "Every weekday" | `every weekday` |
| "Weekly on <weekday>" | `every week on <weekday>` |
| "Monthly on the <day>" (days 1 to 28) or "Monthly" (days 29 to 31) | `every month on the <day>` or `every month` |
| "Monthly on the <n> <weekday>" (only when the date is the 1st to 4th such weekday) | `every month on the <n> <weekday>` |
| "Monthly on the last day" (only on the last day of a month) | `every month on the last` |
| "Yearly" | `every year` |
| "Custom…" | opens "Custom repeat" |

A task whose rule is not among the options SHALL show it as an extra option, selected. Below the
selector, while the rule is an understood rule, a checkbox "Count from completion" SHALL show whether
the rule ends in `when done`; checking it SHALL add `when done` to the rule and unchecking it SHALL
remove it.

#### Scenario: Options from the date
- **GIVEN** the interface is English
- **WHEN** the user opens the repeat selector of a task dated Tuesday 2026-12-15
- **THEN** it offers "No repeat", "Daily", "Every weekday", "Weekly on Tuesday", "Monthly on the 15th", "Monthly on the 3rd Tuesday", "Yearly" and "Custom…"

#### Scenario: Last day of a month
- **GIVEN** the interface is English
- **WHEN** the user opens the repeat selector of a task dated Thursday 2026-12-31
- **THEN** it offers "Weekly on Thursday", "Monthly" and "Monthly on the last day", and no "Monthly on the 5th Thursday"

#### Scenario: Pick a date-derived rule
- **GIVEN** a task dated Tuesday 2026-12-15
- **WHEN** the user picks "Monthly on the 3rd Tuesday"
- **THEN** the task is saved with `🔁 every month on the 3rd Tuesday`

#### Scenario: No checkbox for a custom rule
- **GIVEN** a task with `🔁 每天`
- **WHEN** the user opens it in the detail drawer
- **THEN** no "Count from completion" checkbox is shown

#### Scenario: Count from completion
- **GIVEN** a task with `🔁 every 10 days`
- **WHEN** the user checks "Count from completion" in the detail drawer
- **THEN** the task is saved with `🔁 every 10 days when done`
- **WHEN** the user unchecks it
- **THEN** the task is saved with `🔁 every 10 days`

#### Scenario: No checkbox without a rule
- **WHEN** the repeat selector shows "No repeat"
- **THEN** no "Count from completion" checkbox is shown

### Requirement: Custom repeat editor

"Custom…" SHALL open the editor "Custom repeat", filled in from the current rule when it is
understood, otherwise with "Every 1 week" on the weekday of the task's date (or today). It SHALL have:
"Every" with a number (1 to 99) and a unit (days, weeks, months, years); for weeks, a button for each
weekday from Monday to Sunday, at least one of them on; for months, a choice between "On day <D>",
"On the <n> <weekday>" (when the date is the 1st to 4th such weekday), "On the last <weekday>" (when it
is the last such weekday of its month) and "On the last day", derived from the task's date (or
today); "Count from completion"; "Ends" with "Never", "On" and a date, or "After" and a number of
times; a preview of the next three dates counted from the task's date (or today); "Done" and
"Cancel". "Done" SHALL save the rule (without an interval of 1, e.g. `every day` for "Every 1 day";
weekly rules always with their weekdays) with `[repeatUntil::…]` or `[repeatLeft::N]` as chosen, and close the editor; "Cancel"
or Escape SHALL close it without changes. In the "New task" dialog, the rule and fields SHALL be
written when the task is created.

#### Scenario: Monday and Thursday
- **GIVEN** a task dated Monday 2026-12-07
- **WHEN** the user opens "Custom…", keeps "Every 1 week", turns on Thursday besides Monday and clicks "Done"
- **THEN** the task is saved with `🔁 every week on Monday, Thursday`

#### Scenario: Preview
- **GIVEN** the interface is English and a task dated Monday 2026-12-07
- **WHEN** the user turns on Thursday in "Custom repeat"
- **THEN** the preview reads "Next: Thu 12/10, Mon 12/14, Thu 12/17"

#### Scenario: At least one weekday
- **WHEN** the user turns off every weekday button
- **THEN** "Done" is disabled

#### Scenario: Ordinal weekday from the date
- **GIVEN** a task dated Tuesday 2026-12-15
- **WHEN** the user picks "Every 1 month" and "On the 3rd Tuesday" and clicks "Done"
- **THEN** the task is saved with `🔁 every month on the 3rd Tuesday`

#### Scenario: After a number of times
- **GIVEN** a task dated 2026-12-07
- **WHEN** the user picks "Every 1 week", "Ends" "After" 10 times and clicks "Done"
- **THEN** the task is saved with `🔁 every week on Monday [repeatLeft::10]`

#### Scenario: Until a date
- **GIVEN** a task dated 2026-12-07
- **WHEN** the user picks "Every 2 days", "Ends" "On" 2027-01-31 and clicks "Done"
- **THEN** the task is saved with `🔁 every 2 days [repeatUntil::2027-01-31]`

#### Scenario: Filled in from the rule
- **GIVEN** a task with `🔁 every 3 months on the last Friday when done [repeatLeft::4]`
- **WHEN** the user opens "Custom…"
- **THEN** the editor shows "Every 3 months", "On the last Friday", "Count from completion" checked and "Ends" "After" 4 times

#### Scenario: Cancel
- **GIVEN** a task with `🔁 every week`
- **WHEN** the user opens "Custom…", changes the unit to days and presses Escape
- **THEN** the task still has `🔁 every week`
