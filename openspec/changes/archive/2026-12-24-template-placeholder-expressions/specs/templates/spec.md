# templates Delta

## ADDED Requirements

### Requirement: Time placeholders

Written in place of the time after `⏰`, a placeholder whose value is a time, or a date with a time, SHALL give the task
that time, in hours and minutes, when the template is used.

#### Scenario: Time after the current one
- **GIVEN** it is 10:00
- **WHEN** the template line `- [ ] Call back ⏰ {{time+1h}}` is used
- **THEN** the task's time is 11:00

### Requirement: Placeholders without a value

A placeholder SHALL stay as written when its expression cannot be read or has no value, or when the value is not of the
type its place needs. After the template was used, one notice SHALL list each of these placeholders once with the reason
in a sentence. In the "New task" dialog, the notice for the dates and the time of the template's task SHALL be shown when the
template is picked. Placeholders of other attributes than dates and the time SHALL be kept without a notice.

#### Scenario: Mistake in a date
- **WHEN** the template line `- [ ] Rent {{amount}} 📅 {{date+1m}}` is used
- **THEN** `- [ ] Rent {{amount}} 📅 {{date+1m}}` is added, and a notice says that `{{date+1m}}` gives a date with a time while a date alone is needed, with the hint that months are written with `M`, and that there is no field "amount"

#### Scenario: New list
- **GIVEN** a list template that has `{{team}}` in its preamble and in a task's title
- **WHEN** a list is created from it
- **THEN** both stay as written and one notice names `{{team}}` once

## MODIFIED Requirements

### Requirement: Date placeholders

A placeholder in a template, `{{…}}` up to the first `}}` of the line, SHALL hold an expression (see template-expressions)
that can use these fields, whose names SHALL be read in upper and lower case:

| Field | Value |
| --- | --- |
| `date` | the template's day (see "The template's day"), a date without a time |
| `time` | the current time |
| `title` | the name of the list the template is used for, without its folders, a text |

Written in place of the date after a date marker (`🛫`, `📅`, `⏳` or `🗓️`), a placeholder whose value is a date without a
time SHALL give the task that date when the template is used: `{{date}}`, `{{date+3d}}`, `{{date-2w}}` or
`{{endofmonth(date)}}`. A date marker followed by anything else that is not a date SHALL be read as it is in a list file.
The plugin SHALL write offsets in days.

#### Scenario: Dates around the template's day
- **GIVEN** the template's day is 2026-12-24
- **WHEN** the template line `- [ ] Book flights 📅 {{date-2w}}` and its subtask `  - [ ] Check in 🛫 {{date-1d}} 📅 {{date}}` are used
- **THEN** the task is dated 2026-12-10, and the subtask starts on 2026-12-23 and is dated 2026-12-24

#### Scenario: Lenient spelling
- **GIVEN** the template's day is 2026-12-24
- **WHEN** the template line `- [ ] Unpack 📅 {{ Date + 3D }}` is used
- **THEN** the task is dated 2026-12-27

#### Scenario: Month boundary
- **GIVEN** the template's day is 2026-12-30
- **WHEN** the template line `- [ ] Follow up 📅 {{date+1w}}` is used
- **THEN** the task is dated 2027-01-06

#### Scenario: Calculated dates
- **GIVEN** the template's day is Thursday 2026-12-24 and weeks start on Sunday
- **WHEN** the template line `- [ ] Report 📅 {{endofmonth(date)}}` and its subtask `  - [ ] Plan 🛫 {{startofweek(date)}} 📅 {{date+1M}}` are used
- **THEN** the task is dated 2026-12-31, and the subtask starts on 2026-12-20 and is dated 2027-01-24

### Requirement: Text placeholders

In the titles and notes of a template's tasks, and in the preamble and the text outside tasks of a list template, the
plugin SHALL replace every placeholder by the value of its expression when the template is used. A value without a format
SHALL be written as follows:

| Value | Written as |
| --- | --- |
| Date | `2026-12-24`, with a time `2026-12-24 09:30` |
| Time | `09:30` |
| Duration | `1h 30m`, with the units `y`, `M`, `w`, `d`, `h`, `m` and `s` |
| Number | `1.5` |
| Text | the text itself |
| Boolean | `true` or `false` |

`{{date:D MMM}}` and `{{time:H.mm}}` SHALL write a date or time in a Moment.js format (see template-expressions
"Formats"). Until the template is used, the placeholders SHALL be shown as written.

#### Scenario: Date and title in a task title
- **GIVEN** the template's day is 2026-12-24 and the task template line `- [ ] Review {{title}} {{date:D MMM}}`
- **WHEN** the template is used in the list `Work/Website`
- **THEN** the task is titled `Review Website 24 Dec`

#### Scenario: Offset with a format in a note
- **GIVEN** the template's day is 2026-12-24 and a template task with the note line `> Back on {{date+1w:dddd}}`
- **WHEN** the template is used
- **THEN** the note reads `Back on Thursday`

