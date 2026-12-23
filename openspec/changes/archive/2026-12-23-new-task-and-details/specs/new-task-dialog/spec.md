## MODIFIED Requirements

### Requirement: Dialog fields

The dialog SHALL have: the title, with a placeholder while it is empty and live parsing preview; a growing note field; the date presets
chosen in the settings (see settings "Date chip settings"), by default "Today", "Tomorrow", "In 2 days",
"Next Monday" (the coming Monday, 1–7 days ahead) and "No date", with the dates task-detail "Quick date
buttons" gives the others;
start date, date and time inputs, with "N days" shown for a range; the four priority pills; the
list input (in the list's color) with list suggestions; the repeat selector; and a tags input with
tag suggestions that completes the tag under the cursor.

#### Scenario: Empty title
- **WHEN** the dialog opens without a title
- **THEN** the title input shows the placeholder "Title of the new task"

#### Scenario: Next Monday
- **GIVEN** today is Monday 2026-12-07
- **WHEN** the user picks "Next Monday"
- **THEN** the date is 2026-12-14

#### Scenario: Presets
- **GIVEN** today is Friday 2026-12-18
- **WHEN** the user picks "Today", "Tomorrow", "In 2 days" or "Next Monday"
- **THEN** the date is 2026-12-18, 2026-12-19, 2026-12-20 or 2026-12-21, respectively
- **WHEN** the user picks "No date"
- **THEN** the date is empty

#### Scenario: Next Monday on a Sunday
- **GIVEN** today is Sunday 2026-12-13
- **WHEN** the user picks "Next Monday"
- **THEN** the date is 2026-12-14

#### Scenario: Live parsing preview
- **WHEN** the user types `Call mom tomorrow 3pm` in the title
- **THEN** a preview below the title shows the date and time recognized in it

#### Scenario: Growing note field
- **WHEN** the user types several lines in the note field
- **THEN** the field grows with its content

#### Scenario: Inputs and priority pills
- **WHEN** the dialog opens
- **THEN** it shows the start date, date and time inputs and the priority pills "Important & urgent", "Important", "Urgent" and "Normal"

#### Scenario: List selector in the list's color
- **GIVEN** the list `Work` is red
- **WHEN** the user picks `Work` in the list selector
- **THEN** the selector is shown in red

#### Scenario: Repeat selector
- **WHEN** the user opens the repeat selector
- **THEN** it offers "No repeat", every day, every weekday, every week, every month and every year

#### Scenario: Tag suggestions complete the tag under the cursor
- **GIVEN** the tag `#travel` exists and the tags input holds `#fam #tra`
- **WHEN** the user picks `#travel` from the suggestions
- **THEN** the tags input holds `#fam #travel`

### Requirement: Date presets and inputs

A preset SHALL be shown as selected only while no start date is set and its date is chosen; of two
presets with the same date, the one the user picked. Choosing "No date" SHALL also clear the start date; setting a start date with no date SHALL
set the date to it. Presets and priority pills SHALL be keyboard-navigable like in the detail
drawer.

#### Scenario: Range badge
- **WHEN** the user sets the start date 2026-12-08 and the date 2026-12-10
- **THEN** the dialog shows "3 days"

#### Scenario: Preset selected
- **WHEN** the user picks "Tomorrow" and no start date is set
- **THEN** "Tomorrow" is shown as selected

#### Scenario: Two presets with the same date
- **GIVEN** today is Thursday 2026-12-10 and the dialog shows "In 2 days" and "Weekend"
- **WHEN** the user picks "Weekend"
- **THEN** the date is 2026-12-12 and only "Weekend" is shown as selected

#### Scenario: No preset selected with a start date
- **GIVEN** the date is tomorrow
- **WHEN** the user sets a start date
- **THEN** no preset is shown as selected

#### Scenario: No date clears the start date
- **GIVEN** the start date 2026-12-08 and the date 2026-12-10
- **WHEN** the user picks "No date"
- **THEN** both the start date and the date are empty

#### Scenario: Start date sets the date
- **GIVEN** no date is set
- **WHEN** the user sets the start date 2026-12-08
- **THEN** the date is 2026-12-08 too

#### Scenario: Keyboard navigation of pills
- **GIVEN** the "Today" preset has focus
- **WHEN** the user presses `→`
- **THEN** "Tomorrow" is selected and has focus, and Tab moves on to the next group of the dialog

### Requirement: Presets from the context

The dialog SHALL be preset with the date, time, repeat rule, priority, list and tag given by where it
was opened (see main-view "Context defaults for new tasks"). If the given list does not exist, the
first list SHALL be selected. The selected list's defaults SHALL then be filled in (see "List
defaults in the dialog"): its default date if the context gives no date, and its default tags in
addition to the context's tag. After a task is created, its list SHALL be remembered as the default
for the next dialog opened from the view.

#### Scenario: From a day card
- **WHEN** the user clicks `+` on the card of 2026-12-09 in "My week"
- **THEN** the date is preset to 2026-12-09

#### Scenario: Missing list
- **GIVEN** the dialog is opened with the list `Old`, which no longer exists
- **THEN** the first list is selected

#### Scenario: Remember the list
- **GIVEN** the user creates a task in the list `Errands` from the dialog opened in "All"
- **WHEN** the user opens "New task" from the header again
- **THEN** the list `Errands` is selected

#### Scenario: Priority and tag presets
- **GIVEN** the tag filter `#errand` is active
- **WHEN** the user clicks `+` in quadrant Ⅱ of "Matrix"
- **THEN** the priority "Important" is selected and the tags input holds `#errand`

#### Scenario: From a schedule slot
- **WHEN** the user clicks the empty 15:00 slot of today in "Schedule"
- **THEN** the dialog opens with today's date and the time 15:00

#### Scenario: List defaults preset
- **GIVEN** today is 2026-12-18 and the list `Errands` has the default date "Tomorrow" and the default tag `#out`
- **WHEN** the user presses `N` while the list `Errands` is shown
- **THEN** the date is preset to 2026-12-19 and the tags input holds `#out`

#### Scenario: Context date wins over the list default
- **GIVEN** the list `Errands` has the default date "Today" and was used for the previous new task
- **WHEN** the user clicks `+` on the card of 2026-12-22 in "My week"
- **THEN** the list `Errands` is selected and the date is preset to 2026-12-22

#### Scenario: Context tag and default tags
- **GIVEN** the tag filter `#urgent` is active and the list `Errands` has the default tag `#out`
- **WHEN** the user presses `N` while the list `Errands` is shown
- **THEN** the tags input holds `#urgent #out`

### Requirement: Creating the task

"Create task" SHALL add the task with the entered values (parsed values from the title taking
precedence; tags from the tags input split at whitespace and commas, including `，`, with leading `#`
removed; empty note lines dropped), show a notice "Added to <list>" and close the dialog. An empty
title SHALL keep the dialog open and focus the title.

#### Scenario: Create with tags
- **WHEN** the user enters the title `Plan trip` and the tags `#travel, family`
- **THEN** `- [ ] Plan trip #travel #family` is appended to the selected list

#### Scenario: Notice and close
- **WHEN** the user enters `Buy bread` with the list `Home` and clicks "Create task"
- **THEN** the task is added to `Home`, the notice "Added to "Home"" is shown and the dialog closes

#### Scenario: Parsed values take precedence
- **GIVEN** the date input holds 2026-12-20 and today is 2026-12-18
- **WHEN** the user creates the task `Dentist tomorrow`
- **THEN** the task `Dentist` is added with the date 2026-12-19

#### Scenario: Tags split at Chinese commas
- **WHEN** the user enters the tags `##travel，family  work`
- **THEN** the task gets the tags `#travel`, `#family` and `#work`

#### Scenario: Empty note lines dropped
- **WHEN** the user enters the note lines `first`, an empty line and `second`
- **THEN** the task is written with the note lines `  > first` and `  > second` only

#### Scenario: Empty title
- **WHEN** the user clicks "Create task" with an empty title
- **THEN** no task is added, the dialog stays open and the title input has focus

### Requirement: Create as done

"Create as done" SHALL add the task as completed, dated with the chosen date or today, and with
that date as completion date, for logging work already done.

#### Scenario: Backfill today
- **GIVEN** today is 2026-12-05 and no date is chosen
- **WHEN** the user clicks "Create as done" for `Called the bank`
- **THEN** `- [x] Called the bank 📅 2026-12-05 ✅ 2026-12-05` is added

#### Scenario: Backfill a past day
- **GIVEN** today is 2026-12-05 and the date 2026-12-03 is chosen
- **WHEN** the user clicks "Create as done" for `Called the bank`
- **THEN** `- [x] Called the bank 📅 2026-12-03 ✅ 2026-12-03` is added and the notice "Added completed task to "<list>"" is shown

### Requirement: Keep open

The dialog SHALL have a "Keep open" toggle button with an infinity icon at the left of its
buttons, with the tooltip "Leave the "New Task" dialog open after creating the task". While it is on,
"Create task" and "Create as done" (also from the keyboard) SHALL add the task and show the notice
but keep the dialog open: the title, note and subtasks SHALL be cleared, all other fields SHALL keep their
values and the title SHALL get the focus. The toggle SHALL be off whenever the dialog opens.

#### Scenario: Create several tasks in a row
- **GIVEN** "Keep open" is on and the list `Work` and the date 2026-12-20 are chosen
- **WHEN** the user enters `First` with a note and presses Enter, then enters `Second` and clicks "Create task"
- **THEN** both tasks are added to `Work` with the date 2026-12-20, the dialog stays open, and the title and note are empty with the focus in the title

#### Scenario: Subtasks cleared for the next task
- **GIVEN** "Keep open" is on
- **WHEN** the user creates `First` with the subtask `A`
- **THEN** the dialog shows no subtasks, and the next task is created without `A`

#### Scenario: Reset when the dialog closes
- **GIVEN** the user turned "Keep open" on and closed the dialog
- **WHEN** the user opens "New task" again
- **THEN** "Keep open" is off

### Requirement: List defaults in the dialog

The dialog SHALL show the chosen list's defaults for new tasks (see task-lists "List defaults in the
frontmatter") as ordinary values of its fields, which the user can change or remove: the default
date as the date, unless the context gave a date or the dialog was opened in "Unscheduled", and
the default tags in the tags input, without repeating a tag already there (ignoring case). When the
user chooses another list, the plugin SHALL remove the previous list's default tags that it filled
in and that are still in the tags input, clear the date if it is still the date filled in from
the previous list, and then fill in the new list's defaults: its default tags, and its default date
if the date is empty and the dialog was not opened in "Unscheduled". A date from the context, a
date the user set and tags the user typed SHALL be kept. The task SHALL be created with what the
fields show, so a default the user removed is not applied.

#### Scenario: Switch to a list with defaults
- **GIVEN** today is 2026-12-18, the dialog is open with the list `Home` (no defaults), no date and `#family` typed in the tags input
- **WHEN** the user chooses the list `Errands`, which has the default date "Today" and the default tag `#out`
- **THEN** the date is 2026-12-18 and the tags input holds `#family #out`

#### Scenario: Switch away from a list with defaults
- **GIVEN** today is 2026-12-18 and the dialog shows the defaults of `Errands`: the date 2026-12-18 and `#out`
- **WHEN** the user chooses the list `Home`, which has no defaults
- **THEN** the date is empty and the tags input is empty

#### Scenario: Date set by the user is kept
- **GIVEN** the dialog shows the defaults of `Errands` and the user changed the date to 2026-12-24
- **WHEN** the user chooses the list `Work`, which has the default date "Tomorrow"
- **THEN** the date stays 2026-12-24

#### Scenario: Context date is kept on a switch
- **GIVEN** the dialog was opened from the card of 2026-12-22 in "My week"
- **WHEN** the user chooses the list `Errands`, which has the default date "Today"
- **THEN** the date stays 2026-12-22 and the default tags of `Errands` are added

#### Scenario: Removed default is not applied
- **GIVEN** the dialog shows the defaults of `Errands`: today's date and `#out`
- **WHEN** the user picks "No date", deletes `#out` from the tags input and creates the task `Buy stamps`
- **THEN** `- [ ] Buy stamps` is added to `Errands.md` without a date and without a tag

#### Scenario: Opened in Unscheduled
- **GIVEN** the list `Errands` has the default date "Today" and the default tag `#out` and was used for the previous new task
- **WHEN** the user clicks `+` in the header of "Unscheduled"
- **THEN** the date is empty and the tags input holds `#out`

#### Scenario: Tag already present
- **GIVEN** the tag filter `#Out` is active and the list `Errands` has the default tag `#out`
- **WHEN** the user presses `N` while the list `Errands` is shown
- **THEN** the tags input holds `#Out` only

#### Scenario: New list from the list input
- **GIVEN** the dialog shows the defaults of `Errands`: today's date and `#out`
- **WHEN** the user picks "New list `Garden`" in the list input
- **THEN** `Garden` is chosen, the date is empty and the tags input is empty

#### Scenario: Keep open keeps the fields
- **GIVEN** "Keep open" is on and the dialog shows the defaults of `Errands`
- **WHEN** the user creates a task
- **THEN** the date and the tags input still show the defaults of `Errands` for the next task

### Requirement: Deadline in the dialog

The dialog SHALL have a date input "Deadline" after the date input, empty by default. The date
presets, "No date" included, SHALL not change it. The task SHALL be created with that deadline; a
deadline recognized in the title (see quick-add-parsing "Deadlines") SHALL win over the input, as a
date in the title wins over the date input.

#### Scenario: Date and deadline
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters the title `Report`, picks "Tomorrow", enters 2026-12-11 in "Deadline" and creates the task
- **THEN** the list contains `- [ ] Report 📅 2026-12-06 🗓️ 2026-12-11`

#### Scenario: Deadline without a date
- **WHEN** the user enters the title `Tax return`, picks "No date", enters 2026-12-31 in "Deadline" and creates the task
- **THEN** the list contains `- [ ] Tax return 🗓️ 2026-12-31`

#### Scenario: Deadline typed in the title
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters the title `Report due friday`, enters 2026-12-31 in "Deadline" and creates the task
- **THEN** the task `Report` is created with the deadline 2026-12-11
