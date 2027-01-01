## ADDED Requirements

### Requirement: Drag to create in the schedule

In the blocks layout of "Schedule", pressing the mouse or pen on the empty part of the day and dragging SHALL show a
dashed block from the press to the pointer, with its range, snapped to "Timeline step" (to 5 minutes while Alt is held)
and at least one step long; dragging upwards SHALL make the press the end. Releasing SHALL open "New task" with the
shown day, the block's start as time and its length as estimate, and otherwise the defaults of a click on the empty
part of the day (see "Clicks in the blocks layout"). The dashed block SHALL stay until the dialog closes. Escape while
dragging SHALL cancel it. A movement of less than one step SHALL count as a click. On touch devices a drag on the empty
part of the day SHALL scroll the board.

#### Scenario: Drag from 14:00 to 15:30
- **GIVEN** the step is 15 minutes and "Schedule" shows 2026-12-19 in the blocks layout
- **WHEN** the user presses at 14:05 on the empty part of the day and drags to 15:25
- **THEN** a dashed block reads `14:00–15:30`
- **WHEN** the user releases the mouse
- **THEN** "New task" opens with the date 2026-12-19, the time 14:00 and the estimate 1h30m

#### Scenario: Drag upwards
- **GIVEN** the step is 15 minutes
- **WHEN** the user presses at 11:00 and drags up to 10:20
- **THEN** the dashed block reads `10:15–11:00`

#### Scenario: Short movement is a click
- **GIVEN** the step is 15 minutes
- **WHEN** the user presses at 09:40 and releases at 09:44
- **THEN** "New task" opens with the time 09:30 and no estimate

#### Scenario: Cancel with Escape
- **WHEN** the user drags on the empty part of the day and presses Escape before releasing
- **THEN** the dashed block disappears and no dialog opens
