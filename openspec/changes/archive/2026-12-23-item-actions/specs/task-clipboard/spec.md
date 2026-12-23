## MODIFIED Requirements

### Requirement: Clipboard text of tasks

The text the plugin puts on the clipboard SHALL be the tasks as lines of a list file (see
task-file-format "Writing task lines"), written with the current settings for field names, emoji
shorthands and the date emoji: one line per task in the order shown, each followed by its note lines
and its subtasks, indented by two spaces per level, with the copied tasks themselves not indented.
The lines SHALL NOT contain the block id, `[postponed::N]`, `[order::N]` and the `➕` created date.
The completion state, the `✅` or `❌` date and every other field, spent time included, SHALL be kept. The text SHALL be the same for a cut
and a copy.

#### Scenario: Note and subtasks
- **GIVEN** a task `p` with the note line `n` and the subtask `c`
- **WHEN** the user copies `p`
- **THEN** the clipboard holds the lines `- [ ] p`, `  > n` and `  - [ ] c`

#### Scenario: Fields left out
- **GIVEN** the task `- [ ] Pay rent #home ➕ 2026-12-01 📅 2026-12-07 🔁 every month [important::yes] [postponed::2] [order::3] ^rent`
- **WHEN** the user copies it
- **THEN** the clipboard holds `- [ ] Pay rent #home 📅 2026-12-07 🔁 every month [important::yes]`

#### Scenario: Completed task
- **GIVEN** the task `- [x] Send invoice ✅ 2026-12-05`
- **WHEN** the user copies it
- **THEN** the clipboard holds `- [x] Send invoice ✅ 2026-12-05`

#### Scenario: Pasted into a note
- **GIVEN** the user copied the task `- [ ] Call Ana 📅 2026-12-20`
- **WHEN** the user pastes into a note in the Markdown editor
- **THEN** the note contains the line `- [ ] Call Ana 📅 2026-12-20`

#### Scenario: Order shown
- **GIVEN** batch mode is on, the card shows a above b, and the user selected b first and then a
- **WHEN** the user copies
- **THEN** the clipboard holds the line of a before the line of b

### Requirement: Pasting copied tasks

When no cut is pending and the clipboard holds task lines (see "Pasting task lines from outside"),
a paste SHALL create one new task per top-level line at the paste target, with the title, tags,
dates, time, repeat rule, priority, shelved marker, completion, estimate, spent time, note lines and
subtasks of the lines. Each new task SHALL get today as its created date when the setting "Set created date" is on
and its line has none. The paste SHALL be one undo step and SHALL show a notice with the number,
e.g. "Pasted 2 tasks". Outside batch mode the last pasted task SHALL become the selected task and
be scrolled into view; a paste in batch mode SHALL end batch mode.

#### Scenario: Duplicate in place
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b and a is selected
- **WHEN** the user presses Ctrl+C and then Ctrl+V
- **THEN** `Home.md` lists a, a, b and the second a is selected

#### Scenario: What a copy drops
- **GIVEN** today is 2026-12-18, "Set created date" is on and the task `- [ ] Pay rent ➕ 2026-12-01 📅 2026-12-07 [postponed::2] ^rent`
- **WHEN** the user copies it and pastes it after itself
- **THEN** the new line is `- [ ] Pay rent ➕ 2026-12-18 📅 2026-12-07` and the original line is unchanged

#### Scenario: Copy keeps the time spent
- **GIVEN** the task `- [ ] Report [estimate::2h] [spent::1h]`
- **WHEN** the user copies it and pastes it after itself
- **THEN** the new line is `- [ ] Report [estimate::2h] [spent::1h]`

#### Scenario: Completed task stays completed
- **GIVEN** the user copied `- [x] Send invoice ✅ 2026-12-05`
- **WHEN** the user pastes it into the list `Home`
- **THEN** `Home.md` gets the line `- [x] Send invoice ✅ 2026-12-05`

#### Scenario: Undo a paste
- **GIVEN** the user pasted three copied tasks
- **WHEN** the user undoes once
- **THEN** all three are removed

#### Scenario: Paste several times
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, and the user copied the task x of another list and selected a
- **WHEN** the user presses Ctrl+V twice
- **THEN** `Home.md` lists a, x, x
