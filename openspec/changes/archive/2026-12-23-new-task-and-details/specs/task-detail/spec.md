## ADDED Requirements

### Requirement: Tab stays in the details

While the detail drawer or the details dialog is open, Tab SHALL move the focus only among its controls:
from the last one to the first, and with Shift from the first to the last. If the focus is on the board
behind the drawer or nowhere, Tab SHALL move it to the drawer's first control and Shift+Tab to its last. In
a popover opened from the details, such as "Complete with note", Tab SHALL go round inside the popover.
Suggestion lists and Escape SHALL work as before. A closed drawer SHALL NOT change what Tab does.

#### Scenario: Tab on the last control
- **GIVEN** the focus is on "Delete", the last button of the drawer
- **WHEN** the user presses Tab, then Shift+Tab
- **THEN** the focus moves to the drawer's first control, then back to "Delete"

#### Scenario: Tab after clicking a row
- **GIVEN** the user opened the drawer by clicking a row
- **WHEN** the user presses Tab
- **THEN** the focus is on the drawer's first control, not in the board or the sidebar

#### Scenario: Tab in the details dialog
- **GIVEN** the details dialog is open and the focus is on "Delete"
- **WHEN** the user presses Tab
- **THEN** the focus moves to the first control of the details

#### Scenario: Suggestions and Escape
- **GIVEN** the focus is in the tag input with its suggestions open
- **WHEN** the user presses Escape twice
- **THEN** the suggestions close, then the field loses the focus, and Tab moves to the drawer's first control

#### Scenario: Tab without the drawer
- **GIVEN** the drawer was closed
- **WHEN** the user presses Tab
- **THEN** the focus moves as if there were no drawer

## MODIFIED Requirements

### Requirement: Dates, time and repeat

The drawer SHALL have inputs for start date ("Start date (optional, for multi-day)"), date, time
and a repeat selector, and show "N days" for multi-day tasks.

#### Scenario: Start date on an undated task
- **WHEN** the user sets the start date 2026-12-08 on a task without a date
- **THEN** the task is saved with `🛫 2026-12-08 📅 2026-12-08`

#### Scenario: Inputs
- **WHEN** a task is opened in the drawer
- **THEN** it shows the inputs "Start date (optional, for multi-day)", date and time, and the repeat selector

#### Scenario: Range badge
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **WHEN** it is opened in the drawer
- **THEN** "3 days" is shown

### Requirement: Saving date and time inputs

Date and time inputs SHALL be saved
when the input is left (or immediately when changed without keyboard focus, e.g. by a picker), so
that typing a date segment by segment never saves a partial date. Setting a start date on a task
without a date SHALL also set its date to the start date. Changing the repeat selector SHALL save
immediately.

#### Scenario: Typing a date
- **WHEN** the user types a date digit by digit and then presses Tab
- **THEN** only the complete date is saved, once

#### Scenario: Picker saves immediately
- **WHEN** the user picks 2026-12-20 in the date picker of the date
- **THEN** the date is saved without leaving the input

#### Scenario: Start date sets the date
- **GIVEN** a task without a date
- **WHEN** the user sets the start date 2026-12-08 and leaves the input
- **THEN** the task is saved with the start date and the date 2026-12-08

#### Scenario: Repeat saves immediately
- **WHEN** the user picks "Weekly" in the repeat selector
- **THEN** the task is saved with `🔁 every week`

#### Scenario: Time saved when leaving
- **WHEN** the user types `0930` in the time input and presses Tab
- **THEN** the task is saved with `⏰ 09:30`

### Requirement: Quick date buttons

For an open task the drawer SHALL offer the date buttons chosen in the settings (see settings "Date chip
settings") of "Today", "Tomorrow", "In 2 days", "Weekend" (the coming Saturday, or today on a Saturday),
"Next Monday" (the coming Monday, 1–7 days ahead), "Next week" (+7 days), "Next month" (same day next
month, clamped to its last day) and — if the task has a date or start date — "Clear" (removes both). By
default all but "In 2 days" and "Next Monday" SHALL be shown. They SHALL
reschedule like the task menu. The buttons SHALL form one Tab stop, navigable with the arrow keys,
Home and End.

#### Scenario: Weekend on a Saturday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user clicks "Weekend"
- **THEN** the task's date becomes 2026-12-05

#### Scenario: Weekend on a Sunday
- **GIVEN** today is Sunday 2026-12-06
- **WHEN** the user clicks "Weekend"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Clear dates
- **WHEN** the user clicks "Clear" on a multi-day task
- **THEN** its start date and date are removed

#### Scenario: Reschedule buttons
- **GIVEN** today is Wednesday 2026-12-09 and an open task
- **WHEN** the user clicks "Today", "Tomorrow", "Weekend", "Next week" or "Next month"
- **THEN** the task's date becomes 2026-12-09, 2026-12-10, 2026-12-12, 2026-12-16 or 2027-01-09, respectively

#### Scenario: Next month at the month end
- **GIVEN** today is 2027-01-31
- **WHEN** the user clicks "Next month"
- **THEN** the task's date becomes 2027-02-28

#### Scenario: No Clear without a date
- **GIVEN** an open task without a date or start date
- **THEN** the quick date buttons do not include "Clear"

#### Scenario: Not for completed tasks
- **GIVEN** a completed task
- **WHEN** it is opened in the drawer
- **THEN** no quick date buttons are shown

#### Scenario: Reschedule like the task menu
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **WHEN** the user clicks "Tomorrow" on 2026-12-09
- **THEN** the task is rescheduled exactly as "Tomorrow" in the task menu would

#### Scenario: One Tab stop
- **GIVEN** the "Today" button has focus
- **WHEN** the user presses `→`, then End, then Home
- **THEN** the focus moves to "Tomorrow", then to the last button, then back to "Today"
- **WHEN** the user presses Tab
- **THEN** the focus leaves the quick date buttons

### Requirement: Keyboard saving

Enter in the title or in a single-line text, date or time input (except the subtask, tag and list
inputs)
SHALL save and close the drawer. Ctrl/Cmd+Enter anywhere in the drawer SHALL save and close it, and
Ctrl/Cmd+Shift+Enter SHALL save, complete the task and close it, also while the tag or list
suggestions are open and although Obsidian binds Ctrl/Cmd+Enter to a command.

#### Scenario: Save and complete
- **WHEN** the user edits the title and presses Ctrl+Shift+Enter
- **THEN** the title is saved, the task is completed and the drawer closes

#### Scenario: Enter in the title
- **WHEN** the user edits the title and presses Enter
- **THEN** the title is saved and the drawer closes

#### Scenario: Enter in a date input
- **WHEN** the user types a date and presses Enter
- **THEN** the date is saved and the drawer closes

#### Scenario: Enter in the subtask input
- **WHEN** the user types a subtask and presses Enter
- **THEN** the subtask is added and the drawer stays open

#### Scenario: Ctrl+Enter in the note
- **WHEN** the user types in the note and presses Ctrl+Enter (Cmd+Enter on macOS)
- **THEN** the note is saved and the drawer closes, and Obsidian's command for Ctrl+Enter does not run

#### Scenario: Ctrl+Shift+Enter with suggestions open
- **GIVEN** the tag suggestions are open
- **WHEN** the user presses Ctrl+Shift+Enter
- **THEN** pending edits are saved, the task is completed and the drawer closes
