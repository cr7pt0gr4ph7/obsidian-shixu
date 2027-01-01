## ADDED Requirements

### Requirement: Spent time in schedule blocks

In the blocks layout of "Schedule" a block whose task has an estimate and spent time SHALL be filled from its top with
a tint of its list's color, as far as the spent time reaches of the estimate; both as shown on the task's row (see
task-rows "Time on rows"). When the spent time is above the estimate, the whole block SHALL be filled and its lower edge
marked in the highlight color of an overrun on rows. The tooltip SHALL add `<spent> / <estimate>`. A block without an
estimate SHALL show no fill. The fill SHALL follow changes of the spent time, a running focus session's included once it
is saved.

#### Scenario: Half done
- **GIVEN** today's task `a ⏰ 14:00 [estimate::2h] [spent::1h]`
- **THEN** the upper half of its block is filled and its tooltip contains `1h / 2h`

#### Scenario: Over the estimate
- **GIVEN** today's task `a ⏰ 14:00 [estimate::1h] [spent::1h20m]`
- **THEN** its block is filled and its lower edge is marked in the highlight color

#### Scenario: Spent time of the subtasks
- **GIVEN** today's task `p ⏰ 10:00 [estimate::1h]` with the subtask `c [spent::15m]`
- **THEN** the upper quarter of the block of `p` is filled

#### Scenario: No estimate
- **GIVEN** today's task `a ⏰ 09:00 [spent::20m]`
- **THEN** its block has no fill
