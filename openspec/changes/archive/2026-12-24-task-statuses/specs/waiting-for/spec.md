## ADDED Requirements

### Requirement: Waiting status from the waiting actions

Marking a task as waiting for someone in the plugin (the drawer's "Waiting for" row and the batch details) SHALL also set the first status of the type Waiting/Blocked, if the task counts as
open and has no such status. "Answer received" and removing the last person in the plugin SHALL set
the status `open`, if the task's status has the type Waiting/Blocked. Both SHALL be part of the same
undo step. A waiting field or a box written in the file SHALL NOT change the other.

#### Scenario: Marked as waiting
- **GIVEN** today is 2026-12-10
- **WHEN** the user adds the note `Alice` in the "Waiting for" row of the drawer of `- [ ] Offer`
- **THEN** the line becomes `- [&] Offer [waiting::[[Alice]]] [since::2026-12-10]`

#### Scenario: Answer received
- **WHEN** the user picks "Answer received" on `- [&] Offer [waiting::[[Alice]]] [since::2026-12-10]`
- **THEN** the line becomes `- [ ] Offer`

#### Scenario: Field typed in the file
- **WHEN** the plugin reads `- [ ] Offer [waiting::Bob]` and saves the list after another change
- **THEN** the line is still `- [ ] Offer [waiting::Bob]`

#### Scenario: Status set by hand
- **WHEN** the user sets `- [ ] Offer` to "Waiting" in the status menu
- **THEN** the line becomes `- [&] Offer`, without waiting fields
