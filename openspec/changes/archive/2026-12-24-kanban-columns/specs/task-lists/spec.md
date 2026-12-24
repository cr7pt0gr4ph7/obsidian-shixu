## ADDED Requirements

### Requirement: Layout and grouping in the frontmatter

While "Store list appearance in frontmatter" is on, the plugin SHALL read a list's layout and
groupings from the properties `layout` (`list`, `board` or `matrix`), `list-group-by` and
`board-group-by` (`status` or `list`) of its file's frontmatter, and SHALL write them there as soon
as the user switches the layout or the grouping of that list, keeping the rest of the frontmatter. A
missing or invalid value SHALL mean the List layout, the List layout grouped by list and the Board
layout grouped by status, and SHALL be left in the file. While the setting is off, the properties
SHALL be ignored and no file SHALL be changed for them.

#### Scenario: Written when switched
- **GIVEN** the setting is on and `Work.md` has the frontmatter `color: teal`
- **WHEN** the user switches `Work` to "Board", then to "By list"
- **THEN** the frontmatter of `Work.md` is `color: teal` and `layout: board`, then also `board-group-by: list`

#### Scenario: Read from the file
- **GIVEN** the setting is on and `Work.md` has `layout: list` and `list-group-by: status`
- **THEN** `Work` is shown in the List layout with one section per status group

#### Scenario: Invalid value
- **GIVEN** the setting is on and `Work.md` has `layout: grid` and `list-group-by: color`
- **THEN** `Work` is shown in the List layout grouped by list and the file is not changed

#### Scenario: Ignored while off
- **GIVEN** the setting is off and `Work.md` has `layout: board`
- **THEN** `Work` is shown in the layout saved in the settings
