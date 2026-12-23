## MODIFIED Requirements

### Requirement: Opening the dialog

The dialog SHALL open from the header's `+`, `N`, the sidebar's `+`, the `+` buttons and "New task"
menu items of sections, day cards and columns, empty schedule slots, the command "Quick add task"
(which works without the Quiet Tasks view being open), "Add to Quiet Tasks" and "Add task about this note" (see
task-capture) and links that add a task (see obsidian-links "Adding from a link"), which also work
without the view. The title input SHALL have focus.

#### Scenario: Command without the view
- **GIVEN** the Quiet Tasks view is not open
- **WHEN** the user runs "Quick add task"
- **THEN** the dialog opens with the first list selected

#### Scenario: Title has focus
- **WHEN** the user clicks `+` in the header
- **THEN** the "New task" dialog opens with the focus in the title input

#### Scenario: Sidebar plus
- **WHEN** the user clicks `+` in the sidebar
- **THEN** the "New task" dialog opens

#### Scenario: Menu item of a section
- **WHEN** the user chooses "New task" in the `⋯` menu of the list `Home`
- **THEN** the "New task" dialog opens with the list `Home`

#### Scenario: Empty schedule slot
- **WHEN** the user clicks an empty slot of the schedule
- **THEN** the "New task" dialog opens

#### Scenario: From a note
- **WHEN** the user chooses "Add to Quiet Tasks" on the line `Send the slides` of `Meeting notes`
- **THEN** the "New task" dialog opens with that title, the source link `[[Meeting notes]]` and the focus in the title

#### Scenario: From a link
- **WHEN** the link `obsidian://quiet-tasks?add=Buy%20milk` is opened and adding without asking is off
- **THEN** the "New task" dialog opens with the title `Buy milk`
