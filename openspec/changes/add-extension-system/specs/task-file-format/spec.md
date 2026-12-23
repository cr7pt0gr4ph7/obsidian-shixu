## ADDED Requirements

### Requirement: Unknown fields are kept whole

A field `[name::value]` whose name the plugin does not know, or whose value the field does not accept,
SHALL stay part of the title with its text unchanged. The plugin SHALL read no date, time, repeat rule,
priority, tag, link or other attribute from the text inside such a field. A field of a feature that is not
available SHALL be treated as an unknown field, and SHALL be read again once the feature is available.

#### Scenario: Time in an unknown field
- **WHEN** the plugin reads and writes `- [ ] Call [slot::⏰ 09:00]`
- **THEN** the task has no time, its title is `Call [slot::⏰ 09:00]` and the written line is unchanged

#### Scenario: Date beside the task's date
- **WHEN** the plugin reads and writes `- [ ] Draft [review::📅 2026-12-30] 📅 2026-12-21`
- **THEN** the task's date is 2026-12-21 and the written line is unchanged

#### Scenario: Priority in an unknown field
- **WHEN** the plugin reads `- [ ] Draft [level::⏫]`
- **THEN** the task is not important and its title is `Draft [level::⏫]`

#### Scenario: Known field with another value
- **WHEN** the plugin reads and writes `- [ ] Draft [estimate::by ⏰ 09:00]`
- **THEN** the task has neither an estimate nor a time and the written line is unchanged

#### Scenario: Unknown field after a custom repeat rule
- **WHEN** the plugin reads `- [ ] Draft 🔁 每天 [effort::3]`
- **THEN** the repeat rule is `每天` and the title is `Draft [effort::3]`

#### Scenario: Field of a feature that is not available
- **GIVEN** a feature with the field `effort` is not available
- **WHEN** the user completes `- [ ] Draft [effort::3]`, and the feature is available again
- **THEN** the task still has the effort 3
