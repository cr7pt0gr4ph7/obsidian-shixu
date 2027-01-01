# new-task-dialog Specification

## Purpose

Defines the "New task" dialog used everywhere a task is created: its fields, subtasks, presets from
the context, "Create as done", "Keep open", keyboard submission and the "Quick add task" command.

## Requirements

### Requirement: Opening the dialog

The dialog SHALL open from the header's `+`, `N`, the sidebar's `+`, the `+` buttons and "New task"
menu items of sections, day cards, columns and contexts, empty schedule slots, the command "Quick add task"
(which works without the Quiet Tasks view being open), "Add to Quiet Tasks" and "Add task about this note" (see
task-capture) and links that add a task (see obsidian-links "Adding from a link"), which also work
without the view. The title input SHALL have focus.

#### Scenario: Command without the view
- **GIVEN** the Quiet Tasks view is not open
- **WHEN** the user runs "Quick add task"
- **THEN** the dialog opens with the first list selected

#### Scenario: Title has focus
- **WHEN** the user clicks `+` in the header
- **THEN** the "New task" dialog opens with the focus in the title input

#### Scenario: Sidebar plus
- **WHEN** the user clicks `+` in the sidebar
- **THEN** the "New task" dialog opens

#### Scenario: Menu item of a section
- **WHEN** the user chooses "New task" in the `⋯` menu of the list `Home`
- **THEN** the "New task" dialog opens with the list `Home`

#### Scenario: Empty schedule slot
- **WHEN** the user clicks an empty slot of the schedule
- **THEN** the "New task" dialog opens

#### Scenario: From a note
- **WHEN** the user chooses "Add to Quiet Tasks" on the line `Send the slides` of `Meeting notes`
- **THEN** the dialog opens, headed "New task from selection", with that title, the source link `[[Meeting notes]]` and the focus in the title

#### Scenario: From a link
- **WHEN** the link `obsidian://quiet-tasks?add=Buy%20milk` is opened and "Adding from links" is answered with "Always ask"
- **THEN** the "New task" dialog opens with the title `Buy milk`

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

#### Scenario: Add a new tag from the suggestions
- **GIVEN** no tag starts with `#trip` and the tags input holds `#fam trip`
- **WHEN** the user picks "Add tag" with `#trip`
- **THEN** the tags input holds `#fam #trip` and the dialog stays open

### Requirement: List input