#### Scenario: Unknown placeholder
- **WHEN** a template task titled `Mail {{name}}` is used
- **THEN** the task is titled `Mail {{name}}`

### Requirement: The template's day

The day that `{{date}}` stands for SHALL be chosen when a template is used. For a task template used
with a given day (the date of the "New task" dialog, or the day of the card of an "Add task" field),
the template's task SHALL get that day as its date, and the template's day SHALL be the day from which
the task's own date placeholder gives that date: three days earlier for `{{date+3d}}`. Of several such
days it SHALL be today, or else the one nearest to the given day, and if there is none, the day nearest to the given
day that gives the next date before or after it. If the task has no date placeholder that depends on
`date`, it SHALL be the given day itself. Without a given
day, the template's day SHALL be today. For a list template the template's day SHALL be the start
day chosen when the list is created, today by default.

#### Scenario: Given day is the task's date
- **GIVEN** the task template `- [ ] Trip 📅 {{date}}` with the subtask `  - [ ] Book flights 📅 {{date-14d}}`
- **WHEN** it is used for 2026-12-24
- **THEN** `Trip` is dated 2026-12-24 and `Book flights` 2026-12-10

#### Scenario: Task with an offset of its own
- **GIVEN** the task template `- [ ] Send invoice 📅 {{date+3d}}` with the subtask `  - [ ] Collect hours 📅 {{date}}`
- **WHEN** it is used for 2026-12-24
- **THEN** `Send invoice` is dated 2026-12-24 and `Collect hours` 2026-12-21

#### Scenario: No given day
- **GIVEN** today is 2026-12-20 and the task template `- [ ] Trip 📅 {{date+4d}}`
- **WHEN** it is used in the "Add task" field of a list section
- **THEN** `Trip` is dated 2026-12-24

#### Scenario: Given day and months
- **GIVEN** the task template `- [ ] Rent 📅 {{date+1M}}` with the subtask `  - [ ] Check account 📅 {{date}}`
- **WHEN** it is used for 2026-12-24
- **THEN** `Rent` is dated 2026-12-24 and `Check account` 2026-11-24

### Requirement: New list from a template

While list templates exist, the name prompts of the sidebar's `+` and of the kanban board's "New
list" column SHALL offer a "Template" selector with "None" (preselected) and the list templates by
name. With a template selected that has a placeholder using `date`, the prompt SHALL also offer a
"Start" date, preset to today, which is the template's day. Creating the list with a template
SHALL write a list file with the template's frontmatter, the list's own heading, and the template's
preamble, tasks and text outside tasks with all placeholders replaced. A valid color and icon in
the template's frontmatter SHALL be the new list's color and icon; while "Store list appearance in
frontmatter" is off they SHALL be saved in the settings for the new list. With "None" the list
SHALL be created empty as before. "New list" in the list suggestions SHALL keep creating an empty
list at once (see task-lists "Creating lists"). Creating a list from a template SHALL NOT be an
undo step.

#### Scenario: Create a list from a template
- **GIVEN** the list template `Project` with `color: teal` in its frontmatter, the preamble `Plan for {{title}}.` and the task `- [ ] Design 🛫 {{date}} 📅 {{date+4d}}`
- **WHEN** the user clicks `+` in "My lists", enters `Work/Shop`, selects the template `Project` and the start 2026-12-28 and confirms
- **THEN** `<task folder>/Work/Shop.md` has `color: teal` in its frontmatter, the heading `# Shop`, the preamble `Plan for Shop.` and the task `- [ ] Design 🛫 2026-12-28 📅 2027-01-01`

#### Scenario: No template selected
- **GIVEN** the list template `Project` exists
- **WHEN** the user clicks `+` in "My lists", enters `Garden` and confirms
- **THEN** `Garden.md` contains only `# Garden`

#### Scenario: No list templates
- **GIVEN** there is no list template
- **WHEN** the user clicks `+` in "My lists"
- **THEN** the prompt shows no "Template" selector

#### Scenario: Start date only with date placeholders
- **GIVEN** the list template `Checklist` has no date placeholder
- **WHEN** the user selects it in the prompt
- **THEN** no "Start" date is offered

#### Scenario: Appearance while it is stored in the settings
- **GIVEN** "Store list appearance in frontmatter" is off and the list template `Project` has `color: teal`
- **WHEN** the user creates the list `Shop` from it
- **THEN** `Shop` is shown in teal

#### Scenario: Not an undo step
- **WHEN** the user creates the list `Shop` from a template
- **THEN** no undo step is added

#### Scenario: New list from the list suggestions
- **GIVEN** the list template `Project` exists
- **WHEN** the user picks "New list" for `Garden` in the list input of the "New task" dialog
- **THEN** the empty list `Garden` is created at once, without a template prompt
