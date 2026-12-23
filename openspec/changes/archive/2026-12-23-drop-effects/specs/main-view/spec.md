## ADDED Requirements

### Requirement: Notice when a change hides a task

When a change made through the plugin makes a task that the board showed disappear because of what narrows the board,
a notice SHALL name the task and what hides it: ""Call Bob" is hidden now: filter "#home"". The rule SHALL be the same
for every change (a drop, a move, an edit in the drawer or a dialog, a batch action), checked once after the change.
A notice SHALL be shown when all of this is true:

- the board showed the task (also as a subtask, or as a completed task of a collapsed "Completed" group) before the change and does not show it after it;
- the task still exists and its status (open, completed, failed) is the same;
- one of these hides it: the search ("no match for the search"), a tag, list or goal filter or a quick filter (its
  name), the matrix's "Actionable", the chosen context or "Unassigned", or, for a completed subtask that became a top-level
  task, "Hide completed";
- that filter would hide the task with its former dates and its former list too. So a task that a filter hides only
  because of its new day or list gives no notice: moving it there was the point of the change.

Several tasks hidden by one change SHALL give one notice with their number ("2 tasks are hidden now: …"); subtasks
hidden with their task are not counted. No notice SHALL be shown for a deleted, completed, failed or reopened task, for
a task that leaves the board without one of these reasons (moved to another list, day or card), for an undo, for a list
file changed outside the plugin, or when the user changes the search, a filter, the context or the board. Two views of
the same tasks SHALL NOT repeat the notice, and a view that is not visible SHALL NOT show one.

#### Scenario: Tag filter
- **GIVEN** the filter `#home` shows the task `p #home` with the subtask `s`, and `q #home`
- **WHEN** the user drops `s` on the left half of the line of `q`, which makes it a top-level task
- **THEN** `s` is no longer shown, and the notice reads ""s" is hidden now: filter "#home""

#### Scenario: Edited task
- **GIVEN** the search `buy` shows `Buy milk`
- **WHEN** the user renames the task to `Get milk`
- **THEN** the notice reads ""Get milk" is hidden now: no match for the search"

#### Scenario: Quick filter
- **GIVEN** the quick filter "Important" shows three tasks
- **WHEN** a change makes two of them unimportant
- **THEN** one notice reads "2 tasks are hidden now: filter "Important""

#### Scenario: Chosen context
- **GIVEN** the context "Work" with the tag `work` is chosen and shows `a #work`
- **WHEN** the user removes the tag from `a`
- **THEN** the notice reads ""a" is hidden now: context "Work""

#### Scenario: Completed subtask
- **GIVEN** "Hide completed" is on in "My day" and today's task shows the completed subtask `s`
- **WHEN** a change makes `s` a top-level task
- **THEN** the notice reads ""s" is hidden now: "Hide completed" is on"

#### Scenario: Moved on purpose
- **GIVEN** a list filter for `Home` and the quick filter "Today" show today's tasks of `Home`
- **WHEN** the user moves one to the list `Work`, one to another day, completes one and deletes one
- **THEN** none of them is shown any more, and no such notice is shown

#### Scenario: Undo and filters
- **GIVEN** a task was given the tag `x` and the filter `#x` is chosen afterwards
- **WHEN** the user undoes the tag, or the list file changes outside the plugin
- **THEN** the task is hidden without a notice
