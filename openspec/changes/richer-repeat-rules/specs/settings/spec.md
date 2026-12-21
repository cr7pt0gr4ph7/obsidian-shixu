## MODIFIED Requirements

### Requirement: Markdown field settings

"Markdown fields" SHALL start with the entry "Field names", which opens a page of its own in place of
the other settings, the way Obsidian's "Excluded files" does; the page SHALL offer a way back. The
entry SHALL show "Default" while every name is the default, and otherwise how many names are custom.
On the page the user SHALL be able to set the names of the important, urgent, shelved,
postponed, order, repeat-until, repeat-left and skipped fields and the word for "yes" under "Task fields" (each description lists the English and Chinese defaults),
and the names of the list icon and list color frontmatter properties under "List properties" (see "List property names"),
with a "Reset to defaults" button that restores the defaults after confirmation.

#### Scenario: Field names link
- **WHEN** the user opens the plugin's settings tab on a new installation
- **THEN** "Markdown fields" starts with "Field names", which shows "Default", and has no inputs for field names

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
- **THEN** there are inputs for the important, urgent, shelved, postponed days, order, repeat until, occurrences left and skipped fields and the value for yes, each describing its English and Chinese default, e.g. "Default: important (English), 重要 (Chinese)."

#### Scenario: Rename a field
- **WHEN** the user sets the important field name to `prio` and leaves the input
- **THEN** important tasks are written as `[prio::yes]` the next time their list is saved

#### Scenario: Cancel the reset
- **GIVEN** the important field name is `prio`
- **WHEN** the user clicks "Reset to defaults" and cancels the confirmation
- **THEN** the important field name stays `prio`

#### Scenario: Repeat field inputs
- **WHEN** the user opens "Field names"
- **THEN** the input for the occurrences left field says "Default: repeatLeft (English), 剩余次数 (Chinese)."

### Requirement: Initial field names

The field names (important, urgent, shelved, postponed, order, repeat-until, repeat-left, skipped
and the word for "yes") SHALL be treated as
unsaved one by one; a saved name that is not a valid field name SHALL count as unsaved. Missing names
SHALL be taken from a built-in set (English or Chinese). If no field name is saved, the plugin SHALL
use the Chinese names if an older installation is detected (the settings file contains any other
setting, or `时序/事项` or `时序/备忘录` exists in the vault), otherwise the names of the interface
language.

#### Scenario: Settings saved before field names existed
- **GIVEN** Obsidian is in English and the settings file contains other settings but no field names
- **WHEN** the plugin starts
- **THEN** the Chinese field names `重要`, `紧急`, `搁置`, `顺延`, `排序`, `重复截止`, `剩余次数`, `跳过` and `是` are saved

#### Scenario: New vault uses the interface language
- **GIVEN** Obsidian is in English, there is no settings file and no `时序/事项` or `时序/备忘录` folder
- **WHEN** the plugin starts
- **THEN** the field names `important`, `urgent`, `shelved`, `postponed`, `order`, `repeatUntil`, `repeatLeft`, `skipped` and `yes` are saved

#### Scenario: Older installation detected by folder
- **GIVEN** Obsidian is in English, there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** the Chinese field names are saved

#### Scenario: Invalid saved name counts as unsaved
- **GIVEN** the saved field names are `important`, `urgent`, `shelved`, `postponed`, `order`, `repeatUntil`, `repeatLeft`, `skipped` and `yes`, but the order name is saved as `po[s`
- **WHEN** the plugin starts
- **THEN** the order field name is saved as `order` and the other names stay unchanged

#### Scenario: Settings saved before the repeat fields
- **GIVEN** the saved field names are `重要`, `紧急`, `搁置`, `顺延`, `排序` and `是`
- **WHEN** the plugin starts
- **THEN** the field names `重复截止`, `剩余次数` and `跳过` are added and the other names stay unchanged
