## ADDED Requirements

### Requirement: Global batch selection

With the setting "Batch selection" on "All views", batch mode SHALL keep one selection for all views: a task checked
in one view SHALL be checked in every other view that shows it, and switching views SHALL keep the selection and the
Shift+click anchor. The bar's "n selected" and the batch actions, from the bar, from the task menu of a selected row
or by dragging the selection, SHALL cover every selected task, also those the current board doesn't show. While
batch mode is on and a task is selected, the header SHALL show a chip "N tasks selected" ("1 task selected" for
one) next to the batch button, also where the button is folded into the menu. Leaving batch mode SHALL clear the
selection. Changing the setting SHALL clear the selection in both scopes; batch mode stays as it is.

#### Scenario: One selection for all views
- **GIVEN** the setting "Batch selection" is "All views", batch mode is on, and the task `a`, due today, is selected in "All"
- **WHEN** the user switches to "My day"
- **THEN** `a` is checked there and the bar shows "1 selected"

#### Scenario: Actions change tasks of other views
- **GIVEN** the setting "Batch selection" is "All views", and batch mode is on with the task `a`, due today, selected in "My day" and the undated task `b` selected in "All"
- **WHEN** the user clicks "Complete" in "My day"
- **THEN** both `a` and `b` are completed and the notice reads "Completed 2 tasks"

#### Scenario: Count in the header
- **GIVEN** the setting "Batch selection" is "All views" and batch mode is on
- **WHEN** the user selects two tasks
- **THEN** the header shows "2 tasks selected" next to the batch button, and no chip while nothing is selected

#### Scenario: No header count per view
- **GIVEN** the setting "Batch selection" is "Per view" and batch mode is on with two tasks selected
- **THEN** the header shows no "tasks selected" chip

#### Scenario: Changing the setting clears the selection
- **GIVEN** batch mode is on with a task selected
- **WHEN** the user changes "Batch selection" from "Per view" to "All views", or back
- **THEN** batch mode stays on and no task is selected

## MODIFIED Requirements

### Requirement: Batch selection per view

With the setting "Batch selection" on "Per view" (the default; see settings, "Customizations"), in batch mode each
view SHALL have a selection of its own: each section ("All", "My day", "My week", "My month",
"Schedule", "Matrix", "Unscheduled", "Recurring") and each list opened on its own. Selecting a task in one view SHALL
NOT select it in another view that shows it too. Switching to another view and back while batch mode stays on SHALL
keep the view's selection, and its Shift+click anchor, as they were. Leaving batch mode SHALL clear the selection of
every view, so turning it on again starts with nothing selected anywhere.

The bar's "n selected" and the batch actions, from the bar, from the task menu of a selected row or by dragging the
selection (see "Dragging a batch selection"), SHALL cover
only the selected tasks that are rows of the current board's cards, collapsed cards and collapsed groups of completed
tasks included, and the selected subtasks of such rows at any depth, also under a collapsed task. A selected task
that the board no longer shows (because it was rescheduled with the usual task menu, or a filter or search hides it)
SHALL stay selected, but SHALL NOT be counted or changed until the board shows it again. A task deleted with the
usual task menu SHALL leave the selection of every view.

#### Scenario: Selection kept when switching views
- **GIVEN** batch mode is on in "All" with the tasks `a` and `b` selected
- **WHEN** the user switches to "My day" and back to "All"
- **THEN** `a` and `b` are still checked and the bar shows "2 selected"

#### Scenario: Each view selects on its own
- **GIVEN** batch mode is on, and the task `a`, due today, is selected in "All"
- **WHEN** the user switches to "My day"
- **THEN** `a` is not checked there and the bar shows "0 selected"

#### Scenario: Leaving batch mode clears every view
- **GIVEN** batch mode is on with a task selected in "All" and another in "My day"
- **WHEN** the user leaves batch mode, turns it on again and visits both views
- **THEN** no task is selected in either view

#### Scenario: Actions skip tasks the board no longer shows
- **GIVEN** batch mode is on in "All" with the tasks `apple` and `bread` selected
- **WHEN** the user searches for "apple"
- **THEN** the bar shows "1 selected", and "Complete" completes only `apple`

#### Scenario: Dragging skips tasks the board no longer shows
- **GIVEN** batch mode is on in "All" with the tasks `apple pie`, `apple tart` and `bread` of `Home` selected, and a search for "apple"
- **WHEN** the user drags `apple pie` onto the list `Work` in the sidebar
- **THEN** `apple pie` and `apple tart` move to `Work` and `bread` stays in `Home`

#### Scenario: Hidden tasks count again once shown
- **GIVEN** batch mode is on in "All" with the tasks `apple` and `bread` selected, and a search for "apple"
- **WHEN** the user clears the search
- **THEN** `bread` is checked again and the bar shows "2 selected"

#### Scenario: Collapsed cards and tasks still count
- **GIVEN** batch mode is on in "All" with a task `p` and its subtask `s` selected
- **WHEN** the user collapses `p` and then the section of its list
- **THEN** the bar still shows "2 selected" and a batch action changes both
