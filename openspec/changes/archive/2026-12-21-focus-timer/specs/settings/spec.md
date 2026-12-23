## ADDED Requirements

### Requirement: Focus settings

The settings tab SHALL have a group "Focus", after "Markdown settings", with: "Default mode" ("Countdown" or "Stopwatch",
initially "Countdown"); "Focus length" (minutes, 1 to 180, initially 25); "Short break" (1 to 60,
initially 5); "Long break" (1 to 120, initially 15); "Long break after" (sessions, 2 to 12, initially
4); "Start breaks automatically" (initially on); "Sound" (initially on); "System notification"
(initially on; shown on desktop only); "Show timer in status bar" (initially on; shown on desktop
only); and "Focus log file". A number outside its range SHALL be rejected with a notice and the
previous value restored. Changes SHALL apply to the next session or break, not to a running one, and
SHALL rewrite no file.

#### Scenario: Change the focus length
- **GIVEN** a countdown of 25 minutes is running
- **WHEN** the user sets "Focus length" to 50
- **THEN** the running countdown is unchanged and the next one starts at 50:00

#### Scenario: Value out of range
- **WHEN** the user sets "Focus length" to 0 and leaves the input
- **THEN** a notice names the range and the value is 25 again

#### Scenario: Estimates keep their meaning
- **GIVEN** a list file contains `- [ ] a [estimate::1h15m]`, entered as `3 pomodoros`
- **WHEN** the user sets "Focus length" to 50
- **THEN** the file is unchanged and the estimate is still 1h15m

#### Scenario: Desktop-only settings
- **WHEN** the user opens the settings on a phone
- **THEN** "Focus" has no "System notification" and no "Show timer in status bar"

### Requirement: Focus log file setting

"Focus log file" SHALL be the vault path of the focus log, committed when the input is left. Its
initial value SHALL be chosen and saved on first launch like the folders: `时序/专注记录.md` where
the older Chinese folder `时序/事项` is used, otherwise the default of the interface language
(`Projects/Focus log.md` in English, `Quiet Tasks/专注记录.md` in Chinese). A path SHALL be cleaned like a list
name, get `.md` if it has no extension, and an empty input SHALL restore the initial value. Changing
it SHALL NOT move or rewrite the old file; statistics SHALL read only the file set.

#### Scenario: New vault
- **GIVEN** Obsidian is in English and the plugin is started for the first time in a new vault
- **THEN** "Focus log file" is `Projects/Focus log.md` and the file does not exist yet

#### Scenario: Older installation
- **GIVEN** the task folder was initially set to `时序/事项`
- **THEN** "Focus log file" is `时序/专注记录.md`

#### Scenario: Change the path
- **GIVEN** `Projects/Focus log.md` holds three sessions
- **WHEN** the user sets "Focus log file" to `Journal/Focus`
- **THEN** the setting is `Journal/Focus.md`, `Projects/Focus log.md` is unchanged, and "Statistics" counts no session until one is recorded

## MODIFIED Requirements

### Requirement: Markdown field settings

"Markdown settings" SHALL start with the entry "Field names", which opens a page of its own in place of
the other settings, the way Obsidian's "Excluded files" does; the page SHALL offer a way back. The
entry SHALL show "Default" while every name is the default, and otherwise how many names are custom.
On the page the user SHALL be able to set the names of the important, urgent, shelved,
postponed, order, estimate and spent fields and the word for "yes" under "Task fields" (each description lists the English and Chinese defaults),
and the names of the list icon, list color, list default date and list default tags frontmatter
properties under "List properties" (see "List property names"),
with a "Reset to defaults" button that restores the defaults after confirmation.

#### Scenario: Field names link
- **WHEN** the user opens the plugin's settings tab on a new installation
- **THEN** "Markdown settings" starts with "Field names", which shows "Default", and has no inputs for field names

#### Scenario: Custom names on the link
- **GIVEN** the important field name is `prio` and the list color property is `qx-color`
- **WHEN** the user opens the plugin's settings tab
- **THEN** "Field names" shows "2 custom names"

#### Scenario: Open and leave the field names
- **WHEN** the user clicks "Field names"
- **THEN** only the page "Field names" is shown, with "Task fields" and "List properties"
- **WHEN** the user goes back
- **THEN** the other settings are shown again

#### Scenario: Reset field names
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the field names of the interface language and the property names `icon`, `color`,
  `default-date` and `default-tags` are restored

#### Scenario: Field inputs
- **WHEN** the user opens "Field names"
- **THEN** there are inputs for the important, urgent, shelved, postponed days, order, estimate and spent fields and the value for yes, each describing its English and Chinese default, e.g. "Default: important (English), 重要 (Chinese)."

#### Scenario: Rename a field
- **WHEN** the user sets the important field name to `prio` and leaves the input
- **THEN** important tasks are written as `[prio::yes]` the next time their list is saved

#### Scenario: Cancel the reset
- **GIVEN** the important field name is `prio`
- **WHEN** the user clicks "Reset to defaults" and cancels the confirmation
- **THEN** the important field name stays `prio`

#### Scenario: List property inputs
- **WHEN** the user opens "Field names"
- **THEN** "List properties" has inputs for the list icon, list color, list default date and list
  default tags property names, and the description of the default date property lists the values
  `today`, `tomorrow`, `in N days` and the weekday names

#### Scenario: Rename the spent field
- **WHEN** the user sets the spent field name to `used` and leaves the input
- **THEN** spent time is written as `[used::25m]` the next time a task's list is saved

### Requirement: Initial field names

The field names (important, urgent, shelved, postponed, order, estimate, spent and the word for "yes") SHALL be treated as
unsaved one by one; a saved name that is not a valid field name SHALL count as unsaved. Missing names
SHALL be taken from a built-in set (English or Chinese). If no field name is saved, the plugin SHALL
use the Chinese names if an older installation is detected (the settings file contains any other
setting, or `时序/事项` or `时序/备忘录` exists in the vault), otherwise the names of the interface
language.

#### Scenario: Settings saved before field names existed
- **GIVEN** Obsidian is in English and the settings file contains other settings but no field names
- **WHEN** the plugin starts
- **THEN** the Chinese field names `重要`, `紧急`, `搁置`, `顺延`, `排序`, `预计`, `耗时` and `是` are saved

#### Scenario: New vault uses the interface language
- **GIVEN** Obsidian is in English, there is no settings file and no `时序/事项` or `时序/备忘录` folder
- **WHEN** the plugin starts
- **THEN** the field names `important`, `urgent`, `shelved`, `postponed`, `order`, `estimate`, `spent` and `yes` are saved

#### Scenario: Older installation detected by folder
- **GIVEN** Obsidian is in English, there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** the Chinese field names are saved

#### Scenario: Invalid saved name counts as unsaved
- **GIVEN** the saved field names are `important`, `urgent`, `shelved`, `postponed`, `order`, `estimate`, `spent` and `yes`, but the order name is saved as `po[s`
- **WHEN** the plugin starts
- **THEN** the order field name is saved as `order` and the other names stay unchanged
