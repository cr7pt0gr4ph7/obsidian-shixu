## ADDED Requirements

### Requirement: Next occurrence keeps goals

The copy that "Next occurrence of repeating tasks" inserts SHALL keep the goal links of the task and
of its subtasks.

#### Scenario: Copy keeps the goal
- **GIVEN** today is 2026-12-19
- **WHEN** the user completes `- [ ] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]]`
- **THEN** the list contains `- [x] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]] ✅ 2026-12-19` followed by `- [ ] Long run 📅 2026-12-26 🔁 every week [goal::[[Half marathon]]]`

#### Scenario: Copy keeps a subtask's goal
- **GIVEN** today is 2026-12-19
- **WHEN** the user completes `- [ ] Weekly review 📅 2026-12-19 🔁 every week` with the subtask `  - [ ] Update roadmap [goal::[[Ship v2]]]`
- **THEN** the copy dated 2026-12-26 has the open subtask `  - [ ] Update roadmap [goal::[[Ship v2]]]`
