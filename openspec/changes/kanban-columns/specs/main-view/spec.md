## MODIFIED Requirements

### Requirement: Hide completed tasks

"Hide completed" SHALL hide completed and failed tasks. It SHALL be remembered separately for two
groups of sections: task boards ("All", lists, "Matrix", "Schedule", "Unscheduled", "Recurring",
"Waiting for"; on by default) and planning boards ("My day", "My week"; on by default). While a search query is
entered, the list boards, "Unscheduled" and "Matrix" SHALL show completed and failed tasks
regardless; a tag filter or quick filter SHALL NOT have this effect. On a board with
status columns the control SHALL NOT be shown and SHALL have no effect (see list-boards "Status columns").

#### Scenario: Separate per group
- **WHEN** the user turns "Hide completed" off in "All"
- **THEN** "My day" still hides completed tasks

#### Scenario: Search shows completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user searches for `invoice`
- **THEN** completed and failed tasks mentioning "invoice" are shown
- **WHEN** the user clears the search and picks the tag `#billing` instead
- **THEN** only open tasks with that tag are shown

#### Scenario: Failed tasks are hidden too
- **GIVEN** "Hide completed" is on in "All"
- **THEN** neither completed tasks nor failed tasks such as `- [-] Call back` are shown

#### Scenario: On by default
- **GIVEN** a new installation
- **THEN** "Hide completed" is on in the task boards and in "My day" and "My week"

#### Scenario: Shared within a group
- **WHEN** the user turns "Hide completed" off in "My day"
- **THEN** "My week" shows completed tasks too, and "All" still hides them

#### Scenario: Search in Matrix and Unscheduled
- **GIVEN** "Hide completed" is on
- **WHEN** the user searches for `invoice` in "Matrix" or "Unscheduled"
- **THEN** completed and failed tasks mentioning "invoice" are shown

#### Scenario: Quick filter does not show completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user picks the quick filter "Important"
- **THEN** only open important tasks are shown

#### Scenario: Not on a status board
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the list `Home` is shown as a board with the columns "Status"
- **THEN** the header has no "Hide completed" control
- **WHEN** the user switches `Home` to the list layout
- **THEN** the control is shown again and is on
