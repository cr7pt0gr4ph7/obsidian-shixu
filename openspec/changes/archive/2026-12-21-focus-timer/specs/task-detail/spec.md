## ADDED Requirements

### Requirement: Time in the drawer

The drawer SHALL have a "Time" row with the inputs "Estimate" and "Spent", showing the task's own
values (`2h`, `1h30m`), and a "Start focus" button for open tasks. Both inputs SHALL accept the
durations of task-file-format "Time fields" and a number of pomodoros (`3 pomodoros`, `3p`,
`3 个番茄`), which is converted to time with the focus length set at that moment. A value SHALL be
saved when its input is left; an empty input SHALL remove the field; a value that is not a duration
SHALL be rejected with the notice "Enter a time such as 45m, 1h30m or 3 pomodoros" and the previous
value restored. For a task with subtasks the row SHALL also show the total including subtasks.

#### Scenario: Set an estimate
- **GIVEN** `- [ ] Write report` is open in the drawer
- **WHEN** the user types `2h` into "Estimate" and leaves the input
- **THEN** the line is `- [ ] Write report [estimate::2h]`

#### Scenario: Pomodoros become time
- **GIVEN** the focus length is 25 minutes
- **WHEN** the user types `3 pomodoros` into "Estimate" and leaves the input
- **THEN** the line contains `[estimate::1h15m]` and the input shows `1h15m`

#### Scenario: Correct the spent time
- **GIVEN** `- [ ] a [spent::1h30m]` is open in the drawer
- **WHEN** the user changes "Spent" to `1h` and leaves the input
- **THEN** the line is `- [ ] a [spent::1h]`

#### Scenario: Clear a value
- **GIVEN** `- [ ] a [estimate::2h]` is open in the drawer
- **WHEN** the user empties "Estimate" and leaves the input
- **THEN** the line is `- [ ] a`

#### Scenario: Not a duration
- **GIVEN** `- [ ] a [estimate::2h]` is open in the drawer
- **WHEN** the user types `soon` into "Estimate" and leaves the input
- **THEN** the notice "Enter a time such as 45m, 1h30m or 3 pomodoros" is shown and the input shows `2h` again

#### Scenario: Total with subtasks
- **GIVEN** `- [ ] p [spent::10m]` with the subtask `- [ ] c [spent::20m]` is open in the drawer
- **THEN** "Spent" shows `10m` and the row shows a total of `30m` including subtasks

### Requirement: Focus controls in the drawer

"Start focus" in the "Time" row SHALL start a focus session on the shown task. While the shown task
is the focused one, the row SHALL show the running time with "Pause" or "Resume" and "Stop" in place
of "Start focus". The buttons SHALL name the key `F` in their tooltips where it applies. Closed tasks
SHALL have no "Start focus".

#### Scenario: Start from the drawer
- **GIVEN** the open task `Write report` is shown in the drawer
- **WHEN** the user clicks "Start focus"
- **THEN** a focus session runs for `Write report` and the row shows its time with "Pause" and "Stop"

#### Scenario: Another task is focused
- **GIVEN** a focus session runs for `Write report`
- **WHEN** the user opens `Call bank` in the drawer
- **THEN** its "Time" row shows "Start focus"

#### Scenario: Completed task
- **GIVEN** a completed task is shown in the drawer
- **THEN** the "Time" row shows its estimate and spent time and no "Start focus"

#### Scenario: Spent time after a session
- **GIVEN** `Write report` with 1h10m spent is shown in the drawer and its session of 25 minutes ends
- **THEN** "Spent" shows `1h35m`
