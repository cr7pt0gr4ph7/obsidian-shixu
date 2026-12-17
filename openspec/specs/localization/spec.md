# localization Specification

## Purpose

Defines the interface language of the plugin and what follows from it.

## Requirements

### Requirement: Interface language

The plugin SHALL show its interface in Chinese when Obsidian's language is Chinese (any locale
starting with `zh`, e.g. 简体中文 or 繁體中文) and in English for every other language. The language
SHALL be determined when the plugin loads; a change takes effect after restarting Obsidian.

#### Scenario: German Obsidian
- **GIVEN** Obsidian is set to German
- **THEN** the plugin's interface is English

### Requirement: Complete translations

Every interface text SHALL exist in both English and Chinese, with plural forms in English and
interpolated values shown as plain text.

#### Scenario: Plural
- **WHEN** a count of tasks is shown in English
- **THEN** English shows "1 task" and "2 tasks"

### Requirement: Language-dependent defaults

The default task and memo folders, the default field names and the list name "Inbox" SHALL follow the
interface language (`Shixu/Tasks`, `Shixu/Memos`, `[important::yes]` in English; `时序/事项`,
`时序/备忘录`, `[重要::是]` in Chinese). Dates, weekdays and month names SHALL be formatted in the
interface language (e.g. "Dec 9" / "12月9日").

#### Scenario: Chinese month title
- **GIVEN** the interface is Chinese
- **THEN** "My month" for December 2026 is titled "2026年12月"

### Requirement: Language-aware text measures

The memo editor SHALL count characters without whitespace in Chinese and words in English.

#### Scenario: English word count
- **GIVEN** the interface is English
- **WHEN** a memo contains `Buy milk today`
- **THEN** its length is shown as 3 words
