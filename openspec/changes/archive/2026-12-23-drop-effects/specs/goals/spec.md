## ADDED Requirements

### Requirement: Dropping tasks on a goal card

A task or batch selection dropped on the card of a goal that is not past SHALL be linked to that goal, with the notice
"Linked 1 task to "<goal>"" and as one undo step; the goals it was linked to stay, and a subtask stays where it is. The
card SHALL be highlighted while a task is dragged over it. A task that is linked to the goal already SHALL stay unchanged.
Past goals SHALL refuse a dragged task.

#### Scenario: Drop on another goal
- **GIVEN** the goals `Ship` and `Learn`, and the task `a` and the subtask `s` linked to `Ship`
- **WHEN** the user drags the rows of `a` and `s` from the card of `Ship` onto the card of `Learn`
- **THEN** both are linked to `Ship` and `Learn`, `s` is still a subtask, and the notice reads "Linked 1 task to "Learn""

#### Scenario: Past goal
- **GIVEN** the reached goal `Old`, shown under "Past"
- **WHEN** the user drags a task over its card
- **THEN** nothing is marked

## MODIFIED Requirements

### Requirement: Next tasks of a goal

The card SHALL list the goal's open work items that are not repeating as task rows, ordered by date
(earliest first, undated last), at first up to 3, with "Show N more" to show the rest and "Show
fewer" to return. A row SHALL behave like on the boards: its circle completes it, a click opens the
drawer (for a subtask, the drawer of its parent task), and it shows its date and its list. A right-click or
long-press on a row, and its `⋯` button on hover or focus, SHALL open the task's menu, not the goal's.
On devices with a fine pointer a row SHALL be draggable, onto another goal's card and into the sidebar.

#### Scenario: Next three
- **GIVEN** the goal `Ship v2` has the open work items `a 📅 2026-12-22`, `b 📅 2026-12-20`, `c` (undated), `d 📅 2026-12-21` and `e 📅 2027-01-05`
- **THEN** its card lists `b`, `d` and `a`, and "Show 2 more"

#### Scenario: Show more
- **WHEN** the user clicks "Show 2 more"
- **THEN** the card lists `b`, `d`, `a`, `e` and `c`, and "Show fewer"

#### Scenario: Complete from the card
- **GIVEN** the card of `Ship v2` reads "1 of 3 tasks" and lists the open task `b`
- **WHEN** the user clicks the circle of `b`
- **THEN** `b` is completed and the card reads "2 of 3 tasks"

#### Scenario: Menu of a task row
- **GIVEN** the card of `Ship v2` lists the open task `b`
- **WHEN** the user right-clicks `b` or clicks its `⋯` button
- **THEN** the task menu of `b` opens
- **WHEN** the user right-clicks the card outside its task rows
- **THEN** the goal menu opens

#### Scenario: Long-press on a task row
- **GIVEN** a touch device and the card of `Ship v2` listing the open task `b`
- **WHEN** the user long-presses `b`
- **THEN** only the task menu of `b` opens

#### Scenario: Subtask as a work item
- **GIVEN** the subtask `Write changelog` of the task `Release` is a work item of `Ship v2`
- **WHEN** the user clicks its row on the card
- **THEN** the drawer opens the task `Release`
