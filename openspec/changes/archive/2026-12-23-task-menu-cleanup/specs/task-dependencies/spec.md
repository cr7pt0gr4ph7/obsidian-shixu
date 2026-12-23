## MODIFIED Requirements

### Requirement: Choosing blockers

For an open task or subtask, the row "Blocked by" of the detail drawer SHALL have a suggestion
input that lists open top-level tasks by title, with the name of their list: the tasks of the same
list first, then those of the other lists, narrowed by the typed text. It SHALL NOT offer the task
itself, its parent, a task that is already a blocker of it, or a task that is blocked by it directly
or through other tasks. Choosing a task SHALL add it as a blocker: a blocker without a block id
SHALL get a new one (`^` and six lowercase letters or digits, unique in its file), and the link
SHALL be written with the shortest link text Obsidian resolves to the blocker's file. Both changes
SHALL be one undo step, also when they are in two files.

#### Scenario: Add a blocker in the same list
- **GIVEN** emoji shorthands are off and the list `Work` with `- [ ] Send invoice` and `- [ ] Book payment`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `Book payment` and picks `Send invoice`
- **THEN** the lines are `- [ ] Send invoice ^<id>` with a new six-character block id and `- [ ] Book payment [blockedBy::[[Work#^<id>]]]`

#### Scenario: Existing block id is used
- **GIVEN** the list `Work` with `- [ ] Send invoice ^inv1` and `- [ ] Book payment`
- **WHEN** the user picks `Send invoice` as a blocker of `Book payment`
- **THEN** `Send invoice` keeps `^inv1` and `Book payment` gets the blocker `[[Work#^inv1]]`

#### Scenario: Blocker in another list
- **GIVEN** the list `Home` with `- [ ] Find the key ^key` and the list `Work` with `- [ ] b`
- **WHEN** the user picks `Find the key` as a blocker of `b`
- **THEN** `b` gets the blocker `[[Home#^key]]`

#### Scenario: Same list first
- **GIVEN** the list `Work` with the open tasks `a` and `b`, and the list `Home` with the open task `c`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `a`
- **THEN** the suggestions list `b` before `c`, and not `a`

#### Scenario: No circular choice
- **GIVEN** the list `Work` with `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]] ^b1` and `- [ ] c [blockedBy::[[Work#^b1]]]`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `a`
- **THEN** the suggestions offer neither `b` nor `c`

#### Scenario: Subtasks and completed tasks are not offered
- **GIVEN** the list `Work` with `- [ ] a`, an open task `p` with the subtask `s`, and the completed task `d`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `a`
- **THEN** the suggestions offer `p`, and neither `s` nor `d`

#### Scenario: Blocker for a subtask
- **GIVEN** a task `p` with the subtask `s`, and the task `a`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `s`
- **THEN** the suggestions offer `a` and not `p`

#### Scenario: One undo step across lists
- **GIVEN** the user picked `Find the key` in `Home`, which had no block id, as a blocker of `b` in `Work`
- **WHEN** the user chooses "Undo"
- **THEN** `Find the key` has no block id and `b` has no blocker
