## ADDED Requirements

### Requirement: Day planning settings

The settings tab SHALL offer, in a section "Day planning" after "General": "Working hours" (one or
more periods `HH:MM-HH:MM` separated by commas, default `09:00-12:30, 14:00-18:00`), "Default task
length" (minutes, 5 to 240, default 30) and "Break between tasks" (minutes, 0 to 60, default 10).
A value SHALL be committed when its input is left. Working hours that are not periods of this form,
or whose periods end before they start or overlap, and numbers outside their range, SHALL be
rejected with a notice and the previous value restored; empty SHALL mean the default. Changing
these settings SHALL NOT change any list file.

#### Scenario: Day planning section
- **WHEN** the user opens the plugin's settings tab on a new installation
- **THEN** "Day planning" follows "General" and offers "Working hours" with `09:00-12:30, 14:00-18:00`, "Default task length" with 30 and "Break between tasks" with 10

#### Scenario: Change the working hours
- **WHEN** the user sets "Working hours" to `8:00-16:00` and leaves the input
- **THEN** the setting is saved as `08:00-16:00` and the next "Fit my day" proposes times between 08:00 and 16:00

#### Scenario: Invalid working hours
- **GIVEN** "Working hours" is `09:00-12:30, 14:00-18:00`
- **WHEN** the user enters `9-25` or `14:00-12:00` or `09:00-13:00, 12:00-18:00` and leaves the input
- **THEN** a notice explains the format and the setting stays `09:00-12:30, 14:00-18:00`

#### Scenario: Empty means default
- **WHEN** the user clears "Working hours" and leaves the input
- **THEN** the setting is `09:00-12:30, 14:00-18:00`

#### Scenario: Length out of range
- **GIVEN** "Default task length" is 30
- **WHEN** the user enters `0` and leaves the input
- **THEN** a notice names the range and the setting stays 30

#### Scenario: No break
- **GIVEN** "Break between tasks" is 0 and a free working day from 09:00
- **WHEN** two 30-minute tasks are proposed
- **THEN** they are proposed for 09:00–09:30 and 09:30–10:00

#### Scenario: Settings do not touch files
- **GIVEN** the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user changes "Working hours" to `13:00-17:00`
- **THEN** the line is unchanged

## MODIFIED Requirements

### Requirement: Markdown field settings

"Markdown fields" SHALL start with the entry "Field names", which opens a page of its own in place of
the other settings, the way Obsidian's "Excluded files" does; the page SHALL offer a way back. The
entry SHALL show "Default" while every name is the default, and otherwise how many names are custom.
On the page the user SHALL be able to set the names of the important, urgent, shelved,
proposed, postponed and order fields and the word for "yes" under "Task fields" (each description lists the English and Chinese defaults),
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
- **THEN** there are inputs for the important, urgent, shelved, proposed time, postponed days and order fields and the value for yes, each describing its English and Chinese default, e.g. "Default: important (English), 重要 (Chinese)."

#### Scenario: Rename a field
- **WHEN** the user sets the important field name to `prio` and leaves the input
- **THEN** important tasks are written as `[prio::yes]` the next time their list is saved

#### Scenario: Cancel the reset
- **GIVEN** the important field name is `prio`
- **WHEN** the user clicks "Reset to defaults" and cancels the confirmation
- **THEN** the important field name stays `prio`

### Requirement: Initial field names

The field names (important, urgent, shelved, proposed, postponed, order and the word for "yes") SHALL be treated as
unsaved one by one; a saved name that is not a valid field name SHALL count as unsaved. Missing names
SHALL be taken from a built-in set (English or Chinese). If no field name is saved, the plugin SHALL
use the Chinese names if an older installation is detected (the settings file contains any other
setting, or `时序/事项` or `时序/备忘录` exists in the vault), otherwise the names of the interface
language.

#### Scenario: Settings saved before field names existed
- **GIVEN** Obsidian is in English and the settings file contains other settings but no field names
- **WHEN** the plugin starts
- **THEN** the Chinese field names `重要`, `紧急`, `搁置`, `建议`, `顺延`, `排序` and `是` are saved

#### Scenario: New vault uses the interface language
- **GIVEN** Obsidian is in English, there is no settings file and no `时序/事项` or `时序/备忘录` folder
- **WHEN** the plugin starts
- **THEN** the field names `important`, `urgent`, `shelved`, `proposed`, `postponed`, `order` and `yes` are saved

#### Scenario: Older installation detected by folder
- **GIVEN** Obsidian is in English, there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** the Chinese field names are saved

#### Scenario: Invalid saved name counts as unsaved
- **GIVEN** the saved field names are `important`, `urgent`, `shelved`, `proposed`, `postponed`, `order` and `yes`, but the order name is saved as `po[s`
- **WHEN** the plugin starts
- **THEN** the order field name is saved as `order` and the other names stay unchanged

### Requirement: Completing partly saved field names

If some field names are saved, missing names SHALL be taken from the built-in set whose word for
"yes" equals the saved one, otherwise (custom word for "yes") from the names of the interface
language. If a name filled in this way equals another field's saved name (case-insensitive), the
other built-in set's name for that field SHALL be used instead.

#### Scenario: Settings saved before the order field
- **GIVEN** the saved field names are `重要`, `紧急`, `顺延`, `是`
- **WHEN** the plugin starts
- **THEN** the order field name `排序` is added and the other names stay unchanged

#### Scenario: Settings saved before the shelved field
- **GIVEN** the saved field names are `important`, `urgent`, `postponed`, `order` and `yes`
- **WHEN** the plugin starts
- **THEN** the shelved field name `shelved` is added and the other names stay unchanged

#### Scenario: English names completed
- **GIVEN** the saved field names are `important`, `urgent`, `postponed`, `yes`
- **WHEN** the plugin starts
- **THEN** the order field name `order` is added

#### Scenario: Custom word for yes
- **GIVEN** Obsidian is in English and the saved field names are `prio`, `rush`, `delay` and the word for "yes" `y`
- **WHEN** the plugin starts
- **THEN** the order field name `order` is added

#### Scenario: Filled-in name already taken
- **GIVEN** Obsidian is in English and the saved field names are `order` for important, `rush` for urgent, `delay` for postponed and `y` for "yes"
- **WHEN** the plugin starts
- **THEN** the order field name `排序` is added, because `order` is already used

#### Scenario: Settings saved before the proposed field
- **GIVEN** the saved field names are `重要`, `紧急`, `搁置`, `顺延`, `排序` and `是`
- **WHEN** the plugin starts
- **THEN** the proposed field name `建议` is added and the other names stay unchanged
