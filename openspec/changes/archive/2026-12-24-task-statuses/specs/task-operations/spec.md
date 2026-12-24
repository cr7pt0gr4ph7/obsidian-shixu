## MODIFIED Requirements

### Requirement: Completing, failing and reopening

Clicking the circle of a task that counts as open (see task-statuses "Status types") SHALL complete
it, whatever its status: it SHALL set the first status of the type Completed (`[x]`) and its completion date to today, or to the
date the user chose when completing it on another day (see task-detail "Completing on another
day"). Marking a task that counts as open as failed SHALL set the first status of the type Failed (`[-]`) and its failure date to today, or
to the date the user chose (see task-detail "Failing on another day or with a note").
Toggling a completed or failed task SHALL reopen it: it SHALL set the status `open` and remove the
completion date.

#### Scenario: Complete a task
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [ ] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

#### Scenario: Reopen a failed task
- **WHEN** the user reopens `- [-] a ❌ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

#### Scenario: Mark as failed
- **GIVEN** today is 2026-12-05
- **WHEN** the user marks `- [ ] a` as failed
- **THEN** the line becomes `- [-] a ❌ 2026-12-05`

#### Scenario: Reopen a completed task
- **WHEN** the user clicks the circle of `- [x] a ✅ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

#### Scenario: Complete a task in progress
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [/] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

#### Scenario: Complete a task with an unknown box
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [!] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`
