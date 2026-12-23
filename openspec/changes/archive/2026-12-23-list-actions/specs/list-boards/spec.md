## MODIFIED Requirements

### Requirement: List layout

The list layout SHALL show one collapsible section per list in list order, with the list's icon (opens
"List details"), name, number of open tasks, a `+` button (new task in this list), a `⋯` menu and
the list menu on right-click. Clicking the section header SHALL collapse or expand it for the session.
While a context (or "Unassigned") is chosen, or a search, tag or quick filter (other than "All" and
"Favorites") is active, lists without matching tasks SHALL be hidden, and "No matches" SHALL be shown when no list is left. Each section SHALL accept dropped tasks, which move to that list.

#### Scenario: Filter hides empty lists
- **GIVEN** only the list `Work` has important tasks
- **WHEN** the user picks the quick filter "Important"
- **THEN** only the `Work` section is shown

#### Scenario: One section per list
- **GIVEN** the lists `Inbox`, `Work` and `Home`, in this order
- **WHEN** "All" is shown in the list layout
- **THEN** there is one section per list in the order `Inbox`, `Work`, `Home`, each header showing the list's icon, name, number of open tasks, a `+` button and a `⋯` button

#### Scenario: Section icon opens List details
- **WHEN** the user clicks the icon in the header of the `Work` section
- **THEN** "List details" opens for `Work` and the section is not collapsed

#### Scenario: New task from a section
- **WHEN** the user clicks `+` in the header of the `Home` section
- **THEN** "New task" opens with the list `Home` preset

#### Scenario: Section menu
- **WHEN** the user clicks `⋯` in the header of the `Home` section, or right-clicks the header
- **THEN** the list menu of `Home` opens

#### Scenario: Collapse a section
- **WHEN** the user clicks the header of the `Work` section
- **THEN** the tasks of `Work` are hidden
- **WHEN** the user clicks the header again
- **THEN** the tasks of `Work` are shown again

#### Scenario: Collapsed state is not saved
- **GIVEN** the user collapsed the `Work` section
- **WHEN** the user closes and reopens the Quiet Tasks view
- **THEN** the `Work` section is expanded

#### Scenario: Search hides empty lists
- **GIVEN** only the list `Work` has a task mentioning "invoice"
- **WHEN** the user searches for `invoice`
- **THEN** only the `Work` section is shown

#### Scenario: Tag filter hides empty lists
- **GIVEN** only the list `Home` has tasks tagged `#errand`
- **WHEN** the user picks the tag `#errand`
- **THEN** only the `Home` section is shown

#### Scenario: Chosen context hides empty lists
- **GIVEN** the context `Work` with the tag `work`, and only the list `Work` has tasks tagged `#work`
- **WHEN** the user chooses `Work`
- **THEN** only the `Work` section is shown

#### Scenario: All keeps empty lists
- **GIVEN** the list `Home` has no tasks to show
- **WHEN** the quick filter is "All", no context is chosen and no search or tag filter is active
- **THEN** the `Home` section is shown, with the line "Add task" and no task rows

#### Scenario: Drop on a section
- **GIVEN** a task in the list `Inbox`
- **WHEN** the user drops it on the `Work` section
- **THEN** the task is moved to the list `Work`
