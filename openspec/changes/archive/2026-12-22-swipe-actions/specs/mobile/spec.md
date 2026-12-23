## ADDED Requirements

### Requirement: Swipe to complete

On touch devices, swiping a task row to the right SHALL move the row with the finger and uncover a
strip with a check mark and "Complete", or "Reopen" for a completed or failed task. Past 72 pixels
the strip SHALL turn solid green and the device SHALL vibrate briefly. Releasing past 72 pixels
SHALL act like tapping the row's circle (see task-rows "Row actions"); releasing earlier SHALL
move the row back and change nothing. A swipe SHALL NOT open the detail drawer.

#### Scenario: Complete by swiping
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user swipes the row of `a` 100 pixels to the right and lifts the finger
- **THEN** `a` is completed and the detail drawer stays closed

#### Scenario: Strip while swiping
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user has moved the row of `a` 40 pixels to the right
- **THEN** a strip with "Complete" shows left of the row
- **WHEN** the user moves on to 80 pixels
- **THEN** the strip is solid green

#### Scenario: Short swipe to the right
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user swipes the row of `a` 50 pixels to the right and lifts the finger
- **THEN** the row moves back and `a` stays open

#### Scenario: Swiping back before lifting
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user moves the row of `a` 100 pixels to the right, back to 30 pixels and lifts the finger
- **THEN** `a` stays open

#### Scenario: Reopen by swiping
- **GIVEN** a touch device and the completed task `a`
- **WHEN** the user swipes the row of `a` 100 pixels to the right
- **THEN** the strip reads "Reopen" and `a` is open again

#### Scenario: Swipe a subtask
- **GIVEN** a touch device and the expanded task `a` with the open subtask `b`
- **WHEN** the user swipes the row of `b` 100 pixels to the right
- **THEN** `b` is completed and `a` stays open

### Requirement: Swipe tray

On touch devices, swiping a task row to the left SHALL move the row with the finger and reveal a
tray at the row's right end with a `⋯` button. Releasing after more than 40 pixels SHALL leave the
tray open; releasing earlier SHALL move the row back. Tapping `⋯` SHALL close the tray and open
the task menu (see task-rows "Task menu"). The tray SHALL close without any change when the user
taps anywhere else, including the row itself, when the board scrolls, when a swipe starts on
another row, or when the row is swiped back to the right. At most one tray SHALL be open.

#### Scenario: Reveal the tray
- **GIVEN** a touch device and the task `a`
- **WHEN** the user swipes the row of `a` 80 pixels to the left and lifts the finger
- **THEN** the row stays moved to the left with a `⋯` button at its right end, and `a` is unchanged

#### Scenario: Open the menu from the tray
- **GIVEN** the tray of `a` is open
- **WHEN** the user taps `⋯`
- **THEN** the task menu of `a` opens and the tray closes

#### Scenario: Short swipe to the left
- **GIVEN** a touch device and the task `a`
- **WHEN** the user swipes the row of `a` 30 pixels to the left and lifts the finger
- **THEN** the row moves back and no tray is shown

#### Scenario: Tap the row to close the tray
- **GIVEN** the tray of `a` is open
- **WHEN** the user taps the row of `a`
- **THEN** the tray closes and the detail drawer does not open

#### Scenario: Scrolling closes the tray
- **GIVEN** the tray of `a` is open
- **WHEN** the user scrolls the board
- **THEN** the tray closes

#### Scenario: One tray at a time
- **GIVEN** the tray of `a` is open
- **WHEN** the user swipes the row of `b` to the left
- **THEN** the tray of `a` closes and the tray of `b` opens

#### Scenario: Tray of a subtask
- **GIVEN** a touch device and the expanded task `a` with the subtask `b`
- **WHEN** the user swipes the row of `b` to the left and taps `⋯`
- **THEN** the task menu of `b` opens

### Requirement: Swipe recognition

