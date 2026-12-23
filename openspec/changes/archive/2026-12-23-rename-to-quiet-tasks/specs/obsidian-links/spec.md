## MODIFIED Requirements

### Requirement: Link action

The plugin SHALL handle links of the form `obsidian://quiet-tasks?<parameters>`, opened from any app,
web page or note. Obsidian's `vault` parameter SHALL choose the vault as for Obsidian's own links. A
link with `add` SHALL add a task (see "Adding from a link"); any other link SHALL open the view (see
"Opening from a link"). Parameter names SHALL be matched exactly; unknown parameters SHALL be ignored.
Links SHALL work on desktop, phones and tablets alike.

#### Scenario: Link from a launcher
- **GIVEN** Obsidian is running with the vault `Notes`
- **WHEN** a launcher opens `obsidian://quiet-tasks?vault=Notes&section=day`
- **THEN** Obsidian comes to the front and the Quiet Tasks view shows "My day"

#### Scenario: Unknown parameter
- **WHEN** a link `obsidian://quiet-tasks?section=day&utm_source=x` is opened
- **THEN** the view shows "My day"
