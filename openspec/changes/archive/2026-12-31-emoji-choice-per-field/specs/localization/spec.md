## MODIFIED Requirements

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
- **THEN** the task folder is `Projects/Tasks`, the memo folder `Projects/Memos`, an important task is written with `[important::yes]` once emoji shorthands are off, and the placeholder list is "Inbox"

#### Scenario: Chinese defaults
- **GIVEN** the interface is Chinese and a new vault
- **THEN** the task folder is `项目/事项`, the memo folder `项目/备忘录`, an important task is written with `[重要::是]` once emoji shorthands are off, and the placeholder list is "收件箱"

#### Scenario: Dates and weekdays
- **GIVEN** today is 2026-12-05
- **THEN** December 9, 2026 is shown in "My day" as "Dec 9 Wed" with an English interface and as "12月9日 周三" with a Chinese interface
