# new-task-dialog Specification

## Purpose

Defines the "New task" dialog used everywhere a task is created: its fields, presets from the
context, "Create as done", keyboard submission and the "Quick add task" command.

## Requirements

### Requirement: Opening the dialog

The dialog SHALL open from the header's `+`, `N`, the sidebar's `+`, the `+` buttons and "New task"
menu items of sections, day cards and columns, empty schedule slots, and the command "Quick add task"
(which works without the Shixu view being open). The title input SHALL have focus.

#### Scenario: Command without the view
- **GIVEN** the Shixu view is not open
- **WHEN** the user runs "Quick add task"
- **THEN** the dialog opens with the first list selected

### Requirement: Dialog fields

The dialog SHALL have: the title with live parsing preview; a growing note field; date presets
"Today", "Tomorrow", "In 2 days", "Next Monday" (the coming Monday, 1–7 days ahead) and "No date";
start date, due date and time inputs, with "N days" shown for a range; the four priority pills; the
list selector (in the list's color); the repeat selector; and a tags input with tag suggestions that
completes the tag under the cursor.

#### Scenario: Next Monday
- **GIVEN** today is Monday 2026-12-07
- **WHEN** the user picks "Next Monday"
- **THEN** the due date is 2026-12-14

### Requirement: Date presets and inputs

A preset SHALL be shown as selected only while no start date is set. Choosing "No date" SHALL also clear the start date; setting a start date with no due date SHALL
set the due date to it. Presets and priority pills SHALL be keyboard-navigable like in the detail
drawer.

#### Scenario: Range badge
- **WHEN** the user sets the start date 2026-12-08 and the due date 2026-12-10
- **THEN** the dialog shows "3 days"

### Requirement: Presets from the context

The dialog SHALL be preset with the date, time, repeat rule, priority, list and tag given by where it
was opened (see main-view "Context defaults for new tasks"). If the given list does not exist, the
first list SHALL be selected. After a task is created, its list SHALL be remembered as the default
for the next dialog opened from the view.

#### Scenario: From a day card
- **WHEN** the user clicks `+` on the card of 2026-12-09 in "My week"
- **THEN** the due date is preset to 2026-12-09

### Requirement: Creating the task

"Create task" SHALL add the task with the entered values (parsed values from the title taking
precedence; tags from the tags input split at whitespace and commas, including `，`, with leading `#`
removed; empty note lines dropped), show a notice "Added to <list>" and close the dialog. An empty
title SHALL keep the dialog open and focus the title.

#### Scenario: Create with tags
- **WHEN** the user enters the title `Plan trip` and the tags `#travel, family`
- **THEN** `- [ ] Plan trip #travel #family` is appended to the selected list

### Requirement: Create as done

"Create as done" SHALL add the task as completed, dated with the chosen due date or today, and with
that date as completion date, for logging work already done.

#### Scenario: Backfill today
- **GIVEN** today is 2026-12-05 and no date is chosen
- **WHEN** the user clicks "Create as done" for `Called the bank`
- **THEN** `- [x] Called the bank 📅 2026-12-05 ✅ 2026-12-05` is added

### Requirement: Keyboard submission

Enter in a single-line input (without Shift or Alt) or Ctrl/Cmd+Enter anywhere in the dialog SHALL
create the task; Ctrl/Cmd+Shift+Enter SHALL create it as done. Enter SHALL NOT submit while it picks
a tag suggestion. Escape in the title SHALL close the dialog. A second submission while one is in
progress SHALL be ignored.

#### Scenario: Pick a suggestion with Enter
- **GIVEN** the tag suggestions are open
- **WHEN** the user presses Enter
- **THEN** the highlighted tag is inserted and the dialog stays open
