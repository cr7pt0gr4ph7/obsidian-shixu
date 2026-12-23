## MODIFIED Requirements

### Requirement: New goal dialog

"New goal" SHALL open a dialog with: the name; the period as one of "None", "Year", "Quarter",
"Month" and "Custom range", with the current quarter chosen at first, a selector for the year, quarter
or month, and for "Custom range" a start and an end date, each optional; an optional target (a number
above zero) and its unit. "Create" SHALL create the goal note (see "Goal names") with the chosen
properties in its frontmatter and show its card. "Year", "Quarter" and "Month" SHALL write the period
property; "Custom range" SHALL write the start and end properties. "Edit goal" in the goal menu SHALL
open the same dialog for an existing goal, with its name; "Save" SHALL write the changed properties
and, when the name was changed, rename the goal (see "Renaming a goal"). A name that is not allowed
SHALL keep the dialog open and change nothing.

#### Scenario: Quarterly goal
- **GIVEN** today is 2026-12-19 and the property names are the English defaults
- **WHEN** the user opens "New goal", types `Ship v2`, chooses the quarter Q1 2027 and clicks "Create"
- **THEN** `Ship v2.md` is created in the goal folder with the frontmatter `period: 2027-Q1`

#### Scenario: Current quarter preset
- **GIVEN** today is 2026-12-19
- **WHEN** the user opens "New goal"
- **THEN** "Quarter" is chosen with Q4 2026

#### Scenario: Custom range with a target
- **WHEN** the user creates the goal `Read 12 books` with "Custom range" from 2027-01-15 to 2027-10-31, the target 12 and the unit `books`
- **THEN** the note's frontmatter has `start: 2027-01-15`, `end: 2027-10-31`, `target: 12` and `unit: books`, and no period property

#### Scenario: No period
- **WHEN** the user creates the goal `Learn piano` with the period "None" and no target
- **THEN** `Learn piano.md` is created without frontmatter

#### Scenario: Invalid target
- **WHEN** the user enters the target `0` and clicks "Create"
- **THEN** a notice says the target must be a number above zero and the dialog stays open

#### Scenario: Edit a goal
- **GIVEN** the goal `Ship v2` has `period: 2027-Q1`
- **WHEN** the user chooses "Edit goal", changes the period to "Custom range" ending 2027-04-10 and clicks "Save"
- **THEN** the note's frontmatter has `end: 2027-04-10` and no period property

#### Scenario: Rename in Edit goal
- **GIVEN** the goal `Ship v2` with `period: 2027-Q1` and the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user chooses "Edit goal", changes the name to `Ship 2.0` and the quarter to Q2 and clicks "Save"
- **THEN** the note is `Ship 2.0.md` with `period: 2027-Q2`, and the line reads `- [ ] a [goal::[[Ship 2.0]]]`

#### Scenario: Name not allowed in Edit goal
- **GIVEN** the goals `Ship v2` and `Learn piano`
- **WHEN** the user changes the name of `Ship v2` in "Edit goal" to `Learn piano` or `Ship #2`, or empties it, and clicks "Save"
- **THEN** a notice says why the name is not allowed, the dialog stays open and the note is unchanged

### Requirement: Renaming a goal

"Rename goal" SHALL ask for the new name, with the rules of "Goal names", and rename the goal note,
keeping its folder, as does a changed name in "Edit goal" (see "New goal dialog"). Afterwards every task and subtask that named the goal SHALL name it under the new
name, whether or not Obsidian updates internal links automatically. Renaming SHALL NOT be an undo
step.

#### Scenario: Rename
- **GIVEN** the tasks `- [ ] a [goal::[[Ship v2]]]` in `Work` and `- [ ] b [goal::[[Ship v2]]]` in `Plugin`
- **WHEN** the user renames the goal `Ship v2` to `Ship 2.0`
- **THEN** the note is `Ship 2.0.md`, and the lines read `- [ ] a [goal::[[Ship 2.0]]]` and `- [ ] b [goal::[[Ship 2.0]]]`

#### Scenario: Link updates turned off
- **GIVEN** Obsidian's "Automatically update internal links" is off and the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user renames the goal `Ship v2` to `Ship 2.0` in the plugin
- **THEN** the line reads `- [ ] a [goal::[[Ship 2.0]]]`

#### Scenario: Invalid new name
- **WHEN** the user renames the goal `Ship v2` to `Ship #2`
- **THEN** a notice names the characters that are not allowed and the goal keeps its name