The list input SHALL show the chosen list's name. While it has focus, the existing lists SHALL be
suggested (all of them until the user types, then those matching the text word by word, in the order
of the task-lists spec's "Word-by-word list matching"), followed by "New list" with a plus icon.
Picking a list, or leaving the input with the name of an existing list typed (ignoring case), SHALL
choose that list; any other text SHALL be reverted, also when the task is created. Picking "New
list" SHALL create a list named like the typed text right away and choose it; without typed text it
SHALL ask for the name first. After Escape closed the suggestions, Arrow down SHALL open them again.

#### Scenario: All lists on focus
- **GIVEN** the lists `Home` and `Work` exist
- **WHEN** the user focuses the list input
- **THEN** `Home`, `Work` and "New list" are suggested

#### Scenario: Lists matched word by word
- **GIVEN** the lists `Home office`, `Office at home`, `Home garden office` and `Garden` exist
- **WHEN** the user types `home office` in the list input
- **THEN** `Home office`, `Home garden office` and `Office at home` are suggested in this order, followed by "New list"

#### Scenario: Name typed
- **GIVEN** the list `Work` exists and `Home` is chosen
- **WHEN** the user types `work` in the list input and leaves it
- **THEN** `Work` is chosen

#### Scenario: New list typed
- **GIVEN** no list `Garden` exists
- **WHEN** the user types `Garden` in the list input and picks "New list `Garden`"
- **THEN** the list `Garden` is created and chosen

#### Scenario: New list without a name
- **WHEN** the user picks "New list" without typing a name and enters `Garden`
- **THEN** the list `Garden` is created and chosen

### Requirement: Subtasks in the dialog

Below the note, the dialog SHALL have a "Subtasks" section like the detail drawer's: an input that
adds a subtask on Enter and keeps focus for the next one, and for each added subtask a checkbox, an
editable title (empty reverts) and a `×` button (remove). A count `done/total` SHALL be shown in the
heading. Enter in the subtask input SHALL NOT create the task; Ctrl/Cmd+Enter SHALL. When the task is
created, its subtasks SHALL be written with it in one change, each parsed with quick-add parsing and
checked ones as completed; text left in the subtask input SHALL become one more subtask. The added
subtasks SHALL be reorderable like in the detail drawer: by dragging the grip at the start of a row,
or with Alt+↑ and Alt+↓ in a row; they SHALL be written in the order shown.

#### Scenario: Add subtasks before creating the task
- **WHEN** the user enters the title `Paint room`, types `Buy paint` in the subtask input, presses Enter, types `Paint wall`, presses Enter and clicks "Create task"
- **THEN** `- [ ] Paint room` is added with the subtasks `  - [ ] Buy paint` and `  - [ ] Paint wall`

#### Scenario: Enter in the subtask input
- **GIVEN** the subtask input is empty
- **WHEN** the user presses Enter in it
- **THEN** no subtask is added and the task is not created

#### Scenario: Checked and removed subtasks
- **GIVEN** the subtasks `A`, `B` and `C` were added in the dialog
- **WHEN** the user checks `A`, clicks `×` on `B` and creates the task
- **THEN** the task is added with the completed subtask `A` and the open subtask `C`, and the heading showed `1/2`

#### Scenario: Reorder subtasks before creating the task
- **GIVEN** the subtasks `A`, `B` and `C` were added in the dialog
- **WHEN** the user drags the grip of `C` above `A`, presses Alt+↓ in the title of `A` and creates the task
- **THEN** the task is added with the subtasks `C`, `B` and `A`

#### Scenario: Unfinished subtask input
- **GIVEN** the subtask input holds `Clean up`
- **WHEN** the user presses Ctrl+Enter
- **THEN** the task is created with `Clean up` as its last subtask

#### Scenario: One undo step
- **WHEN** the user creates a task with two subtasks and then undoes
- **THEN** the task and both subtasks are removed together

### Requirement: Collapsible subtasks section

The "Subtasks" heading SHALL be followed by a small chevron; clicking the heading or the chevron
SHALL collapse or expand the section's subtask rows and input. The `done/total` count SHALL stay
visible while the section is collapsed. The dialog SHALL open with the section collapsed, since a new
task has no subtasks yet. Collapsing SHALL NOT discard the subtasks or the text in the subtask input
that are kept until the task is created.

While the heading has the focus, typing a character (any key that types text, Space excluded, without
Ctrl/Cmd) SHALL expand the section, move the focus to the subtask input and put the character at the
end of its text. Enter and Space SHALL still toggle the section, Tab and Shift+Tab SHALL move the
focus on, and Ctrl/Cmd+Enter SHALL keep its meaning in the dialog.

#### Scenario: Opens collapsed
- **WHEN** the user opens the "New task" dialog
- **THEN** the "Subtasks" section is collapsed and its chevron points right

#### Scenario: Collapse with subtasks
- **GIVEN** the user expanded the section and added the subtasks `A` and `B`
- **WHEN** the user clicks the chevron after "Subtasks"
- **THEN** the rows are hidden, the heading still shows `0/2`, and creating the task writes both subtasks

#### Scenario: Type on the heading
- **GIVEN** the "Subtasks" heading has the focus and the section is collapsed
- **WHEN** the user types `Buy`
- **THEN** the section is expanded and the subtask input has the focus and holds `Buy`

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

#### Scenario: Chips are on for the next task
- **GIVEN** "Keep open" is on and the chip "Today" of the title `Read today` is off
- **WHEN** the user creates the task and types `Write today`
- **THEN** the chip "Today" is on

### Requirement: Keyboard submission

Enter in a single-line input (without Shift or Alt) or Ctrl/Cmd+Enter anywhere in the dialog SHALL
create the task; Ctrl/Cmd+Shift+Enter SHALL create it as done. Enter SHALL NOT submit while it picks
a tag or list suggestion. Escape in the title SHALL close the dialog. A second submission while one is in
progress SHALL be ignored.

#### Scenario: Pick a suggestion with Enter
- **GIVEN** the tag suggestions are open
- **WHEN** the user presses Enter
- **THEN** the highlighted tag is inserted and the dialog stays open

#### Scenario: Enter in the title
- **WHEN** the user types `Buy bread` in the title and presses Enter
- **THEN** the task is created and the dialog closes

#### Scenario: Shift+Enter in the title
- **WHEN** the user presses Shift+Enter or Alt+Enter in the title
- **THEN** the task is not created

#### Scenario: Enter in the note
- **WHEN** the user presses Enter in the note field
- **THEN** a new line starts and the task is not created

#### Scenario: Ctrl+Enter in the note
- **WHEN** the user presses Ctrl+Enter (Cmd+Enter on macOS) in the note field
- **THEN** the task is created

#### Scenario: Ctrl+Shift+Enter creates as done
- **WHEN** the user presses Ctrl+Shift+Enter (Cmd+Shift+Enter on macOS)
- **THEN** the task is created as done

#### Scenario: Escape in the title
- **WHEN** the user presses Escape in the title input
- **THEN** the dialog closes without creating a task

#### Scenario: Double submission
- **WHEN** the user presses Enter twice quickly
- **THEN** only one task is created

### Requirement: Shortcuts in tooltips

As the main view requires ("Shortcuts in tooltips"), the dialog's buttons SHALL name their
shortcuts in their tooltips: "Cancel (Esc)", "✓ Create as done (Ctrl+Shift+Enter)" and "Create task
(Ctrl+Enter)". Each date preset and priority pill SHALL name its number key: 1–9 by position, and 0
for the last pill ("No date", "Normal").

#### Scenario: Button tooltips
- **THEN** the buttons have the tooltips "Cancel (Esc)", "✓ Create as done (Ctrl+Shift+Enter)" and "Create task (Ctrl+Enter)"

#### Scenario: Pill tooltips
- **THEN** the date presets have the tooltips "Today (1)", "Tomorrow (2)", "In 2 days (3)", "Next Monday (4)" and "No date (0)"
- **AND** the priority pills have the tooltips "Important & urgent (1)", "Important (2)", "Urgent (3)" and "Normal (0)"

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

### Requirement: Templates in the dialog

While task templates exist, the dialog SHALL show a "Template" icon button inside the title field, at its right end, that
opens the template suggestions, and a title that starts with `/` SHALL open them too (see templates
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
- **WHEN** the user clicks the "Template" button in the title field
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

