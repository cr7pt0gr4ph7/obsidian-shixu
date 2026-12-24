# template-expressions Specification

## Purpose

Defines the expressions inside template placeholders `{{…}}`: how numbers, dates, times, durations, texts and booleans are written and calculated with, the functions, formats, the fields an expression can read, and the messages for expressions that have no value.

## Requirements

### Requirement: Literals

The plugin SHALL read these values in an expression, the text inside `{{…}}`:

- Numbers as in JavaScript: `1000`, `1_000_000`, `1.05`, `1e-10`, `1e10`, `0x10`.
- Durations, one or more numbers that each have a unit, with or without spaces: `90m`, `1h30m`, `1 hour 30 minutes`.
  A duration goes on until the next operator, parenthesis or comma, or the end of the expression.
- `true` and `false`.
- Texts in straight double or single quotes. A backslash before a quote or a backslash makes that character part of the
  text; any other backslash stands for itself.

| Unit | Spellings |
| --- | --- |
| Year | `y`, `Y`, `year`, `years` |
| Month | `M`, `mo`, `month`, `months` |
| Week | `w`, `W`, `week`, `weeks` |
| Day | `d`, `D`, `day`, `days` |
| Hour | `h`, `H`, `hour`, `hours` |
| Minute | `m`, `min`, `minute`, `minutes` |
| Second | `s`, `S`, `sec`, `second`, `seconds` |

Spellings of more than one letter SHALL ignore case. A fraction of a unit SHALL be carried into smaller units, with a
week of 7 days and a day of 24 hours; a fraction of a year only when it gives whole months. Dates and times have no
notation of their own and come from fields.

#### Scenario: Numbers
- **WHEN** the expressions `0x10`, `1_000_000` and `1e-10` are evaluated
- **THEN** their values are 16, 1000000 and 0.0000000001

#### Scenario: Units of durations
- **WHEN** the expressions `4M`, `4mo`, `4 month` and `4 months` are evaluated
- **THEN** each value is 4 months, while the value of `4m` is 4 minutes

#### Scenario: Fractions and combined units
- **WHEN** the expressions `1h30m`, `1 hour 30 minutes` and `1.5h` are evaluated
- **THEN** each value is 1 hour and 30 minutes

### Requirement: Operator precedence

Expressions SHALL combine values with these operators, from the weakest to the strongest:

| Operators | Meaning |
| --- | --- |
| `=` or `==`, `!=` or `<>`, `<`, `>`, `<=`, `>=` | comparison; comparisons cannot be chained |
| `+`, `-` | from left to right |
| `*`, `/` | from left to right |
| `-`, `!` before a value | negative value, negation |
| `**` | power, from right to left |
| `~` | replaces the time of a date |

Parentheses SHALL be evaluated first.

#### Scenario: Precedence
- **WHEN** the expressions `1 + 2 * 3`, `(1+1)*3`, `2 ** 3 ** 2` and `-2 ** 2` are evaluated
- **THEN** their values are 7, 6, 512 and -4

### Requirement: Arithmetic with dates, times and durations

The arithmetic operators SHALL accept these combinations of types and no others:

| Combination | Result |
| --- | --- |
| number `+` `-` `*` `/` `**` number | number |
| date `+` duration, duration `+` date, date `-` duration | date |
| date `-` date | duration in days and shorter units |
| time `+` duration, duration `+` time, time `-` duration | time, continuing after midnight at 0:00 |
| time `-` time | duration |
| date `~` time | the date with that time |
| number `*` duration, duration `*` number, duration `/` number | duration |
| duration `+` `-` duration | duration |
| duration `/` duration | number |

A date without a time SHALL get one, counted from midnight, only when a duration with hours or shorter units is added to
or subtracted from it. A day that a month does not have SHALL become the last day of that month. Of two dates with a time
zone, the second SHALL be converted to the time zone of the first before subtracting; when only one has a time zone, its
date and time SHALL be used without the time zone.

Months vary in length, so an operation on durations alone SHALL be refused when its result depends on the length of a
month, such as `1M - 1d` or `1M / 2`. Every other combination, a division by zero and a result that is no number or out
of range SHALL be refused too.

#### Scenario: Allowed combinations
- **GIVEN** the field `date` is 2026-12-24 and the field `time` is 09:30
- **WHEN** the expressions `date - 14d`, `date + 1h`, `date ~ time`, `time + 45m`, `2 * 45m` and `1y / 1M` are evaluated
- **THEN** their values are the date 2026-12-10, the date 2026-12-24 01:00, the date 2026-12-24 09:30, the time 10:15, 90 minutes and 12

#### Scenario: Combination without a result
- **GIVEN** the field `date` is 2026-12-24
- **WHEN** the expression `date + 5` is evaluated
- **THEN** it fails with "Can't add a date and a number. Give the number a unit, such as 5d."

### Requirement: Comparisons

Comparison operators SHALL compare two numbers, two dates, two times or two durations. `=` and `!=` SHALL also compare two
texts, exactly as written, and two booleans. A date without a time SHALL count as its midnight; two dates with a time zone
SHALL be compared as moments, and when only one has a time zone, its date and time without the time zone. Durations SHALL be
equal when they have the same length wherever they start, as `7d` and `1w`. Which of two durations is longer SHALL be
refused when it depends on the months they fall into, as for `1M` and `30d`.

#### Scenario: Values of the same type
- **GIVEN** the field `date` is 2026-12-24 and the field `due` is 2026-12-31
- **WHEN** the expressions `date < due`, `date + 1w = due`, `90m > 1h` and `1M = 30d` are evaluated
- **THEN** their values are true, true, true and false

