## ADDED Requirements

### Requirement: Goals of a list

A list file MAY name goals in its frontmatter under the list goal property (`goal` by default, see
settings "List goal property name"): one wikilink in quotes, `goal: "[[Ship v2]]"`, or a list of
them. A plain name without brackets SHALL be read as a link to the note of that name. Each link SHALL
belong to the goal whose note Obsidian resolves it to; links that resolve to no goal note SHALL be
ignored and kept. The property SHALL be read whether or not "Store list appearance in frontmatter" is
on.

#### Scenario: One goal
- **GIVEN** the goal `Ship v2` and the list file `Website.md` with the frontmatter `goal: "[[Ship v2]]"`
- **THEN** the list `Website` is linked to the goal `Ship v2`

#### Scenario: Several goals
- **GIVEN** `Website.md` has the frontmatter property `goal` with the list items `"[[Ship v2]]"` and `"[[Learn Rust]]"`
- **THEN** the list `Website` is linked to both goals

#### Scenario: Plain name
- **GIVEN** `Website.md` has the frontmatter `goal: Ship v2`
- **THEN** the list `Website` is linked to the goal `Ship v2`

#### Scenario: Unknown goal
- **GIVEN** `Website.md` has `goal: "[[Old goal]]"` and no such goal note exists
- **THEN** the list is linked to no goal and the file is not changed

#### Scenario: Appearance toggle is off
- **GIVEN** "Store list appearance in frontmatter" is off and `Website.md` has `goal: "[[Ship v2]]"`
- **THEN** the list `Website` is linked to the goal `Ship v2`

### Requirement: Goals in the list dialog

The list's dialog (opened with "Icon & color" in the list menu) SHALL offer a "Goals" input with
pills and suggestions like the drawer's (see goals "Goals in the drawer" and "Goal suggestions"),
showing the list's goals. "Apply" SHALL write the chosen goals into the list file's frontmatter under
the list goal property: one link as `goal: "[[Ship v2]]"`, several as a YAML list, none by removing
the property. Only that property's lines SHALL change. Applying SHALL be one undo step.

#### Scenario: Link a list
- **GIVEN** the goal `Ship v2` and the list file `Website.md` without frontmatter
- **WHEN** the user opens the dialog of `Website`, picks `Ship v2` under "Goals" and clicks "Apply"
- **THEN** `Website.md` starts with a frontmatter block holding `goal: "[[Ship v2]]"`, and its tasks are unchanged

#### Scenario: Unlink a list
- **GIVEN** `Website.md` has the frontmatter `color: teal` and `goal: "[[Ship v2]]"`
- **WHEN** the user removes the pill `Ship v2` in the dialog and clicks "Apply"
- **THEN** the frontmatter holds only `color: teal`

#### Scenario: Undo
- **WHEN** the user undoes after linking `Website` to `Ship v2`
- **THEN** `Website.md` is as it was before and the list is linked to no goal
