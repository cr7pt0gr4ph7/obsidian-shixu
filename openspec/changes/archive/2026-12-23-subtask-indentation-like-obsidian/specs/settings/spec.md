## MODIFIED Requirements

### Requirement: Markdown format settings

The section SHALL also have "Use emoji shorthands", "Space after date emojis", the
"Date emoji" ("📅 Due date" or "⏳ Scheduled date") and "Subtask indentation" ("Like Obsidian",
"2 spaces", "4 spaces" or "1 tab"; see task-file-format "Subtask indentation"). Changing these SHALL NOT rewrite files; changing the
first three SHALL re-read the lists. The section SHALL end with "Set creation date on new tasks" (off by default; see
task-file-format "Created date").

#### Scenario: Switch the date emoji
- **WHEN** the user picks "⏳ Scheduled date"
- **THEN** tasks are shown unchanged and a list is written with `⏳` the next time it is saved

#### Scenario: Format settings offered
- **WHEN** the user opens "Markdown settings"
- **THEN** it offers "Use emoji shorthands", "Space after date emojis", "Date emoji" with "📅 Due date" and "⏳ Scheduled date", and "Subtask indentation" with "Like Obsidian", "2 spaces", "4 spaces" and "1 tab"

#### Scenario: Creation date setting last
- **GIVEN** a new installation
- **WHEN** the user opens "Markdown settings"
- **THEN** its last setting is "Set creation date on new tasks", which is off

#### Scenario: Emoji shorthands do not rewrite files
- **GIVEN** a list file contains `- [ ] a [important::yes]`
- **WHEN** the user turns "Use emoji shorthands" on
- **THEN** the file is unchanged until the list is saved again

#### Scenario: Indentation setting does not rewrite files
- **GIVEN** a list file contains `- [ ] p` and `  - [ ] c`
- **WHEN** the user sets "Subtask indentation" to "4 spaces"
- **THEN** the file is unchanged until the list is saved again, which writes `    - [ ] c`

#### Scenario: Space setting does not rewrite files
- **GIVEN** a list file contains `- [ ] a 📅 2026-12-05`
- **WHEN** the user turns "Space after date emojis" off
- **THEN** the file is unchanged until the list is saved again
