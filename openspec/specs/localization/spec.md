# localization Specification

## Purpose

Defines the interface language of the plugin and what follows from it.

## Requirements

### Requirement: Interface language

The plugin SHALL show its interface in Chinese when Obsidian's language is Chinese (any locale
starting with `zh`, e.g. 简体中文 or 繁體中文) and in English for every other language. The language
SHALL be determined when the plugin loads; a change takes effect after restarting Obsidian.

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
interface language (`Shixu/Tasks`, `Shixu/Memos`, `[important::yes]` in English; `时序/事项`,
`时序/备忘录`, `[重要::是]` in Chinese). Dates, weekdays and month names SHALL be formatted in the
interface language (e.g. "Dec 9" / "12月9日").

#### Scenario: Chinese month title
- **GIVEN** the interface is Chinese
- **THEN** "My month" for December 2026 is titled "2026年12月"

#### Scenario: English month title
- **GIVEN** the interface is English
- **THEN** "My month" for December 2026 is titled "Dec 2026"

#### Scenario: English defaults
- **GIVEN** the interface is English and a new vault
- **THEN** the task folder is `Shixu/Tasks`, the memo folder `Shixu/Memos`, an important task is written with `[important::yes]` and the placeholder list is "Inbox"

#### Scenario: Chinese defaults
- **GIVEN** the interface is Chinese and a new vault
- **THEN** the task folder is `时序/事项`, the memo folder `时序/备忘录`, an important task is written with `[重要::是]` and the placeholder list is "收件箱"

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
