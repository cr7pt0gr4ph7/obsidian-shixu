## MODIFIED Requirements

### Requirement: My month day stream

Next to the calendar, "My month" SHALL show a scrolling stream of day cards: every day of the month
that has tasks or, while events are shown, calendar events (see calendar-events "Events in My
month"), plus the selected day and the days before and after it. Completed tasks SHALL be
listed on their completion date, open multi-day tasks on every day they cover, other tasks on their
date (or start date). Each card SHALL show "n done · m open" or "n open" for its tasks, followed by "k events" ("1
event") while it shows calendar events, or "Free" when it has neither tasks nor shown events, and a
`+` button.

#### Scenario: Free day
- **WHEN** the selected day has no tasks and no calendar events
- **THEN** its card is shown with "Free"

#### Scenario: Day with events only
- **GIVEN** December 12 has no tasks and two calendar events, and events are shown
- **THEN** the stream shows a card for December 12 that reads "2 events" instead of "Free"

#### Scenario: Tasks and events
- **GIVEN** December 3 has 2 completed tasks, 1 open task and 1 calendar event
- **THEN** its card shows "2 done · 1 open · 1 event"

#### Scenario: Events hidden
- **GIVEN** December 12 has no tasks and two calendar events, and the user chose "Hide events"
- **THEN** December 12 gets no card unless it is the selected day or next to it, and its card then reads "Free"

#### Scenario: Days in the stream
- **GIVEN** December 2026 has tasks only on December 5 and December 20 is selected
- **THEN** the stream shows the cards of December 5, 19, 20 and 21

#### Scenario: Placement in the stream
- **GIVEN** a task dated 2026-12-02 completed on 2026-12-04, an open task `🛫 2026-12-08 📅 2026-12-10` and an open task `🛫 2026-12-12`
- **THEN** the first task is listed on December 4, the second on December 8, 9 and 10, and the third on December 12

#### Scenario: Card badges
- **GIVEN** December 3 has 2 completed and 1 open task, and December 4 has 1 open task
- **THEN** the card of December 3 shows "2 done · 1 open" and that of December 4 shows "1 open"

#### Scenario: New task from a stream card
- **WHEN** the user clicks `+` on the card of December 9
- **THEN** "New task" opens with the date 2026-12-09
