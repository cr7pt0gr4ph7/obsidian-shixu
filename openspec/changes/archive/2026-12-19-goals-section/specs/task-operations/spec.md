## ADDED Requirements

### Requirement: Undo of goal changes

Changing a goal's period, state, target or unit in the plugin ("Reached", "Dropped", "Extend",
"Reactivate", "Save" in "Edit goal") SHALL be one undo step that restores the goal note as it was.
Creating, renaming and deleting a goal SHALL NOT be undo steps.

#### Scenario: Undo "Reached"
- **GIVEN** the active goal `Ship v2` whose note has the frontmatter `period: 2027-Q1`
- **WHEN** the user clicks "Reached" and then undoes
- **THEN** the note's frontmatter is `period: 2027-Q1` again and the goal is active

#### Scenario: Undo "Extend"
- **GIVEN** today is 2027-04-03 and `Ship v2` has `period: 2027-Q1`
- **WHEN** the user clicks "Extend" and then undoes
- **THEN** the note has `period: 2027-Q1` again
