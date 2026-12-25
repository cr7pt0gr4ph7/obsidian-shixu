# templates Specification

## Purpose

Defines templates: task and list templates as list-format files in the template folder, the date and text placeholders filled in when one is used, saving tasks and lists as templates, picking templates by typing `/`, creating lists from list templates, and opening template files.

## Requirements

### Requirement: Template files

A template SHALL be a Markdown file in the list file format (see task-file-format "List file
layout") in one of two subfolders of the template folder (see settings "Template folder setting"):
task templates in the task template subfolder (`Tasks`) and list templates in the list template
subfolder (`Lists`). A template's name SHALL be its file path relative to that subfolder without the
`.md` extension. Files elsewhere in the template folder SHALL NOT be templates. The plugin SHALL
read the templates from the vault each time it offers them, so a template added, edited, renamed or
deleted outside the plugin is offered in its new state without a restart.

#### Scenario: Task and list templates
- **GIVEN** the template folder `Projects/Templates` holds `Tasks/Packing.md`, `Tasks/Travel/Visa.md`, `Lists/Project.md` and `Readme.md`
- **THEN** the task templates are `Packing` and `Travel/Visa`, the only list template is `Project`, and `Readme` is no template

#### Scenario: Template edited outside the plugin
- **GIVEN** the user renamed `Tasks/Packing.md` to `Tasks/Trip.md` in the file explorer
- **WHEN** the user next opens the template suggestions
- **THEN** `Trip` is offered and `Packing` is not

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

### Requirement: Time placeholders

Written in place of the time after `⏰`, a placeholder whose value is a time, or a date with a time, SHALL give the task
that time, in hours and minutes, when the template is used.

#### Scenario: Time after the current one
- **GIVEN** it is 10:00
- **WHEN** the template line `- [ ] Call back ⏰ {{time+1h}}` is used
- **THEN** the task's time is 11:00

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

### Requirement: Tasks made from a template

Every task made from a template SHALL be open, without a completion date, block id, postponed count
or day order, whatever the template file says, and SHALL get a created date as a newly created task
does (see task-file-format "Created date"). Every other attribute, the note and the subtasks with
their nesting SHALL be taken from the template. Using a template SHALL NOT change the template file.

#### Scenario: Completed line in a template
- **GIVEN** today is 2026-12-21, "Add creation date to new tasks" is on and the task template `- [x] Pack ✅ 2026-01-05 ^pack #trip`
- **WHEN** it is used
- **THEN** `- [ ] Pack #trip ➕ 2026-12-21` is added

#### Scenario: Template file unchanged
- **WHEN** a task template is used
- **THEN** its file reads as before

### Requirement: Task templates hold one task

A task template SHALL stand for the first top-level task of its file with all its subtasks and its
note. Further top-level tasks and the text outside tasks SHALL be ignored. A file without a task
SHALL NOT be offered as a task template.

#### Scenario: Several top-level tasks
- **GIVEN** `Tasks/Packing.md` holds the top-level tasks `Pack` (with two subtasks) and `Other`
- **WHEN** the template `Packing` is used
- **THEN** `Pack` is added with its two subtasks and `Other` is not

#### Scenario: Empty template file
- **GIVEN** `Tasks/Empty.md` contains only `# Empty`
- **THEN** `Empty` is not offered in the template suggestions

### Requirement: Saving a task as a template

"Save as template…" in the task menu (see task-rows "Task menu") SHALL ask for a name, prefilled
with the task's title, and create the task template of that name with the heading `# <name>` and
the task as its only top-level task. The name SHALL be cleaned like a list name (see task-lists
"Creating lists"). The saved task and its subtasks SHALL be open and SHALL keep their titles, tags,
notes, time, repeat rule, priority and other attributes, without completion date, created date,
block id, postponed count, day order and shelf mark. Their start dates, dates and deadlines SHALL
be written as date placeholders relative to the saved task's date (if it has none: its start date,
else the earliest date among its subtasks). A notice SHALL read "Saved template "<name>"". If a
task template of that name exists, a notice SHALL say so and nothing SHALL be written. The task
itself SHALL NOT be changed, and saving a template SHALL NOT be an undo step. The menu of a batch
selection SHALL NOT offer "Save as template…".

#### Scenario: Save a task with subtasks
- **GIVEN** the task `- [ ] Trip to Oslo 📅 2026-12-24 #travel ^oslo` with the subtasks `  - [x] Book flights 📅 2026-12-10 ✅ 2026-12-09` and `  - [ ] Pack`
- **WHEN** the user chooses "Save as template…" and enters `Trip`
- **THEN** `<template folder>/Tasks/Trip.md` reads `# Trip`, `- [ ] Trip to Oslo #travel 📅 {{date}}`, `  - [ ] Book flights 📅 {{date-14d}}`, `  - [ ] Pack`, and the notice reads "Saved template "Trip""

