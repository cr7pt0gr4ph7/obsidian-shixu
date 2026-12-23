## MODIFIED Requirements

### Requirement: Clipboard text of tasks

The text the plugin puts on the clipboard SHALL be the tasks as lines of a list file (see
task-file-format "Writing task lines"), written with the current settings for field names, emoji
shorthands and the date emoji: one line per task in the order shown, each followed by its note lines
and its subtasks, indented per level as chosen in "Subtask indentation", with the copied tasks themselves not indented.
The lines SHALL NOT contain the block id, `[postponed::N]`, `[order::N]` and the `➕` created date.
The completion state and the `✅` or `❌` date SHALL be kept. The text SHALL be the same for a cut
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
