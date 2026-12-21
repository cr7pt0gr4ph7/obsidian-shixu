## MODIFIED Requirements

### Requirement: Defaults from the card

A task added from the field SHALL get the list of its list section, single list or kanban column,
or the date of its day card, and the active tag. Values recognized in the text SHALL take
precedence, and tags from both SHALL be combined. On a day card the list SHALL be the one shown by
the list chip. The task SHALL also get its list's defaults for new tasks (see task-operations
"Adding a task"): the default date only when neither the text nor the day card gives a date.

#### Scenario: List of the section
- **WHEN** the user adds `Buy bread` from the field of the `Home` section
- **THEN** the task is added to `Home` without a date

#### Scenario: Date of the day card
- **WHEN** the user adds `Buy bread` from the field of the card of 2026-12-21 in "My week"
- **THEN** the task is added with the date 2026-12-21

#### Scenario: Active tag
- **GIVEN** the tag filter `#errand` is active
- **WHEN** the user adds `Buy bread #food` from the field of the `Home` section
- **THEN** the task gets the tags `#food` and `#errand`

#### Scenario: Typed date wins over the card
- **GIVEN** today is 2026-12-18
- **WHEN** the user adds `Dentist tomorrow` from the field of the card of 2026-12-18
- **THEN** the task is added with the date 2026-12-19

#### Scenario: List defaults
- **GIVEN** today is 2026-12-18 and the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the user adds `Buy stamps` from the field of the `Errands` section
- **THEN** the task is added with the date 2026-12-18 and the tag `#out`

#### Scenario: Day card wins over the default date
- **GIVEN** the list chip of the card of 2026-12-21 in "My week" shows `Errands`, which has `default-date: today` and `default-tags: [out]`
- **WHEN** the user adds `Buy stamps` from the field of that card
- **THEN** the task is added with the date 2026-12-21 and the tag `#out`
