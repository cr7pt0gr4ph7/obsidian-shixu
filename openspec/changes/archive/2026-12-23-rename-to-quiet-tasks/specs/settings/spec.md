## MODIFIED Requirements

### Requirement: Initial folders

The initial "Task folder" / "Memo folder" SHALL be `时序/事项` / `时序/备忘录` if that folder exists in
the vault, otherwise the default of the interface language (`Projects/Tasks` / `Projects/Memos` in English).

#### Scenario: Existing Chinese task folder
- **GIVEN** there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** "Task folder" is saved as `时序/事项` and the Chinese field names are saved

#### Scenario: Saved folder is kept
- **GIVEN** the settings file contains the task folder `Work/Tasks` but no memo folder, and
  Obsidian is in English
- **WHEN** the plugin starts
- **THEN** the task folder stays `Work/Tasks` and the memo folder `Projects/Memos` is saved

#### Scenario: New Chinese vault
- **GIVEN** Obsidian is in Chinese, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** "Task folder" is saved as `Quiet Tasks/事项` and "Memo folder" as `Quiet Tasks/备忘录`

#### Scenario: Existing Chinese memo folder in an English vault
- **GIVEN** Obsidian is in English, there is no settings file and the vault contains `时序/备忘录` but not `时序/事项`
- **WHEN** the plugin starts
- **THEN** "Memo folder" is saved as `时序/备忘录` and "Task folder" as `Projects/Tasks`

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
