## ADDED Requirements

### Requirement: Fields of a feature that is not available

While a feature is switched off or could not be started, the plugin SHALL treat the fields it reads as
unknown fields (see "Unknown fields are kept whole"), also when their value is a template placeholder. Once
the feature is available, the plugin SHALL read them again with their values. A change made to a task in the
meantime, or while the feature is being switched, SHALL NOT lose or change such a field.

#### Scenario: Task changed while the feature is off
- **GIVEN** a feature that reads the field `effort` is not available
- **WHEN** the user completes `- [ ] Draft [effort::3]`, and the feature is available again
- **THEN** the task is titled `Draft` and still has the effort 3

#### Scenario: Placeholder in the field
- **GIVEN** a feature that reads the field `effort` is not available, and a list contains `- [ ] Draft [effort::{{size}}]`
- **WHEN** the user sets the date 2026-12-30, and the feature is available again
- **THEN** the line still contains `[effort::{{size}}]` and `{{size}}` is the placeholder of the effort

#### Scenario: Attribute inside the field
- **GIVEN** a feature that reads the field `slot` is not available
- **WHEN** the plugin reads and writes `- [ ] Call [slot::⏰ 09:00]`
- **THEN** the task has no time and the written line is unchanged