#### Scenario: Values without an order
- **WHEN** the expressions `1 = '1'` and `1M < 30d` are evaluated
- **THEN** both fail with a message that names the reason

### Requirement: Rounding functions

`round(value, precision)`, `floor(value, precision)` and `ceil(value, precision)` SHALL give the nearest, the next lower and
the next higher multiple of the precision. `round` SHALL round a half away from zero. The value and the precision SHALL
both be numbers or both be durations, and the precision SHALL be greater than zero. For numbers the precision can be left
out and is then 1. Function names SHALL ignore case.

#### Scenario: Numbers and durations
- **WHEN** the expressions `round(2.5)`, `round(3.14159, 0.01)`, `round(90m, 1h)` and `floor(100m, 1h)` are evaluated
- **THEN** their values are 3, 3.14, 2 hours and 1 hour

### Requirement: Start and end functions

`startofweek(date)`, `endofweek(date)`, `startofmonth(date)`, `endofmonth(date)`, `startofyear(date)` and `endofyear(date)`
SHALL give the first or last day of the period that holds the date. For a date with a time the result SHALL be the first
or last moment of that day. Weeks SHALL begin on the day chosen in the setting "Week starts on" (see settings "Week start
setting").

#### Scenario: Month and year
- **GIVEN** the field `date` is 2026-12-24
- **WHEN** the expressions `startofmonth(date)`, `endofmonth(date + 2M)` and `endofyear(date)` are evaluated
- **THEN** their values are 2026-12-01, 2027-02-28 and 2026-12-31

#### Scenario: First day of the week
- **GIVEN** the field `date` is Thursday 2026-12-24
- **WHEN** the expression `startofweek(date)` is evaluated
- **THEN** its value is 2026-12-21 while weeks start on Monday, and 2026-12-20 while they start on Sunday

### Requirement: Field names

A name that is not followed by `(` SHALL stand for the value of the field of that name. In the names of fields, each space
and each of the characters `-` `/` `\` `.` `:` `;` `#` `+` `~` SHALL be written as `_` in an expression.

#### Scenario: Characters that expressions use
- **GIVEN** the field `due date` is 1
- **WHEN** the expression `due_date * 10` is evaluated
- **THEN** its value is 10

### Requirement: Formats

An expression SHALL be able to end with `:` and a format, such as `date - 1d:D MMM`. The format SHALL be everything after
the first `:` that is not inside a text in quotes, colons included, without the spaces around it, and SHALL apply to the
value of the whole expression. An empty format SHALL count as none.

Formats SHALL be those of Moment.js, as in Obsidian's Templates plugin, with the names of months and weekdays in
Obsidian's language. The value SHALL be a date or a time and the result a text. A date without a time SHALL be written
with the time 0:00, a date with a time zone with its own time. The format of a time SHALL NOT contain parts of a date.

#### Scenario: Format of the whole expression
- **WHEN** the expressions `date - 1d:D MMM` and `time:HH:mm` are read
- **THEN** `D MMM` is the format of `date - 1d`, and `HH:mm` the format of `time`

#### Scenario: Dates and times
- **GIVEN** the field `date` is 2026-12-24 and the field `time` is 09:30
- **WHEN** the expressions `date:DD.MM.YYYY` and `time + 45m:HH.mm` are evaluated
- **THEN** their values are the texts "24.12.2026" and "10.15"

#### Scenario: Moment.js formats
- **GIVEN** the field `date` is 2026-12-24 and Obsidian is in English
- **WHEN** the expression `date + 1w:dddd, MMMM Do` is evaluated
- **THEN** its value is the text "Thursday, December 31st"

#### Scenario: Value without a format
- **GIVEN** the field `count` is 3 and the field `time` is 09:30
- **WHEN** the expressions `count:DD` and `time:DD HH:mm` are evaluated
- **THEN** they fail because a number has no format, and because a time has no day

### Requirement: Evaluation without side effects

Evaluating an expression SHALL be pure: it SHALL NOT change anything, and the same expression with the same fields and the
same first day of the week SHALL always have the same value, whatever the current date is.

#### Scenario: Same input, same value
- **GIVEN** the field `date` is 2026-12-24
- **WHEN** the expression `endofweek(date) + 1d` is evaluated on two different days
- **THEN** both values are the same and the fields are unchanged

### Requirement: Fields as the only input

An expression SHALL get values from its environment only by asking the given fields for a name. It SHALL ask only for the
names that it contains, and SHALL have no access to the current date, the vault or the program.

#### Scenario: Only the named fields are read
- **GIVEN** the fields `a`, `b` and `c`
- **WHEN** the expression `a + b * 2` is evaluated
- **THEN** only `a` and `b` are read

### Requirement: Error messages

An expression that cannot be read or has no value SHALL fail with a sentence that says what is wrong, and with the part
of the expression it is about. For likely mistakes the sentence SHALL say what to write instead.

#### Scenario: Text that cannot be read
- **WHEN** the expressions `(1 + 2`, `5 apples` and `due date` are read
- **THEN** they fail with 'This "(" is never closed.', with 'Unknown unit "apples"' and the list of units, and with the hint to write `due_date`

#### Scenario: Fields that cannot be used
- **GIVEN** there is no field `missing`, and the field `empty` has no value
- **WHEN** the expressions `1 + missing` and `1 + empty` are evaluated
- **THEN** they fail with 'There is no field "missing".' and 'The field "empty" is empty.'
