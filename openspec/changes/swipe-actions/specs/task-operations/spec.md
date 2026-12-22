## ADDED Requirements

### Requirement: Undo notice on touch devices

On touch devices, after the user completes, fails, reopens, reschedules, moves to another list,
shelves, unshelves or deletes one or more tasks from a task row (its circle, a swipe or the task
menu) or from the batch bar, the plugin SHALL show a notice for 6 seconds that names the action
and has an "Undo" button. Tapping "Undo" SHALL undo that step as Ctrl/Cmd+Z does (see "Undo access
and scope") and close the notice. A notice SHALL be shown only for actions that made an undo step,
and a newer notice SHALL replace an older one. On devices with a fine pointer no such notice SHALL
be shown.

#### Scenario: Undo a swiped completion
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user completes `a` by swiping
- **THEN** a notice names the completion of `a` and has an "Undo" button
- **WHEN** the user taps "Undo"
- **THEN** `a` is open again and the notice closes

#### Scenario: Undo a deletion from the menu
- **GIVEN** a touch device and the task `a`
- **WHEN** the user long-presses `a`, chooses "Delete" and taps "Undo" in the notice
- **THEN** `a` is back in its list

#### Scenario: Notice after a batch action
- **GIVEN** a touch device and three tasks selected in batch mode
- **WHEN** the user taps "Tomorrow" in the batch bar and then "Undo" in the notice
- **THEN** all three tasks have their earlier dates again

#### Scenario: Notice goes away
- **GIVEN** a touch device
- **WHEN** the user completes `a` and waits 6 seconds
- **THEN** the notice is gone, and "Undo: …" in the header's `⋯` menu still undoes the completion

#### Scenario: Newer notice replaces the older
- **GIVEN** a touch device
- **WHEN** the user completes `a` and right after it `b`
- **THEN** one notice is shown, for `b`, and its "Undo" reopens `b` only

#### Scenario: No change, no notice
- **GIVEN** a touch device, today is 2026-12-05 and the task `a` is dated 2026-12-05
- **WHEN** the user chooses "Move to today" in the menu of `a`
- **THEN** no notice with "Undo" is shown

#### Scenario: Desktop shows no undo notice
- **GIVEN** a device with a fine pointer
- **WHEN** the user completes `a` with its circle
- **THEN** no notice with an "Undo" button is shown
