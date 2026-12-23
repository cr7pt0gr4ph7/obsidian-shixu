## MODIFIED Requirements

### Requirement: Block ids written on request

The plugin SHALL NOT add a block id to a task line on its own. When a script asks for one (see
plugin-api "Pinning a task"), or the user creates a task with "Replace selection with link" (see
task-capture "Replace selection with link"), and the task line has none, the plugin SHALL write a block
id of the form `^sx-` followed by six lower-case letters or digits that no other block of the file
uses, last on the task's line after all attributes, and SHALL change nothing else in the file. From
then on the block id SHALL be kept like any other (see "Block ids at the end of task lines").

#### Scenario: Block id added on request
- **GIVEN** the list file `Work.md` holds `- [ ] Pay rent 📅 2026-12-07`
- **WHEN** a script pins the task `Pay rent`
- **THEN** the line reads `- [ ] Pay rent 📅 2026-12-07 ^sx-` followed by six lower-case letters or digits
- **AND** no other line of `Work.md` has changed

#### Scenario: Existing block id is kept
- **GIVEN** the line `- [ ] Review the plan 📅 2026-12-05 ^review`
- **WHEN** a script pins the task
- **THEN** the line is unchanged

#### Scenario: Never without a request
- **GIVEN** a list file whose task lines have no block ids
- **WHEN** the user adds, edits, completes, moves and reorders tasks in the view
- **THEN** no task line of the file has a block id

#### Scenario: Unique in the file
- **GIVEN** a script pinned two tasks of `Work.md`
- **THEN** their block ids differ

#### Scenario: Kept when the task is edited
- **GIVEN** a pinned task with the line `- [ ] Pay rent 📅 2026-12-07 ^sx-k3m9q2`
- **WHEN** the user renames it to `Pay the rent` and completes it on 2026-12-07
- **THEN** the line reads `- [x] Pay the rent 📅 2026-12-07 ✅ 2026-12-07 ^sx-k3m9q2`

#### Scenario: Block id for a replaced selection
- **GIVEN** "Replace selection with link" is checked
- **WHEN** the user captures `Send the slides` into `Work` without a source link
- **THEN** `Work.md` gets `- [ ] Send the slides ^sx-` followed by six lower-case letters or digits

#### Scenario: No block id without replacing
- **GIVEN** "Replace selection with link" is unchecked
- **WHEN** the user captures `Send the slides` into `Work` without a source link
- **THEN** `Work.md` gets `- [ ] Send the slides`
