## MODIFIED Requirements

### Requirement: Interface language

The plugin SHALL show its interface in the language chosen with the "Language" setting. With
"Same as Obsidian" (the default) it SHALL show its interface in Chinese when Obsidian's language is
Chinese (any locale starting with `zh`, e.g. 简体中文 or 繁體中文) and in English for every other
language. Obsidian's language SHALL be determined when the plugin loads; a change of it takes effect
after restarting Obsidian.

#### Scenario: Chinese Obsidian
- **GIVEN** Obsidian is set to Chinese
- **THEN** the plugin's interface is Chinese

#### Scenario: English Obsidian
- **GIVEN** Obsidian is set to English
- **THEN** the plugin's interface is English

#### Scenario: German Obsidian
- **GIVEN** Obsidian is set to German
- **THEN** the plugin's interface is English

#### Scenario: Traditional Chinese Obsidian
- **GIVEN** Obsidian is set to 繁體中文 (`zh-TW`)
- **THEN** the plugin's interface is Chinese

#### Scenario: Language change needs a restart
- **GIVEN** the plugin was loaded with Obsidian set to English
- **WHEN** the user switches Obsidian to Chinese without restarting
- **THEN** the plugin's interface stays English until Obsidian is restarted

## ADDED Requirements

### Requirement: Language setting

The "Language" setting SHALL offer "Same as Obsidian", followed in parentheses by the language that
stands for, and every interface language under its own name ("English", "中文") whatever the
interface language. A chosen language SHALL apply at once to open Quiet Tasks views, the settings tab, the
commands and the ribbon button, and SHALL be kept after restarting Obsidian. Changing it SHALL NOT
change the saved folders, field names or quick-add languages.

#### Scenario: Language options
- **GIVEN** Obsidian is set to English and a new installation
- **WHEN** the user opens the "Language" setting
- **THEN** it offers "Same as Obsidian (English)", "English" and "中文", and "Same as Obsidian (English)" is selected

#### Scenario: Choose Chinese
- **GIVEN** Obsidian is set to English and the Quiet Tasks view is open on "My day"
- **WHEN** the user sets "Language" to "中文"
- **THEN** the open view is titled "我的一天", the settings tab's first heading is "基础设置" and the command to open the view is named "打开任务面板", without reopening or restarting anything

#### Scenario: Chosen language after a restart
- **GIVEN** Obsidian is set to English and "Language" is "中文"
- **WHEN** Obsidian restarts
- **THEN** the plugin's interface is Chinese

#### Scenario: Choose English in a Chinese Obsidian
- **GIVEN** Obsidian is set to Chinese
- **WHEN** the user sets "Language" to "English"
- **THEN** the plugin's interface is English

#### Scenario: Back to Obsidian's language
- **GIVEN** Obsidian is set to English and "Language" is "中文"
- **WHEN** the user sets "Language" to "Same as Obsidian (English)"
- **THEN** the plugin's interface is English

#### Scenario: Saved settings unchanged
- **GIVEN** the task folder is `Projects/Tasks` and the field names are English
- **WHEN** the user sets "Language" to "中文"
- **THEN** the task folder is still `Projects/Tasks` and an important task is still written with `[important::yes]`
