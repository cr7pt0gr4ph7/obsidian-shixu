## MODIFIED Requirements

### Requirement: Markdown field settings

"Markdown settings" SHALL start with the entry "Field names", which opens a page of its own in place of
the other settings, the way Obsidian's "Excluded files" does; the page SHALL offer a way back. The
entry SHALL show "Default" while every name is the default, and otherwise how many names are custom.
On the page the user SHALL be able to set the names of the important, urgent, shelved,
postponed and order fields and the word for "yes" under "Task fields" (each description lists the English and Chinese defaults),
and the names of the list icon and list color frontmatter properties under "List properties" (see "List property names"),
with a "Reset to defaults" button that restores the defaults after confirmation.

#### Scenario: Field names link
- **WHEN** the user opens the plugin's settings tab on a new installation
- **THEN** "Markdown settings" starts with "Field names", which shows "Default", and has no inputs for field names

#### Scenario: Custom names on the link
- **GIVEN** the important field name is `prio` and the list color property is `shixu-color`
- **WHEN** the user opens the plugin's settings tab
- **THEN** "Field names" shows "2 custom names"

#### Scenario: Open and leave the field names
- **WHEN** the user clicks "Field names"
- **THEN** only the page "Field names" is shown, with "Task fields" and "List properties"
- **WHEN** the user goes back
- **THEN** the other settings are shown again

#### Scenario: Reset field names
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the field names of the interface language and the property names `icon` and `color` are
  restored

#### Scenario: Field inputs
- **WHEN** the user opens "Field names"
- **THEN** there are inputs for the important, urgent, shelved, postponed days and order fields and the value for yes, each describing its English and Chinese default, e.g. "Default: important (English), 重要 (Chinese)."

#### Scenario: Rename a field
- **WHEN** the user sets the important field name to `prio` and leaves the input
- **THEN** important tasks are written as `[prio::yes]` the next time their list is saved

#### Scenario: Cancel the reset
- **GIVEN** the important field name is `prio`
- **WHEN** the user clicks "Reset to defaults" and cancels the confirmation
- **THEN** the important field name stays `prio`

### Requirement: Markdown format settings

The section SHALL also have "Use emoji shorthands", "Space after date emojis", the
"Date emoji" ("📅 Due date" or "⏳ Scheduled date") and "Subtask indentation" ("2 spaces", "4 spaces" or
"1 tab"; see task-file-format "Subtask indentation"). Changing these SHALL NOT rewrite files; changing the
first three SHALL re-read the lists. The section SHALL end with "Set creation date on new tasks" (off by default; see
task-file-format "Created date").

#### Scenario: Switch the date emoji
- **WHEN** the user picks "⏳ Scheduled date"
- **THEN** tasks are shown unchanged and a list is written with `⏳` the next time it is saved

#### Scenario: Format settings offered
- **WHEN** the user opens "Markdown settings"
- **THEN** it offers "Use emoji shorthands", "Space after date emojis", "Date emoji" with "📅 Due date" and "⏳ Scheduled date", and "Subtask indentation" with "2 spaces", "4 spaces" and "1 tab"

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