A touch on a task row SHALL become a swipe when one finger has moved 10 pixels and its horizontal
distance is more than 1.5 times its vertical distance; otherwise the touch SHALL be left to
scrolling and SHALL NOT become a swipe later. A touch that starts within 24 pixels of the left or
right edge of the screen SHALL NOT become a swipe. A recognized swipe SHALL cancel the long press,
SHALL NOT scroll the board, and the tap that ends it SHALL NOT act on the row, its circle, chips
or links. While the system asks for reduced motion, the row SHALL follow the finger but SHALL move
back or away without animation.

#### Scenario: Vertical scroll over rows
- **GIVEN** a touch device
- **WHEN** the user moves a finger 100 pixels down and 20 pixels to the right over a task row
- **THEN** the board scrolls, the row does not move sideways and the task is unchanged

#### Scenario: Diagonal movement
- **GIVEN** a touch device
- **WHEN** the user moves a finger 100 pixels to the right and 80 pixels down over a task row
- **THEN** the task is not completed

#### Scenario: Scroll that turns sideways
- **GIVEN** a touch device
- **WHEN** the user moves a finger 60 pixels down over a task row and then 120 pixels to the right without lifting it
- **THEN** the task is not completed and no tray opens

#### Scenario: Touch at the screen edge
- **GIVEN** a touch device and a task row that reaches the left edge of the screen
- **WHEN** the user starts a swipe to the right 10 pixels from the left edge of the screen
- **THEN** the row does not move and the task is not completed

#### Scenario: No long press during a swipe
- **GIVEN** a touch device
- **WHEN** the user moves a row 30 pixels to the right and holds it there for a second
- **THEN** no task menu opens

#### Scenario: Swipe starting on a tag chip
- **GIVEN** a touch device and the task `a #work`
- **WHEN** the user swipes the row 100 pixels to the right starting on the chip `#work`
- **THEN** `a` is completed and no tag filter is set

#### Scenario: Reduced motion
- **GIVEN** a touch device that asks for reduced motion
- **WHEN** the user swipes a row 50 pixels to the right and lifts the finger
- **THEN** the row is back in place at once, without sliding

### Requirement: Where swipes apply

Swipes on task rows SHALL apply only while the primary pointer is coarse, "Swipe actions on task
rows" is on (see settings "General settings") and the row is a task row or subtask row in the
Quiet Tasks view. They SHALL NOT apply in batch mode, while a title is edited in place, to rows inside a
board that scrolls sideways, to calendar entries of "My month", to tasks placed on a timeline, or
in the today panel. Where swipes do not apply, a horizontal movement SHALL do what it did before.
The long press SHALL keep opening the task menu everywhere.

#### Scenario: Mouse on a narrow window
- **GIVEN** a desktop window 400 pixels wide with a mouse
- **WHEN** the user presses on a row and moves the mouse to the right
- **THEN** the row is dragged as before and the task is not completed

#### Scenario: Tablet in the wide layout
- **GIVEN** a tablet 1000 pixels wide showing "My day"
- **WHEN** the user swipes a row 100 pixels to the right
- **THEN** the task is completed

#### Scenario: Board that scrolls sideways
- **GIVEN** a tablet showing "All" in the board layout with more columns than fit
- **WHEN** the user moves a finger 100 pixels to the left over a task row
- **THEN** the board scrolls sideways and no tray opens

#### Scenario: Batch mode
- **GIVEN** a touch device and batch mode is on
- **WHEN** the user swipes a row 100 pixels to the right
- **THEN** the task is not completed and no strip is shown

#### Scenario: Setting turned off
- **GIVEN** a touch device and "Swipe actions on task rows" is off
- **WHEN** the user swipes a row 100 pixels to the right or to the left
- **THEN** the task is not completed and no tray opens

#### Scenario: Month calendar
- **GIVEN** a touch device showing "My month"
- **WHEN** the user moves a finger sideways over a task in a day cell
- **THEN** the task is not completed and no tray opens

#### Scenario: Long press still opens the menu
- **GIVEN** a touch device and "Swipe actions on task rows" is on
- **WHEN** the user holds a task row for 500 ms without moving
- **THEN** the task menu opens
