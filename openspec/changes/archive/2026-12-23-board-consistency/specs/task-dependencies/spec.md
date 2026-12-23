## MODIFIED Requirements

### Requirement: Actionable tasks

An open task SHALL be actionable when it is neither blocked nor waiting (see "Waiting fields in a
task line" in `waiting-for`). Every place that tells actionable tasks apart (the quick filter
"Actionable", the matrix filter "Actionable", the total of the day progress bar) SHALL use this one rule.

#### Scenario: Blocked and waiting tasks are not actionable
- **GIVEN** the list `Work` with the open tasks `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]]` and `- [ ] c [waiting::[[Alice]]]`
- **THEN** `a` is actionable, and `b` and `c` are not

#### Scenario: Actionable again when the blocker is done
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]`
- **WHEN** the user completes `a`
- **THEN** `b` is actionable
