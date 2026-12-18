## ADDED Requirements

### Requirement: Block ids at the end of task lines

When the text of a task line ends with an Obsidian block id (`^` followed by letters, digits and
`-`) once its attributes are removed, the plugin SHALL keep the block id with the task and SHALL NOT
make it part of the title. When writing the task, the plugin SHALL write the block id last on the
line, after all attributes. The next occurrence of a repeating task SHALL NOT get the block id.

#### Scenario: Block id kept at the end
- **WHEN** the plugin reads `- [ ] Review the plan 📅 2026-12-05 ^review` and the user completes the task on 2026-12-05
- **THEN** the task's title is `Review the plan`
- **AND** the written line is `- [x] Review the plan 📅 2026-12-05 ✅ 2026-12-05 ^review`

#### Scenario: Block id before the attributes
- **WHEN** the plugin reads `- [ ] Pay rent ^rent-2026 📅 2026-12-07`
- **THEN** the task's title is `Pay rent`
- **AND** the next save writes `- [ ] Pay rent 📅 2026-12-07 ^rent-2026`

#### Scenario: Block id after a custom repeat rule
- **WHEN** the plugin reads `- [ ] Gym 🔁 每周一 ^gym`
- **THEN** the repeat rule is `每周一` and the block id is `gym`

#### Scenario: Caret inside the title
- **WHEN** the plugin reads `- [ ] Compute x^2 for ^ values`
- **THEN** the task's title is `Compute x^2 for ^ values` and it has no block id

#### Scenario: Next occurrence without the block id
- **GIVEN** the task `- [ ] Water plants 📅 2026-12-05 🔁 every week ^water`
- **WHEN** the user completes it on 2026-12-05
- **THEN** the completed task keeps `^water` and the new task `- [ ] Water plants 📅 2026-12-12 🔁 every week` has no block id
