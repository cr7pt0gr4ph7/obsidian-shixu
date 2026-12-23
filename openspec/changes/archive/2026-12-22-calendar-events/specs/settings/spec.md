## MODIFIED Requirements

### Requirement: View preferences

Layout choices made in the view SHALL be saved as settings: sort mode, "Hide completed" per section
group, the "All" layout, the layouts of "My day" and "My week", the day span of "My day", list and tag tree display, collapsed sidebar
groups, sidebar width, list order, automatically assigned list colors and colors and icons saved by
earlier versions, pinned lists and tags, the "Groups" toggle, whether task rows show tags and lists, and whether calendar events are shown.

#### Scenario: Preferences survive a restart
- **GIVEN** the user collapsed "Tags" and chose "7 days" in "My day"
- **WHEN** Obsidian restarts
- **THEN** "Tags" is still collapsed and "My day" shows 7 days

#### Scenario: Board preferences survive a restart
- **GIVEN** the user chose the kanban layout for "All", the sort mode "Manual" and turned "Hide completed" off in "My day"
- **WHEN** Obsidian restarts
- **THEN** "All" uses the kanban layout, the sort mode is "Manual" and "My day" shows completed tasks

#### Scenario: Sidebar preferences survive a restart
- **GIVEN** the user resized the sidebar, showed lists as a tree, reordered the lists, changed the color and icon of `Work` and pinned `Work` and `#urgent`
- **WHEN** Obsidian restarts
- **THEN** the sidebar has the same width, tree display, list order, appearance of `Work` and favorites

#### Scenario: Planning board layouts survive a restart
- **GIVEN** the user chose the board layout in "My week" and left "My day" in the list layout
- **WHEN** Obsidian restarts
- **THEN** "My week" shows the timeline and "My day" shows day cards

#### Scenario: Events choice survives a restart
- **GIVEN** the user chose "Hide events" in "My day"
- **WHEN** Obsidian is restarted
- **THEN** the planning boards still hide calendar events
