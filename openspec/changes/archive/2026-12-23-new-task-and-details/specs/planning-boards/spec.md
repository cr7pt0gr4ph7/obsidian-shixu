## MODIFIED Requirements

### Requirement: Group headers in a day card

While the "Groups" toggle is on, the task rows of each day card in "My day" and "My week" and of
each day in the "My month" day stream SHALL get group headers in the same way as a group of task rows
in the list boards: a header before every row whose group differs from the row before it, "Other"
after a group for rows that match no rule, and no change to the order of the tasks.

#### Scenario: Headers in a day card
- **GIVEN** the rules "Header 1" (`#one`) and "Header 2" (`#two`), the "Groups" toggle on, and the tasks `Task 1` tagged `#one`, `Task 2` tagged `#two` and `Task 3`, all planned for today, in this order
- **THEN** today's card in "My day" shows "Header 1", `Task 1`, "Header 2", `Task 2`, "Other", `Task 3`
- **AND** the same headers are shown in today's card in "My week" and on today in the "My month" day stream

#### Scenario: No headers while the toggle is off
- **GIVEN** the same rules and tasks with the "Groups" toggle off
- **THEN** today's card shows no group headers
