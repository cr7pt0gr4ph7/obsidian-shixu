## ADDED Requirements

### Requirement: Target counted by hand

The plugin SHALL read a current value from a goal note's frontmatter, under the configured property
name and the built-in names `current` and `当前值`; a value that is not a number SHALL count as not
set. For a goal with a target and a current value the bar SHALL show current value / target (between
0% and 100%) with the text "C / T unit", in place of the count of completed work items, and the card
SHALL show "N of M tasks" for its work items as a second line if it has any. Such a card SHALL offer
`−` and `+` buttons that change the value by 1 (not below 0), and clicking the number SHALL let the
user type a new value, saved with Enter or when the input is left; text that is not a number of 0 or
more SHALL be reverted. Each change SHALL be written to the goal note (see "Writing goal properties")
and be one undo step. A goal with a current value but no target SHALL be shown as without it.

#### Scenario: Value from the note
- **GIVEN** the goal `Run 300 km` has `target: 300`, `unit: km` and `current: 180`, and 4 completed and 2 open work items
- **THEN** its bar is at 60% and reads "180 / 300 km", with "4 of 6 tasks" below

#### Scenario: Plus button
- **GIVEN** the goal `Read 12 books` has `target: 12`, `unit: books` and `current: 5`
- **WHEN** the user clicks `+` on its card
- **THEN** the note's frontmatter has `current: 6` and the card reads "6 / 12 books"

#### Scenario: Minus stops at zero
- **GIVEN** a goal with `target: 12` and `current: 0`
- **WHEN** the user clicks `−`
- **THEN** the value stays 0 and the note is not changed

#### Scenario: Type a value
- **GIVEN** the goal `Run 300 km` has `current: 180`
- **WHEN** the user clicks the number, types `192.5` and presses Enter
- **THEN** the note's frontmatter has `current: 192.5` and the card reads "192.5 / 300 km"

#### Scenario: Invalid text
- **WHEN** the user clicks the number, types `many` and leaves the input
- **THEN** the value is unchanged and the note is not changed

#### Scenario: Undo
- **GIVEN** a goal with `current: 5`
- **WHEN** the user clicks `+` and then undoes
- **THEN** the note has `current: 5` again

#### Scenario: Without a current value
- **GIVEN** the goal `Read 12 books` has `target: 12` and no current value, and 5 completed work items
- **THEN** its bar reads "5 / 12" from the completed work items and the card has no `−` and `+` buttons

#### Scenario: Value edited in the note
- **GIVEN** "Goals" shows `Run 300 km` at "180 / 300 km"
- **WHEN** the user changes the note's frontmatter to `current: 200` in the editor
- **THEN** the card reads "200 / 300 km"

### Requirement: Count choice in the goal dialog

While a target is entered, the "New goal" and "Edit goal" dialogs SHALL offer "Count" with "Completed
tasks" (chosen at first for a new goal) and "By hand". Creating a goal with "By hand" SHALL write the
current value 0. Switching an existing goal to "By hand" SHALL write the number of its completed work
items as the current value; switching it to "Completed tasks" SHALL remove the current-value
property.

#### Scenario: New goal counted by hand
- **WHEN** the user creates the goal `Run 300 km` with the target 300, the unit `km` and "By hand"
- **THEN** the note's frontmatter has `target: 300`, `unit: km` and `current: 0`

#### Scenario: Default count
- **WHEN** the user opens "New goal" and enters the target 12
- **THEN** "Count" shows "Completed tasks" chosen

#### Scenario: Switch to counting by hand
- **GIVEN** the goal `Read 12 books` has `target: 12` and 5 completed work items
- **WHEN** the user chooses "Edit goal", sets "Count" to "By hand" and clicks "Save"
- **THEN** the note's frontmatter has `current: 5`

#### Scenario: Switch back to tasks
- **GIVEN** the goal `Read 12 books` has `target: 12` and `current: 7`, and 5 completed work items
- **WHEN** the user chooses "Edit goal", sets "Count" to "Completed tasks" and clicks "Save"
- **THEN** the note has no `current` property and the card reads "5 / 12"
