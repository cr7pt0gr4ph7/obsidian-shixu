# localization Specification

## Purpose

Defines the interface language of the plugin and what follows from it.

## Requirements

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

### Requirement: Texts outside Obsidian

Where the plugin runs without Obsidian, its texts SHALL NOT name Obsidian, except those of features that only
Obsidian has. Inside Obsidian the texts SHALL stay as they are.

#### Scenario: Every text that names Obsidian
- **WHEN** a text of a feature that also exists outside Obsidian names Obsidian
- **THEN** every interface language has another wording for it that does not

#### Scenario: Language setting
- **GIVEN** the plugin runs on a web page and its interface is English
- **WHEN** the user opens the "Language" setting
- **THEN** its first option is "Default (English)" and not "Same as Obsidian (English)"

### Requirement: Language setting

The "Language" setting SHALL offer "Same as Obsidian", followed in parentheses by the language that
stands for, and every interface language under its own name ("English", "中文") whatever the
interface language. A chosen language SHALL apply at once to open Quiet Tasks views and Today panels,
including the titles of their tabs and panes, the settings tab, the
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

#### Scenario: Pane titles
- **GIVEN** Obsidian is set to English and the Quiet Tasks view is open
- **WHEN** the user sets "Language" to "中文"
- **THEN** the title in the header of the view's pane reads "Quiet Tasks"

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

### Requirement: Complete translations

Every interface text SHALL exist in both English and Chinese, with plural forms in English and
interpolated values shown as plain text.

#### Scenario: English plural
- **GIVEN** the interface is English
- **WHEN** a count of tasks is shown
- **THEN** it reads "1 task" for one task and "2 tasks" for two

#### Scenario: Chinese count
- **GIVEN** the interface is Chinese
- **WHEN** a count of tasks is shown
- **THEN** it reads "共 1 项" for one task and "共 2 项" for two

#### Scenario: Interpolated values as plain text
- **GIVEN** a list named `<b>Home</b>`
- **WHEN** the user adds a task to it
- **THEN** the notice reads "Added to "<b>Home</b>"" with the angle brackets shown as text

#### Scenario: Both languages complete
- **WHEN** any interface text is shown in English or in Chinese
- **THEN** it is shown in that language and never as a missing translation key

### Requirement: Language-dependent defaults

The default task and memo folders, the default field names and the list name "Inbox" SHALL follow the
interface language (`Projects/Tasks`, `Projects/Memos`, `[important::yes]` in English; `项目/事项`,
`项目/备忘录`, `[重要::是]` in Chinese). Dates, weekdays and month names SHALL be formatted in the
interface language (e.g. "Dec 9" / "12月9日").

#### Scenario: Chinese month title
- **GIVEN** the interface is Chinese
- **THEN** "My month" for December 2026 is titled "2026年12月"

#### Scenario: English month title
- **GIVEN** the interface is English
- **THEN** "My month" for December 2026 is titled "Dec 2026"

#### Scenario: English defaults
- **GIVEN** the interface is English and a new vault
- **THEN** the task folder is `Projects/Tasks`, the memo folder `Projects/Memos`, an important task is written with `[important::yes]` once "Emoji shorthands" is off, and the placeholder list is "Inbox"

#### Scenario: Chinese defaults
- **GIVEN** the interface is Chinese and a new vault
- **THEN** the task folder is `项目/事项`, the memo folder `项目/备忘录`, an important task is written with `[重要::是]` once "Emoji shorthands" ("表情简写") is off, and the placeholder list is "收件箱"

#### Scenario: Dates and weekdays
- **GIVEN** today is 2026-12-05
- **THEN** December 9, 2026 is shown in "My day" as "Dec 9 Wed" with an English interface and as "12月9日 周三" with a Chinese interface

### Requirement: Language-aware text measures

The memo editor SHALL count characters without whitespace in Chinese and words in English.

#### Scenario: English word count
- **GIVEN** the interface is English
- **WHEN** a memo contains `Buy milk today`
- **THEN** its length is shown as 3 words

#### Scenario: Chinese character count
- **GIVEN** the interface is Chinese
- **WHEN** a memo contains `买 牛奶 今天`
- **THEN** its length is shown as 5 characters
