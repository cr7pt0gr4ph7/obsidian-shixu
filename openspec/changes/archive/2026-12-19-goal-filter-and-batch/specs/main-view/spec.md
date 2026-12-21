## ADDED Requirements

### Requirement: Goal filter

Clicking a goal chip on a task or subtask row SHALL filter the task boards to the tasks that name
that goal or have a subtask naming it, with the same clicks as tag chips (see "Filtering from a task
row"): a click replaces the active tag, list and goal filters or clears the filter if it is the only
one, Shift adds or removes it, and Ctrl (Cmd on macOS) sets a negative filter, which hides the tasks
that name the goal themselves. With several goal filters a task SHALL be shown if it matches all of
them. Active goal filters SHALL be shown as removable pills, `◎ Goal ×` and `-◎ Goal ×`, after the tag
and list pills, and "Remove all filters" SHALL remove them. A goal chip SHALL have the tooltip "Show
only tasks for Goal", or "Show only tasks not for Goal" while Ctrl or Cmd is held. Chips of unknown
goals SHALL NOT filter.

#### Scenario: Filter by goal across lists
- **GIVEN** "My week" shows `a [goal::[[Ship v2]]]` of the list `Work`, `b [goal::[[Ship v2]]]` of the list `Plugin` and `c` without a goal
- **WHEN** the user clicks the chip `◎ Ship v2` on the row of `a`
- **THEN** all boards show `a` and `b` but not `c`, and the filter bar shows `◎ Ship v2 ×`

#### Scenario: Task shown through a subtask
- **GIVEN** the task `Release` without a goal has the subtask `Write changelog [goal::[[Ship v2]]]`
- **WHEN** the goal filter `Ship v2` is active
- **THEN** `Release` is shown

#### Scenario: Click again clears
- **GIVEN** the goal filter `Ship v2` is the only filter
- **WHEN** the user clicks the chip `◎ Ship v2` on a row
- **THEN** the filter is cleared

#### Scenario: Add with Shift
- **GIVEN** "My day" is filtered to `#x`
- **WHEN** the user Shift+clicks the chip `◎ Ship v2`
- **THEN** the filters `#x` and `◎ Ship v2` are active, and only tasks tagged `#x` that name `Ship v2` are shown

#### Scenario: Two goals
- **GIVEN** the tasks `a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]` and `b [goal::[[Ship v2]]]`
- **WHEN** the goal filters `Ship v2` and `Learn Rust` are active
- **THEN** only `a` is shown

#### Scenario: Exclude a goal
- **GIVEN** "My day" shows `a [goal::[[Ship v2]]]` and `b`
- **WHEN** the user Ctrl+clicks the chip `◎ Ship v2`
- **THEN** only `b` is shown and the filter bar shows `-◎ Ship v2 ×`

#### Scenario: Remove with the pill
- **GIVEN** "My day" is filtered to `◎ Ship v2` and `Work`
- **WHEN** the user clicks the pill `◎ Ship v2 ×`
- **THEN** only the filter `Work` stays active

#### Scenario: Tooltips
- **GIVEN** the interface is English
- **THEN** the chip `◎ Ship v2` has the tooltip "Show only tasks for Ship v2", and "Show only tasks not for Ship v2" while Ctrl is held

#### Scenario: Remove all filters
- **GIVEN** "My day" is filtered to `◎ Ship v2` and `#x`
- **WHEN** the user clicks the filter icon at the start of the filter bar
- **THEN** no filter is active

#### Scenario: Unknown goal
- **GIVEN** the task `a [goal::[[Old goal]]]` with no such note
- **WHEN** the user clicks its dimmed chip
- **THEN** no filter is set

### Requirement: Goal filter presets new tasks

While goal filters are active, "New task" opened with the `+` button of the header or `N` SHALL have
the goals of the positive goal filters chosen, in addition to the other context defaults.

#### Scenario: New task for the filtered goal
- **GIVEN** "My week" is filtered to `◎ Ship v2`
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the goal `Ship v2` chosen

#### Scenario: Negative filter presets nothing
- **GIVEN** "My week" is filtered to `-◎ Ship v2`
- **WHEN** the user presses `N`
- **THEN** "New task" opens with no goal chosen
