# task-detail Specification

## Purpose

Defines the detail drawer that opens for a selected task: editing every attribute of the task,
its subtasks and its note, saving behavior, keyboard handling and the footer actions.

## Requirements

### Requirement: Opening and closing

Selecting a task (clicking its row, "Edit details", `↑`/`↓`) SHALL open the detail drawer over the
board, without narrowing it, on every section except "Memos" and "Statistics" and not in batch mode.
The drawer SHALL close with its close button, a click on the backdrop, Escape, the mobile "Back"
button or a swipe to the right on touch devices, saving pending edits first. If the task no longer
exists, the drawer SHALL close.

#### Scenario: Close with the backdrop
- **GIVEN** the user typed in the note
- **WHEN** the user clicks next to the drawer
- **THEN** the note is saved and the drawer closes

### Requirement: List selector

The drawer's top left SHALL show the task's list as a pill in the list's color with its icon;
choosing another list SHALL move the task there (saving pending edits first), keep it open in the
drawer and show a notice.

#### Scenario: Move from the drawer
- **WHEN** the user picks `Home` in the list pill
- **THEN** the task moves to `Home` and stays open in the drawer

### Requirement: Title and note

The title SHALL be edited in a growing text area that does not accept line breaks (pasted line
breaks become spaces); it SHALL be saved when leaving it, and an empty title SHALL be reverted. The
note SHALL be edited in a growing text area and saved 600 ms after typing stops and when leaving it;
each non-empty line SHALL become one note line.

#### Scenario: Note lines
- **WHEN** the user types `first`, an empty line and `second` in the note
- **THEN** the task is saved with the note lines `first` and `second`

### Requirement: Subtasks in the drawer

The drawer SHALL list the task's subtasks (open first, completed ones behind a "Completed subtasks
(n)" toggle) with a checkbox (complete/reopen), an editable title (saved when leaving; empty reverts)
and a `×` button (delete). An input at the end SHALL add a subtask on Enter, with quick-add parsing,
and keep focus for the next one. A count `done/total` SHALL be shown in the heading.

#### Scenario: Add several subtasks
- **WHEN** the user types `Buy paint`, presses Enter, types `Paint wall` and presses Enter
- **THEN** both subtasks are added and the input still has focus

### Requirement: Dates, time and repeat

The drawer SHALL have inputs for start date ("Start date (optional, for multi-day)"), due date, time
and a repeat selector, and show "N days" for multi-day tasks.

#### Scenario: Start date on an undated task
- **WHEN** the user sets the start date 2026-12-08 on a task without a date
- **THEN** the task is saved with `🛫 2026-12-08 📅 2026-12-08`

### Requirement: Saving date and time inputs

Date and time inputs SHALL be saved
when the input is left (or immediately when changed without keyboard focus, e.g. by a picker), so
that typing a date segment by segment never saves a partial date. Setting a start date on a task
without a date SHALL also set its date to the start date. Changing the repeat selector SHALL save
immediately.

#### Scenario: Typing a date
- **WHEN** the user types a due date digit by digit and then presses Tab
- **THEN** only the complete date is saved, once

### Requirement: Quick date buttons

For an open task the drawer SHALL offer "Today", "Tomorrow", "Weekend" (the coming Saturday),
"Next week" (+7 days), "Next month" (same day next month, clamped to its last day) and — if the task
has a date or start date — "Clear" (removes both). They SHALL reschedule like the task menu. The
buttons SHALL form one Tab stop, navigable with the arrow keys, Home and End.

#### Scenario: Clear dates
- **WHEN** the user clicks "Clear" on a multi-day task
- **THEN** its start date and date are removed

### Requirement: Priority and postponed badge

The drawer SHALL show four priority pills, "Important & urgent", "Important", "Urgent" and
"Normal", with the current one selected; choosing one SHALL save it. The pills SHALL form a radio
group navigable with the arrow keys, Home, End and the number keys (1–4; 0 selects "Normal"). If the
task was postponed, a "Postponed N days" badge SHALL be shown.

#### Scenario: Keyboard choice
- **GIVEN** a priority pill has focus
- **WHEN** the user presses `2`
- **THEN** the task becomes important and not urgent

### Requirement: Tags in the drawer

The drawer SHALL show the task's tags as pills with a `×` to remove them and an input to add a tag:
Enter adds the typed tag (leading `#` and whitespace removed); an invalid tag (e.g. purely numeric or
with punctuation) SHALL show a notice and not be added; a tag the task already has SHALL be ignored.

#### Scenario: Invalid tag
- **WHEN** the user enters `123` as a tag
- **THEN** a notice says the tag is invalid and no tag is added

### Requirement: Tag suggestions

While typing, existing tags SHALL be suggested (prefix matches first, then other matches, at most 20,
without the task's tags; a lone `#` lists all); picking a suggestion SHALL add it. While the
suggestion list is open, Enter and Escape SHALL act on the list only.

#### Scenario: Suggest by prefix
- **GIVEN** the tags `work`, `homework` and `walk` exist
- **WHEN** the user types `w` in the tag input
- **THEN** `work` and `walk` are suggested before `homework`

### Requirement: Keyboard saving

Enter in the title or in a single-line text, date or time input (except the subtask and tag inputs)
SHALL save and close the drawer. Ctrl/Cmd+Enter anywhere in the drawer SHALL save and close it, and
Ctrl/Cmd+Shift+Enter SHALL save, complete the task and close it, also while the tag suggestions are
open and although Obsidian binds Ctrl/Cmd+Enter to a command.

#### Scenario: Save and complete
- **WHEN** the user edits the title and presses Ctrl+Shift+Enter
- **THEN** the title is saved, the task is completed and the drawer closes

### Requirement: Drawer footer

The drawer footer, always visible, SHALL have "Complete" (or "Reopen"), "Failed" (open tasks only),
"Open file" (saves, then opens the task's line in its list file) and "Delete" (removes the task
without confirmation and closes the drawer).

#### Scenario: Mark failed
- **WHEN** the user clicks "Failed"
- **THEN** the task is saved as `[-]` with today's date and the footer shows "Reopen"
