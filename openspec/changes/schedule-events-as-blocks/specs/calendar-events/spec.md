## MODIFIED Requirements

### Requirement: Events in Schedule

"Schedule" SHALL show the day's all-day events at the top of "All day / no time", before the tasks. In the hours layout
(see planning-boards "Schedule layouts") each timed event SHALL be shown in the row of its start hour, sorted with the
row's tasks by time; events that start before the first shown hour SHALL be shown in its row and events that start
after the last one in the last row, with their real times. An event longer than an hour SHALL be shown in its start row
only. In the blocks layout each timed event SHALL be a block from its start to its end, at least one text line tall,
showing its calendar icon, range and title as "Event appearance" says. A part
before the shown day or outside the shown hours SHALL be cut off at the edge, and the block SHALL keep its full range
(`until 01:00`, `22:00–01:00`). Event blocks SHALL take part in the overlap columns (see planning-boards "Overlapping
blocks") and the "↑ N earlier" / "↓ N later" markers. Events SHALL NOT be draggable or resizable and SHALL NOT count in
the planned time. The count of "All day / no time" SHALL count tasks only. Clicking an event SHALL NOT open "New task".

#### Scenario: Timed event in its row
- **GIVEN** the hours layout, the event `Review` from 11:00 to 12:30 and the task `Call bank ⏰ 11:15`
- **THEN** the 11:00 row shows `Review` with `11:00–12:30` before `Call bank`, and the 12:00 row shows neither

#### Scenario: All-day event
- **GIVEN** an all-day event `Public holiday` and an untimed task `Pay rent` today
- **THEN** "All day / no time" shows `Public holiday` before `Pay rent`, with the count 1

#### Scenario: Early event
- **GIVEN** the hours layout and an event from 06:00 to 06:45
- **THEN** it is shown in the 07:00 row with `06:00–06:45`

#### Scenario: Event that started the day before
- **GIVEN** the hours layout and an event from 22:00 the day before until 01:00 today
- **THEN** today's 07:00 row shows it with `until 01:00`

#### Scenario: Event block of its real length
- **GIVEN** the blocks layout, the event `Review` from 11:00 to 12:30 and the task `Call bank ⏰ 11:15 [estimate::30m]`
- **THEN** the block of `Review` reaches from 11:00 to 12:30, and `Review` and `Call bank` share the width from 11:15 to 11:45

#### Scenario: Event across the first shown hour
- **GIVEN** the blocks layout, "Timeline hours" `07:00-23:00` and an event from 06:00 to 08:00
- **THEN** its block reaches from 07:00 to 08:00 and shows `06:00–08:00`

#### Scenario: Event from the day before in the blocks layout
- **GIVEN** the blocks layout, "Timeline hours" `00:00-24:00` and an event from 22:00 the day before until 01:00 today
- **THEN** today's timeline shows its block from 00:00 to 01:00 with `until 01:00`
