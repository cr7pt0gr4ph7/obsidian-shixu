## MODIFIED Requirements

### Requirement: Row content

A task row SHALL show a completion circle in its list's color (`✓` for completed, `✕` for failed),
the title with `[[wikilinks]]` rendered as clickable links (`[[target|alias]]` shows the alias), the
number of completed subtasks (`1/3`) if it has subtasks, and right-aligned meta information. Where the
row is at most 480 pixels wide, or on phones, the meta information SHALL be shown on a second line below
the title instead, so the title keeps the row's full width. In a wider row the title SHALL keep the
width it needs, up to 40% of the row; meta information that doesn't fit beside that SHALL go below the
title. The completion circle SHALL be named after what it does, "Complete" or "Reopen"; that of a completed or
failed task shown for a day has the tooltip of planning-boards "Completed tasks of a day" as its name and what it does
as its description.

#### Scenario: Wikilink with alias
- **WHEN** a task is titled `Read [[Book notes|notes]]`
- **THEN** the row shows "Read notes" with "notes" as a link

#### Scenario: Circle states
- **GIVEN** the red list `Work` with an open, a completed and a failed task
- **THEN** their circles are red, the completed one shows `✓` and the failed one `✕`

#### Scenario: Name of the circle
- **GIVEN** an open and a completed task
- **THEN** the circle of the open one is named "Complete" and that of the completed one "Reopen"

#### Scenario: Much meta information in a wide row
- **GIVEN** a row wider than 480 pixels whose tags, list and date take up most of its width
- **THEN** the title stays readable and the meta information is shown below it

#### Scenario: Plain wikilink
- **WHEN** a task is titled `Read [[Book notes]]`
- **THEN** the row shows "Read Book notes" with "Book notes" as a link

#### Scenario: Subtask count
- **GIVEN** a task with three subtasks, one of them completed
- **THEN** its row shows `1/3`

#### Scenario: No count without subtasks
- **GIVEN** a task without subtasks
- **THEN** its row shows no subtask count
