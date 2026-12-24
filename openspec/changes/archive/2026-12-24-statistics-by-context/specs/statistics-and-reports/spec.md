# statistics-and-reports Delta

## ADDED Requirements

### Requirement: Completed by contexts

While there are contexts, the "Completed by" card SHALL have the tab "Contexts" between "Tags" and
"Weekdays"; without contexts the tab SHALL NOT be shown, and "Lists" SHALL be shown if it was
chosen. "Contexts" SHALL show each context that has tasks completed in the shown period, most first
and by name on a tie, with its icon, a bar in its color relative to the highest count and its count,
followed by "Unassigned" with the completed tasks that belong to no context, if there are any. A task
SHALL count in each context it belongs to (see contexts "Tasks in a context"). With no completed task
in the period the tab SHALL show the empty message of the other tabs. A click on a row SHALL choose
that context or "Unassigned" as in "My contexts", and clear the choice if it is the chosen one; the
row of the chosen one SHALL be highlighted.

#### Scenario: Completed tasks per context
- **GIVEN** the contexts `Home` (tag `home`) and `Work` (tag `work`), and in the shown period the completed tasks `a #work`, `b #work/client`, `c #home #work`, `d` with the completed subtask `d1 #work`, and `e`
- **WHEN** the tab "Contexts" is shown
- **THEN** it lists `Work` with 4 and a full bar, `Home` with 1 and "Unassigned" with 1, both with a bar a quarter as long

#### Scenario: Context without completed tasks
- **GIVEN** the contexts `Home` and `Work`, and only tasks tagged `#work` completed in the shown period
- **THEN** "Contexts" lists only `Work`

#### Scenario: No contexts
- **GIVEN** there are no contexts
- **THEN** the card shows only the tabs "Lists", "Tags" and "Weekdays"

#### Scenario: Last context deleted
- **GIVEN** the tab "Contexts" is shown and `Work` is the only context
- **WHEN** the user deletes `Work`
- **THEN** the tab "Lists" is shown

#### Scenario: Nothing completed by context
- **GIVEN** the interface is English, the context `Work`, and nothing was completed in the shown period
- **THEN** "Contexts" reads "Nothing completed in this period"

#### Scenario: Choose a context from its row
- **GIVEN** the tab "Contexts" lists `Work`, `Home` and "Unassigned", and no task belongs to two contexts
- **WHEN** the user clicks the row `Work`
- **THEN** `Work` is chosen in "My contexts", every figure counts only tasks in `Work`, and the tab lists only `Work`, highlighted
- **WHEN** the user clicks the row `Work` again
- **THEN** no context is chosen and the tab lists all three rows

#### Scenario: Choose Unassigned from its row
- **WHEN** the user clicks the row "Unassigned"
- **THEN** "Unassigned" is chosen in "My contexts" and every figure counts only tasks that belong to no context

#### Scenario: Context row tooltip
- **GIVEN** the interface is English and no context is chosen
- **THEN** the row `Work` has the tooltip "Show only tasks in Work" and the row "Unassigned" the tooltip "Show only tasks that belong to no context"

#### Scenario: Leave repeating tasks out of the contexts
- **GIVEN** the context `Home`, and in the shown period 3 completed copies of a repeating task `#home` and the completed task `Fix tap #home`
- **WHEN** the user turns "Include repeating tasks" off
- **THEN** "Contexts" shows `Home` with 1

## MODIFIED Requirements

### Requirement: Completed by tags and weekdays

The "Completed by" card SHALL have the tabs "Lists" (shown first; see "Quadrant distribution and
list progress"), "Tags", "Contexts" (see "Completed by contexts") and "Weekdays", the chosen tab kept until the view is closed. "Tags" SHALL
show the 8 tags with the most tasks completed in the shown period, most first and by name on a tie,
each with a bar relative to the highest count and its count; a task SHALL count for each of its
tags, including a tag that only one of its subtasks has, and a nested tag SHALL count as it is
written. If more tags have completed tasks, a line SHALL give their number. "Weekdays" SHALL show a
bar and a count for each weekday from Monday to Sunday with the tasks completed on that weekday in
the period. With no completed task in the period, both tabs SHALL show an empty message instead.

#### Scenario: Top tags
- **GIVEN** in December 2026 the completed tasks `a #x #y`, `b #x` and `c` with the completed subtask `c1 #y`
- **WHEN** the tab "Tags" is shown for "Dec 2026"
- **THEN** it lists `#x` with 2 and `#y` with 2, `#x` first, both with a full bar

#### Scenario: More than 8 tags
- **GIVEN** the interface is English and completed tasks with 11 different tags in the shown period
- **THEN** "Tags" lists 8 tags, followed by "and 3 more tags"

#### Scenario: Nested tag
- **GIVEN** the completed task `a #work/client` in the shown period
- **THEN** "Tags" lists `#work/client` with 1 and no row `#work`

#### Scenario: Weekdays
- **GIVEN** in the week from Monday 2026-12-14 three tasks were completed on Monday and one on Thursday
- **WHEN** the tab "Weekdays" is shown for that week
- **THEN** Monday shows 3 with a full bar, Thursday 1 with a bar a third as long, and the other days 0

#### Scenario: Nothing completed
- **GIVEN** the interface is English and nothing was completed in the shown period
- **THEN** "Tags" and "Weekdays" read "Nothing completed in this period"

#### Scenario: Tab kept for the session
- **GIVEN** the user chose the tab "Weekdays"
- **WHEN** the user switches to "All" and back to "Statistics"
- **THEN** "Weekdays" is still shown

### Requirement: Repeating tasks in the breakdowns

The "Completed by" card SHALL have a switch "Include repeating tasks", on by default and kept until
the view is closed. While it is off, completed tasks that have a repeat rule SHALL be left out of the
tasks completed in the period on every tab. Every other figure of "Statistics" and every report
SHALL always count them.

#### Scenario: Leave out a daily habit
- **GIVEN** in the shown period the task `Water plants #home 🔁 every day` was completed on 20 days and the task `Fix tap #home` once
- **THEN** "Tags" shows `#home` with 21
- **WHEN** the user turns "Include repeating tasks" off
- **THEN** "Tags" shows `#home` with 1, and the period summary still counts 21

#### Scenario: Lists tab
- **GIVEN** the list `Home` with 3 open tasks, and in the shown period 20 completed copies of a repeating task and 1 other completed task
- **WHEN** "Include repeating tasks" is off
- **THEN** the row of `Home` counts 1 done in the period and its bar is at 25%
