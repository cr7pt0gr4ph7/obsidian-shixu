## ADDED Requirements

### Requirement: Recently deleted on phones

On phones "Recently deleted" SHALL be reachable with the "Activity" button of the sidebar drawer and then in
the `⋯` menu, where the header's view switch is found on phones (see activity-log "Views of Activity").
Its `⋯` menu SHALL offer the views of "Activity", "Empty recently deleted" (while deleted tasks are kept) and undo, and
none of the other secondary actions. Each row SHALL show its "Restore", "Delete forever" and `⋯` buttons
without hovering.

#### Scenario: Open from the drawer
- **WHEN** the user taps the menu button, the "Activity" button and then "Recently deleted" in the `⋯` menu
- **THEN** the drawer is closed and "Recently deleted" is shown

#### Scenario: Menu in Recently deleted
- **GIVEN** "Recently deleted" lists two tasks on a phone
- **WHEN** the user opens `⋯`
- **THEN** the menu offers, under the heading "View mode", "Changes" and "Recently deleted" with the check mark, then "Empty recently deleted" and, while undo is possible, "Undo: …", and no sort, batch or groups entries

#### Scenario: Restore on a phone
- **GIVEN** the view is 400 pixels wide and "Recently deleted" lists `a`
- **WHEN** the user taps "Restore" on the row of `a`
- **THEN** `a` is back in its list