#### Scenario: Task without a date
- **GIVEN** the task `- [ ] Onboarding 🛫 2026-12-01` with the subtask `  - [ ] Laptop 📅 2026-12-03`
- **WHEN** the user saves it as a template
- **THEN** the template reads `- [ ] Onboarding 🛫 {{date}}` and `  - [ ] Laptop 📅 {{date+2d}}`

#### Scenario: No dates at all
- **WHEN** the user saves `- [ ] Weekly review 🔁 every week [important::yes]` as a template
- **THEN** the template line is `- [ ] Weekly review 🔁 every week [important::yes]`

#### Scenario: Name already taken
- **GIVEN** the task template `Trip` exists
- **WHEN** the user saves a task as the template `Trip`
- **THEN** a notice says a template with this name already exists and `Trip.md` is unchanged

#### Scenario: Task is unchanged
- **WHEN** the user saves a task as a template
- **THEN** the task's list file reads as before

### Requirement: Template suggestions

Where task templates can be picked by typing (see new-task-dialog "Templates in the dialog" and
inline-add-row "Templates in the field"), a text that starts with `/` SHALL open suggestions of the
task templates whose name contains every word typed after the `/`, ignoring case, sorted by name;
`/` alone SHALL list all of them. Picking a suggestion (click, or Enter on the highlighted one)
SHALL use that template and SHALL NOT create a task from the typed text. When no template matches,
no suggestions SHALL be shown and the text SHALL be treated as any other text. Escape SHALL close
the suggestions and keep the text.

#### Scenario: Narrowing by name
- **GIVEN** the task templates `Packing`, `Travel/Visa` and `Weekly review`
- **WHEN** the user types `/vi tra`
- **THEN** only `Travel/Visa` is suggested

#### Scenario: All templates
- **GIVEN** the task templates `Packing` and `Weekly review`
- **WHEN** the user types `/`
- **THEN** both are suggested

#### Scenario: No match
- **GIVEN** the only task template is `Packing`
- **WHEN** the user types `/etc cleanup` and presses Enter
- **THEN** no suggestions are shown and a task titled `/etc cleanup` is created

### Requirement: Saving a list as a template

"Save as template…" in a list's menu (see task-lists "List menu") SHALL ask for a name, prefilled
with the list's name without its folders, and create the list template of that name from the list
file: its frontmatter, the heading `# <name>`, its preamble, its tasks and the text outside tasks.
The tasks SHALL be saved as in "Saving a task as a template", with date placeholders relative to
the earliest start date or date in the list. The list's color and icon SHALL be written to the
template's frontmatter under the list property names (see settings "List property names"), also
while "Store list appearance in frontmatter" is off. A notice SHALL read "Saved template
"<name>"". An existing list template of that name SHALL be kept, with a notice. The list SHALL NOT
be changed.

#### Scenario: Save a project list
- **GIVEN** the list `Work/Website` with the color `teal`, the icon `star`, the preamble `Launch plan.` and the tasks `- [ ] Design 🛫 2026-12-01 📅 2026-12-05` and `- [x] Kickoff 📅 2026-12-01 ✅ 2026-12-01`
- **WHEN** the user chooses "Save as template…" and enters `Project`
- **THEN** `<template folder>/Lists/Project.md` has `color: teal` and `icon: star` in its frontmatter, the heading `# Project`, the preamble `Launch plan.` and the tasks `- [ ] Design 🛫 {{date}} 📅 {{date+4d}}` and `- [ ] Kickoff 📅 {{date}}`

#### Scenario: Appearance kept in the settings
- **GIVEN** "Store list appearance in frontmatter" is off and the list `Home` is teal with the icon `star` in the settings
- **WHEN** the user saves `Home` as the template `Chores`
- **THEN** `Chores.md` has `color: teal` and `icon: star` in its frontmatter

#### Scenario: List template name already taken
- **GIVEN** the list template `Project` exists
- **WHEN** the user saves a list as the template `Project`
- **THEN** a notice says a template with this name already exists and nothing is written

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

### Requirement: Opening a template

The command "Open template…" SHALL open a picker with a search field that lists all task and list
templates, each marked with its kind, and SHALL open the chosen template's file in the editor.
Escape SHALL close the picker. Templates are edited, renamed and deleted as files of the vault.

#### Scenario: Open a template for editing
- **GIVEN** the task template `Packing` and the list template `Project`
- **WHEN** the user runs "Open template…", types `pack` and presses Enter
- **THEN** `<template folder>/Tasks/Packing.md` opens in the editor

#### Scenario: No templates
- **GIVEN** there is no template
- **WHEN** the user runs "Open template…"
- **THEN** a notice says there are no templates yet and no picker opens
