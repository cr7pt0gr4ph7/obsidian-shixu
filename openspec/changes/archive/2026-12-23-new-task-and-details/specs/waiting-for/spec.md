## MODIFIED Requirements

### Requirement: Waiting in the detail drawer

The detail drawer of an open task SHALL have a row "Waiting for" with the people as chips, each with
a `×` button that removes the person, the suggestion input of "Marking a task as waiting", and,
while the task waits, a date input "Since" and the buttons "Follow up", which SHALL open a menu with the
days of the task menu's "Follow up" and do the same, and "Answer received". Clicking the chip of a
person with a note SHALL open the note. Removing the last person SHALL also remove the since date.

#### Scenario: People as chips
- **GIVEN** the task `- [ ] a [waiting::[[Alice]], Bob] [since::2026-12-10]`
- **WHEN** the user opens its drawer
- **THEN** "Waiting for" shows the chips `Alice` and `Bob`, "Since" shows 2026-12-10 and "Answer received" is offered

#### Scenario: Follow up in the drawer
- **GIVEN** today is 2026-12-19 and the drawer of `- [ ] a 📅 2026-12-15 [waiting::Bob] [since::2026-12-10]` is open
- **WHEN** the user clicks "Follow up" and chooses "Tomorrow"
- **THEN** the line becomes `- [ ] a 📅 2026-12-20 [waiting::Bob] [since::2026-12-10]` and the drawer stays open

#### Scenario: Change the since date
- **WHEN** the user sets "Since" to 2026-12-08
- **THEN** the line contains `[since::2026-12-08]`

#### Scenario: Remove one person
- **WHEN** the user clicks `×` on `Bob`
- **THEN** the line becomes `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`

#### Scenario: Remove the last person
- **GIVEN** the task `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`
- **WHEN** the user clicks `×` on `Alice`
- **THEN** the line becomes `- [ ] a` and the drawer shows neither "Since" nor "Answer received"

#### Scenario: Task that does not wait
- **WHEN** the user opens the drawer of `- [ ] a`
- **THEN** "Waiting for" shows only the input
