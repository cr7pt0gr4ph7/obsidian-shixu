# new-task-dialog Delta

## MODIFIED Requirements

### Requirement: Templates in the dialog

While task templates exist, the dialog SHALL show a "Template" button beside the title that opens
the template suggestions, and a title that starts with `/` SHALL open them too (see templates
"Template suggestions"). Picking a template SHALL replace the title with the template task's title
and set the note, tags, priority, repeat rule and time from it; the list SHALL stay as it is. If
the template's task has a date placeholder and the dialog has no date, the date SHALL be set to
the date the placeholder gives with today as the template's day; a date already set SHALL be kept.
The start date, the deadline and the time SHALL be set from their placeholders for the template's day.
The template's top-level subtasks SHALL be added to the "Subtasks" section after those already
there, where they can be renamed, checked, removed and reordered like the others; their own
attributes, notes and subtasks SHALL be carried along without being shown. Placeholders in the
title and note SHALL be shown as written. Nothing SHALL be written until the task is created.

On "Create task" the task SHALL be created as usual with the dialog's values, the dialog's date
being the given day of templates "The template's day" (with no date in the dialog the task gets
none and the template's day is today), and all placeholders SHALL be replaced. The task and its
subtasks SHALL be one undo step.

#### Scenario: Pick a template by typing
- **GIVEN** the task template `Trip` reads `- [ ] Trip 📅 {{date}} #travel [important::yes]` with the subtasks `  - [ ] Book flights 📅 {{date-14d}}` and `  - [ ] Pack`, and the dialog's date is 2026-12-24
- **WHEN** the user types `/tr` in the title and presses Enter on the suggestion `Trip`
- **THEN** the title is `Trip`, the tags input holds `travel`, the priority is important, the date is still 2026-12-24 and the "Subtasks" section lists `Book flights` and `Pack`, and no task was created

#### Scenario: Create from the template
- **GIVEN** the dialog after picking `Trip` as above, with the list `Home`
- **WHEN** the user changes the title to `Trip to Oslo` and clicks "Create task"
- **THEN** `- [ ] Trip to Oslo #travel 📅 2026-12-24 [important::yes]` with the subtasks `  - [ ] Book flights 📅 2026-12-10` and `  - [ ] Pack` is appended to `Home`

#### Scenario: Template button
- **GIVEN** the task templates `Packing` and `Trip`
- **WHEN** the user clicks "Template" beside the title
- **THEN** both templates are suggested

#### Scenario: No templates, no button
- **GIVEN** there is no task template
- **THEN** the dialog shows no "Template" button and a title `/x` opens no suggestions

#### Scenario: Date from the template
- **GIVEN** today is 2026-12-20, the dialog has no date and the task template `- [ ] Send invoice 📅 {{date+3d}}`
- **WHEN** the user picks it
- **THEN** the date input holds 2026-12-23

#### Scenario: Nested subtasks carried along
- **GIVEN** a task template whose subtask `Pack` has the note `> see list` and the subtask `Charger`
- **WHEN** the user picks it and creates the task
- **THEN** the "Subtasks" section showed `Pack` only, and the created task's subtask `Pack` has the note and the subtask `Charger`

#### Scenario: Removed and renamed template subtasks
- **GIVEN** the dialog after picking a template with the subtasks `A 📅 {{date-1d}}` and `B`, with the date 2026-12-24
- **WHEN** the user renames `A` to `A2`, removes `B` and creates the task
- **THEN** the task has the single subtask `A2` dated 2026-12-23

#### Scenario: Date cleared after picking
- **GIVEN** today is 2026-12-20 and the dialog after picking the template `- [ ] Trip 📅 {{date}}` with the subtask `  - [ ] Pack 📅 {{date-1d}}`
- **WHEN** the user picks "No date" and creates the task
- **THEN** `Trip` has no date and `Pack` is dated 2026-12-19

#### Scenario: Placeholders shown as written
- **GIVEN** the dialog's list is `Work/Website`, its date 2026-12-24, and the task template `- [ ] Review {{title}} {{date:D MMM}}` with the note line `> by {{date+1d}}`
- **WHEN** the user picks the template
- **THEN** the title input holds `Review {{title}} {{date:D MMM}}` and the note `by {{date+1d}}`
- **WHEN** the user clicks "Create task"
- **THEN** `- [ ] Review Website 24 Dec 📅 2026-12-24` with the note line `> by 2026-12-25` is appended to `Work/Website`

#### Scenario: One undo step for a template task
- **WHEN** the user creates a task with three subtasks from a template and undoes once
- **THEN** the task and its subtasks are removed together

#### Scenario: Calculated dates and times
- **GIVEN** it is 2026-12-20 10:00 and the task template `- [ ] Rent 🛫 {{startofmonth(date)}} 📅 {{date+1M}} ⏰ {{time+30m}}` with the subtask `  - [ ] Check 📅 {{date}}`
- **WHEN** the user picks it
- **THEN** the start date is 2026-12-01, the date 2027-01-20 and the time 10:30
- **WHEN** the user changes the date to 2027-01-31 and creates the task
- **THEN** `Rent` is dated 2027-01-31 and `Check` 2026-12-31

#### Scenario: Date of the template left unchanged
- **GIVEN** today is 2026-12-24 and the task template `- [ ] Report {{date:D MMM}} 📅 {{endofmonth(date)}}`
- **WHEN** the user picks it in the dialog without a date and creates the task
- **THEN** `Report 24 Dec` is dated 2026-12-31
