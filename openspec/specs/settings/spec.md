# settings Specification

## Purpose

Defines the plugin's settings tab, how settings are saved, and how initial values are chosen on
first launch so that existing vaults keep their data and new vaults get defaults in the
interface language.

## Requirements

### Requirement: General settings

The settings tab SHALL offer under "General": "Default view" (the section shown when the view opens),
"Task folder", "Memo folder", "Default sort order" ("Priority first", "Date first", "Manual"),
"Auto-postpone overdue tasks" (on by default) and "Set creation date on new tasks" (off by default). Changes SHALL
be saved immediately; a changed sort order SHALL update an open view.

#### Scenario: Change the default view
- **WHEN** the user sets "Default view" to "My week" and reopens the view
- **THEN** "My week" is shown

### Requirement: Folder settings

The folder inputs SHALL suggest existing vault folders while typing and SHALL save only when the
input is left, Enter is pressed or a suggestion is picked, so that no half-typed folder is used. An
empty input SHALL mean the default folder; `/` SHALL mean the vault root. After a change, the lists
SHALL be re-read from the new folder. Folders SHALL only be created when content is written there.

#### Scenario: Move the task folder
- **WHEN** the user types `Projects/Tasks` and leaves the field
- **THEN** the lists are read from `Projects/Tasks` and no folder is created yet

### Requirement: Markdown field settings

Under "Markdown fields" the user SHALL be able to set the names of the important, urgent, postponed
and order fields and the word for "yes" (each description lists the English and Chinese defaults), with
a "Reset to defaults" button that restores the defaults after confirmation.

#### Scenario: Reset field names
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the field names of the interface language are restored

### Requirement: Validating field names

A name SHALL be committed when the
input is left; empty means the default. Names containing `[`, `]`, `::` or a line break, and names
that duplicate another field name (case-insensitive), SHALL be rejected with a notice and the previous
value restored.

#### Scenario: Duplicate field name
- **WHEN** the user sets the urgent field name to `Important`
- **THEN** a notice explains the rule and the urgent field name is restored

### Requirement: Markdown format settings

The section SHALL also have "Use emoji shorthands", "Space after date emojis" and the
"Date emoji" ("📅 Due date" or "⏳ Scheduled date"). Changing these SHALL re-read the lists without
rewriting files.

#### Scenario: Switch the date emoji
- **WHEN** the user picks "⏳ Scheduled date"
- **THEN** tasks are shown unchanged and a list is written with `⏳` the next time it is saved

### Requirement: Quick add settings and help

Under "Quick add parsing" the settings SHALL have one toggle per language (Chinese, English) as
described in quick-add-parsing, and at the end a "Help & quick syntax" section about quick syntax, tag filters,
search, mouse/touch actions and keyboard shortcuts.

#### Scenario: Turn off Chinese
- **WHEN** the user turns off Chinese
- **THEN** new tasks no longer recognize Chinese keywords

### Requirement: View preferences

Layout choices made in the view SHALL be saved as settings: sort mode, "Hide completed" per section
group, the "All" layout, the day span of "My day", list and tag tree display, collapsed sidebar
groups, sidebar width, list order, colors and icons, and pinned lists and tags.

#### Scenario: Preferences survive a restart
- **GIVEN** the user collapsed "Tags" and chose "7 days" in "My day"
- **WHEN** Obsidian restarts
- **THEN** "Tags" is still collapsed and "My day" shows 7 days

### Requirement: Initial values of unsaved settings

A setting has no saved value when the settings file does not exist, cannot be read, or does not
contain that setting. When the plugin starts and "Task folder", "Memo folder", a Markdown field name
or the quick-add languages have no saved value, the plugin SHALL choose an initial value as the
following requirements describe and save it right away. Saved values SHALL NOT be changed, and later changes of Obsidian's language SHALL
NOT change them.

#### Scenario: New English vault
- **GIVEN** Obsidian is in English, there is no settings file and the vault has no Shixu folders
- **WHEN** the plugin starts
- **THEN** the folders `Shixu/Tasks` and `Shixu/Memos`, the English field names and both quick-add
  languages are saved

### Requirement: Initial folders

The initial "Task folder" / "Memo folder" SHALL be `时序/事项` / `时序/备忘录` if that folder exists in
the vault, otherwise the default of the interface language (`Shixu/Tasks` / `Shixu/Memos` in English).

#### Scenario: Existing Chinese task folder
- **GIVEN** there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** "Task folder" is saved as `时序/事项` and the Chinese field names are saved

#### Scenario: Saved folder is kept
- **GIVEN** the settings file contains the task folder `Projects/Tasks` but no memo folder, and
  Obsidian is in English
- **WHEN** the plugin starts
- **THEN** the task folder stays `Projects/Tasks` and the memo folder `Shixu/Memos` is saved

### Requirement: Initial field names

The field names (important, urgent, postponed, order and the word for "yes") SHALL be treated as
unsaved one by one; a saved name that is not a valid field name SHALL count as unsaved. Missing names
SHALL be taken from a built-in set (English or Chinese). If no field name is saved, the plugin SHALL
use the Chinese names if an older installation is detected (the settings file contains any other
setting, or `时序/事项` or `时序/备忘录` exists in the vault), otherwise the names of the interface
language.

#### Scenario: Settings saved before field names existed
- **GIVEN** Obsidian is in English and the settings file contains other settings but no field names
- **WHEN** the plugin starts
- **THEN** the Chinese field names `重要`, `紧急`, `顺延`, `排序` and `是` are saved

### Requirement: Completing partly saved field names

If some field names are saved, missing names SHALL be taken from the built-in set whose word for
"yes" equals the saved one, otherwise (custom word for "yes") from the names of the interface
language. If a name filled in this way equals another field's saved name (case-insensitive), the
other built-in set's name for that field SHALL be used instead.

#### Scenario: Settings saved before the order field
- **GIVEN** the saved field names are `重要`, `紧急`, `顺延`, `是`
- **WHEN** the plugin starts
- **THEN** the order field name `排序` is added and the other names stay unchanged

### Requirement: Initial and saved quick-add languages

The initial quick-add languages SHALL be Chinese and English. Unsupported values in the saved quick-add languages SHALL be dropped. A saved empty list (all
languages turned off) SHALL be kept.

#### Scenario: All languages turned off
- **GIVEN** the user turned off both quick-add languages
- **WHEN** Obsidian restarts
- **THEN** both languages are still off
