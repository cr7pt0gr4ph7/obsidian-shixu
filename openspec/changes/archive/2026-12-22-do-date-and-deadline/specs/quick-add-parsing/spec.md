## ADDED Requirements

### Requirement: Deadlines

The plugin SHALL recognize a deadline keyword together with a date in any form the enabled languages
recognize (relative dates, weekday dates, numeric dates), set that date as the task's deadline and
remove both from the title:

| Language | Before the date | After the date |
| --- | --- | --- |
| English | `due`, `by`, `deadline` | |
| Chinese | `截止` | `截止`, `前`, `之前` |
| German | `bis`, `fällig`, `fällig am`, `frist` | |

A deadline keyword without a date directly next to it SHALL stay in the title. A date without a
deadline keyword SHALL be the task's date as before, so one text MAY give both. A text with only a
deadline SHALL give a task with that deadline and no date of its own; where the task is created with
a default date (see task-lifecycle context defaults: the shown day, a day card, an hour slot), it
keeps that date. A time SHALL belong to the task, not to the deadline. The live preview SHALL show
a chip `🗓️` with the relative date for a recognized deadline, and each language's keyword help in the
settings SHALL list its deadline keywords.

#### Scenario: Date and deadline in English
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report monday due next friday`
- **THEN** the task is titled `Report`, dated 2026-12-07, with the deadline 2026-12-11

#### Scenario: English keywords
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `Report due friday`, `Report by friday` and `Report deadline 12/11` each give the title `Report`, no date and the deadline 2026-12-11

#### Scenario: Chinese keywords
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `交报告 截止周五`, `交报告 周五截止`, `交报告 周五前` and `交报告 周五之前` each give the title `交报告`, no date and the deadline 2026-12-11

#### Scenario: Date and deadline in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `明天 写报告 周五前`
- **THEN** the task is titled `写报告`, dated 2026-12-06, with the deadline 2026-12-11

#### Scenario: German keywords
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **THEN** `Bericht bis freitag`, `Bericht fällig am freitag`, `Bericht faellig freitag` and `Bericht frist 11.12.` each give the title `Bericht`, no date and the deadline 2026-12-11

#### Scenario: Keyword without a date
- **WHEN** the user enters `Stand by the door` or `Pay membership dues`
- **THEN** the title is unchanged and the task has no deadline

#### Scenario: Keyword not next to the date
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Reply by email friday`
- **THEN** the title is `Reply by email`, the date is 2026-12-11 and the task has no deadline

#### Scenario: Time belongs to the task
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report tomorrow 3pm due friday`
- **THEN** the task is dated 2026-12-06 at 15:00 with the deadline 2026-12-11

#### Scenario: Deadline on a day card
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report due friday` in the add row of the card of 2026-12-07 in "My week"
- **THEN** the task is dated 2026-12-07 with the deadline 2026-12-11

#### Scenario: Preview chip
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user types `Report tomorrow due friday` in the "New task" dialog
- **THEN** chips for tomorrow's date and `🗓️ Fri` are shown below the title

#### Scenario: Keyword help
- **WHEN** the user opens the settings
- **THEN** the English toggle's description lists `due friday` and `by friday`, the Chinese one `截止周五` and `周五前`, and the German one `bis freitag`
