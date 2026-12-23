## ADDED Requirements

### Requirement: Switching the focus timer off

While the feature "Focus timer" is off (see extension-system "Switching a feature off and on"), the
plugin SHALL offer no way to start a session, neither in the view, in "What now?", by command nor with the
key `F`. Estimates and spent time SHALL still be read, shown and editable, and "Statistics" and the reports SHALL
still show the sessions in the focus log.

#### Scenario: No way to start
- **GIVEN** "Focus timer" is off
- **THEN** the task menu, the detail drawer and "What now?" have no "Start focus", and the command palette offers no focus command

#### Scenario: Times stay visible
- **GIVEN** "Focus timer" is off and a list has `- [ ] Write report [estimate::2h] [spent::1h30m]`
- **THEN** the row of `Write report` shows `1h30m / 2h`, and the detail drawer has the inputs "Estimate" and "Spent"

#### Scenario: Recorded sessions stay in the statistics
- **GIVEN** the focus log has a session of 25m today
- **WHEN** the user switches "Focus timer" off
- **THEN** "Statistics" still shows 25m for today in "Focused time"

### Requirement: Session when the focus timer is switched off

Switching the feature "Focus timer" off while a session exists SHALL stop the session and record its time
as "Stop" does (see "Pausing and stopping"); a break SHALL end.

#### Scenario: Off while a session runs
- **GIVEN** a countdown has run for 12 minutes and 40 seconds on `Write report`
- **WHEN** the user switches "Focus timer" off
- **THEN** 12m is added to the spent time of `Write report` and to the focus log, and the header shows no chip

#### Scenario: Off during a break
- **GIVEN** a break is running
- **WHEN** the user switches "Focus timer" off and on again
- **THEN** no break is running and the status bar item shows today's progress

#### Scenario: Closing Obsidian is not switching off
- **GIVEN** a session is running and "Focus timer" is on
- **WHEN** the user restarts Obsidian
- **THEN** the session is still there, as described in "Timer kept per device"
