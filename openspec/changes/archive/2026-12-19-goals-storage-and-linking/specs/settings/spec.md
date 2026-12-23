## ADDED Requirements

### Requirement: Goal folder setting

"General" SHALL offer "Goal folder" after "Memo folder". It SHALL behave like the other folder inputs
(see "Folder settings"): it suggests vault folders, saves when the input is left, Enter is pressed or
a suggestion is picked, an empty input means the default folder and `/` the vault root, and the folder
is only created when a goal is created. A folder equal to the task folder or the memo folder SHALL be
rejected with a notice and the previous value restored. After a change the goals SHALL be re-read
from the new folder, and no file SHALL be moved or rewritten.

#### Scenario: Move the goal folder
- **WHEN** the user types `Planning/Goals` in "Goal folder" and leaves the field
- **THEN** the goals are read from `Planning/Goals` and no folder is created yet

#### Scenario: Empty means the default
- **GIVEN** the interface is English
- **WHEN** the user clears "Goal folder" and leaves the field
- **THEN** the goals are read from `Projects/Goals`

#### Scenario: Same folder as the tasks
- **GIVEN** the task folder is `Projects/Tasks`
- **WHEN** the user types `Projects/Tasks` in "Goal folder" and leaves the field
- **THEN** a notice says the goal folder must differ from the task and memo folders, and the previous folder is restored

#### Scenario: Links after moving the folder
- **GIVEN** the task `- [ ] a [goal::[[Ship v2]]]` and the goal note `Projects/Goals/Ship v2.md`
- **WHEN** the user sets "Goal folder" to `Planning/Goals`, which holds no such note
- **THEN** the list file is unchanged and the task shows `Ship v2` as an unknown goal

### Requirement: Goal field and property name settings

"Markdown fields" SHALL offer, after the task field names: the name of the goal field; the names of
the goal properties for the period, the start date, the end date and the state; directly under the
state property the three state words for active, reached and dropped; and the names of the target and
unit properties. Each description SHALL list the English and Chinese defaults. "Reset to defaults"
SHALL restore them as well.

The goal field name SHALL follow "Validating field names" together with the other field names. A goal
property name SHALL be committed when its input is left; empty means the default; a name containing
`:` or a line break, starting with `#` or `-`, or equal to another goal property name (ignoring case)
SHALL be rejected with a notice and the previous value restored. A state word SHALL be committed when
its input is left; empty means the default; a word containing a line break or equal to another
configured state word (ignoring case) SHALL be rejected with a notice and the previous value
restored. Changing a name or word SHALL NOT rewrite any file: list files and goal notes are written
with the new names the next time the plugin saves that line or property.

#### Scenario: Inputs
- **GIVEN** the interface is English
- **WHEN** the user opens "Markdown fields"
- **THEN** after the order field and the value for yes there are inputs for the goal field, the period, start, end and state properties, the words for active, reached and dropped, and the target and unit properties, the goal field described with "Default: goal (English), 目标 (Chinese)."

#### Scenario: State words under the state property
- **WHEN** the user opens "Markdown fields"
- **THEN** the inputs for the words for active, reached and dropped follow the state property input directly, before the target property

#### Scenario: Rename the goal field
- **GIVEN** a list file contains `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user sets the goal field name to `aim` and leaves the input
- **THEN** the file is unchanged, the task is still linked to `Ship v2`, and the line is written as `- [ ] a [aim::[[Ship v2]]]` the next time its list is saved

#### Scenario: Goal field name taken
- **GIVEN** the important field name is `important`
- **WHEN** the user sets the goal field name to `Important` and leaves the input
- **THEN** a notice explains the rule and the goal field name is restored

#### Scenario: Duplicate property name
- **GIVEN** the start property is named `start`
- **WHEN** the user sets the end property name to `Start` and leaves the input
- **THEN** a notice is shown and the end property name is restored

#### Scenario: Rename a property
- **GIVEN** a goal note has `owner-period: 2027-Q1` and `period: 2027-Q2`
- **WHEN** the user sets the period property name to `owner-period`
- **THEN** the goal has the period 2027-Q1 and the note is not changed

#### Scenario: Duplicate state word
- **GIVEN** the word for reached is `reached`
- **WHEN** the user sets the word for dropped to `Reached` and leaves the input
- **THEN** a notice is shown and the word for dropped is restored

#### Scenario: Reset
- **GIVEN** the interface is English, the goal field name is `aim` and the word for reached is `done`
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the goal field name is `goal` and the word for reached is `reached`

### Requirement: Initial goal settings

When the plugin starts and "Goal folder", the goal field name, a goal property name or a state word
has no saved value, the plugin SHALL choose an initial value and save it right away (see "Initial
values of unsaved settings"). The initial "Goal folder" SHALL be `时序/目标` if that folder or
`时序/事项` exists in the vault, otherwise the default of the interface language (`Projects/Goals` in
English). The goal field name SHALL be completed like the other field names (see "Initial field
names" and "Completing partly saved field names"). The goal property names and the state words SHALL
be the Chinese ones if the goal field name is `目标` after that, otherwise the English ones.

#### Scenario: New English vault
- **GIVEN** Obsidian is in English, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the goal folder `Projects/Goals`, the goal field name `goal`, the property names `period`, `start`, `end`, `state`, `target` and `unit` and the state words `active`, `reached` and `dropped` are saved

#### Scenario: New Chinese vault
- **GIVEN** Obsidian is in Chinese, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the goal folder `Quiet Tasks/目标`, the goal field name `目标`, the property names `周期`, `开始`, `结束`, `状态`, `目标值` and `单位` and the state words `进行中`, `已达成` and `已放弃` are saved

#### Scenario: Existing vault with Chinese field names
- **GIVEN** Obsidian is in English, the saved field names are `重要`, `紧急`, `搁置`, `顺延`, `排序` and `是`, and the vault contains `时序/事项`
- **WHEN** the plugin starts after the update
- **THEN** the goal folder `时序/目标`, the goal field name `目标`, the Chinese property names and the Chinese state words are saved

#### Scenario: Existing vault with English field names
- **GIVEN** Obsidian is in Chinese, the saved field names are `important`, `urgent`, `shelved`, `postponed`, `order` and `yes`, and the task folder is saved as `Projects/Tasks`
- **WHEN** the plugin starts after the update
- **THEN** the goal field name `goal`, the English property names and the English state words are saved

#### Scenario: Saved values are kept
- **GIVEN** the goal field name `aim` and the goal folder `Planning/Goals` are saved
- **WHEN** Obsidian is switched to Chinese and restarted
- **THEN** both stay unchanged
