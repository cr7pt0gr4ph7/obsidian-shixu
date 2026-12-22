## ADDED Requirements

### Requirement: Planned time of a day

The header of a day card in "My day" and "My week" SHALL show the planned time of the day: the sum of
the estimates of the day's open top-level tasks, each as shown on its row (see task-rows "Time on
rows"), as `<time> planned`. A day whose open tasks have no estimate SHALL show nothing. Shelved
tasks SHALL NOT count.

#### Scenario: Sum of the estimates
- **GIVEN** today is 2026-12-19 with the open tasks `- [ ] a 📅 2026-12-19 [estimate::2h]`, `- [ ] b 📅 2026-12-19 [estimate::1h30m]` and `- [ ] c 📅 2026-12-19`
- **WHEN** "My day" is shown
- **THEN** today's card header shows `3h30m planned`

#### Scenario: No estimates
- **GIVEN** none of today's open tasks has an estimate
- **THEN** today's card header shows no planned time

#### Scenario: Completed tasks do not count
- **GIVEN** today has `- [x] a 📅 2026-12-19 [estimate::2h] ✅ 2026-12-19` and `- [ ] b 📅 2026-12-19 [estimate::1h]`
- **THEN** today's card header shows `1h planned`

#### Scenario: Estimates of subtasks
- **GIVEN** today has `- [ ] p 📅 2026-12-19` with the subtasks `- [ ] c [estimate::30m]` and `- [ ] d [estimate::45m]`
- **THEN** today's card header shows `1h15m planned`
