## ADDED Requirements

### Requirement: Emoji shorthands of the former plugin

If the old settings have the former setting "Emoji shorthands" off, the plugin SHALL turn off the emoji
of each field the setting applied to: important, urgent, shelved, goal, blocked-by, link and source
(see settings "Emoji choice per field"). Dates, time and repeat rule, which the old plugin always wrote as
emojis, SHALL keep theirs. Otherwise all emojis SHALL be on.

#### Scenario: Shorthands turned off
- **GIVEN** the old settings have "Emoji shorthands" off
- **WHEN** Quiet Tasks starts for the first time
- **THEN** an important task with a date is written as `- [ ] a 📅 2026-12-05 [important::yes]`

#### Scenario: Shorthands turned on
- **GIVEN** the old settings have "Emoji shorthands" on, or do not contain it
- **WHEN** Quiet Tasks starts for the first time
- **THEN** every field is written as its emoji
