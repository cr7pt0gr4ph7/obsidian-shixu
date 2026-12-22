## ADDED Requirements

### Requirement: Daily goal ring

With "Daily goal" set to N tasks a day (see settings, "Daily goal setting"), the header of today's
card in "My day" SHALL show a ring next to the number of open tasks. The ring SHALL be filled by the
share of N that the top-level tasks completed today make up, whatever their dates, and SHALL be
closed with a check mark from N completions on, looking the same for any larger number. Its tooltip
and accessible label SHALL read "Daily goal: D of N done" below the goal and "Daily goal reached"
from it on. Subtasks and day-off tasks (see "Days off") SHALL NOT count. The ring SHALL NOT depend
on the search, the tag and list filters or the chosen context. Other day cards SHALL NOT show a
ring, and reaching the goal SHALL NOT show a notice. With "Daily goal" off, no ring SHALL be shown.

#### Scenario: Below the goal
- **GIVEN** today is 2026-12-21, the daily goal is 5 and 3 tasks were completed today
- **THEN** today's card header shows a ring filled to three fifths with the tooltip "Daily goal: 3 of 5 done"

#### Scenario: Goal reached
- **GIVEN** today is 2026-12-21, the daily goal is 5 and 4 tasks were completed today
- **WHEN** the user completes another task
- **THEN** the ring is closed with a check mark and its tooltip reads "Daily goal reached"

#### Scenario: Beyond the goal
- **GIVEN** the daily goal is 5 and 8 tasks were completed today
- **THEN** the ring looks as it does for 5 and its tooltip reads "Daily goal reached"

#### Scenario: Nothing completed yet
- **GIVEN** the daily goal is 3 and nothing was completed today
- **THEN** the ring is empty with the tooltip "Daily goal: 0 of 3 done"

#### Scenario: Task of another day completed today
- **GIVEN** today is 2026-12-21 and the daily goal is 1
- **WHEN** the user completes `- [ ] a 📅 2026-12-23`
- **THEN** the ring of today's card is closed

#### Scenario: Reopening a task
- **GIVEN** the daily goal is 2 and 2 tasks were completed today
- **WHEN** the user reopens one of them
- **THEN** the ring is half filled with the tooltip "Daily goal: 1 of 2 done"

#### Scenario: Subtasks do not count
- **GIVEN** the daily goal is 3 and today the user completed one task with two completed subtasks
- **THEN** the tooltip reads "Daily goal: 1 of 3 done"

#### Scenario: Filters do not change the ring
- **GIVEN** the daily goal is 3, and today `a #work`, `b #home` and `c #home` were completed
- **WHEN** the user filters by `#work`, or chooses a context with the tag `work`
- **THEN** the ring is closed

#### Scenario: Only today's card
- **GIVEN** the daily goal is 3 and "My day" shows 3 days
- **THEN** only today's card shows a ring

#### Scenario: Phone
- **GIVEN** the daily goal is 3 and the view is 400 pixels wide
- **THEN** the ring is shown in today's card header as on the desktop, and the phone header is unchanged

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, the daily goal is 5 and 3 tasks were completed today
- **THEN** the tooltip reads "每日目标：已完成 3/5 项", and "已达成每日目标" once 5 are completed

#### Scenario: Goal off
- **GIVEN** "Daily goal" is "Off"
- **THEN** no day card shows a ring

### Requirement: Goal days in the heatmap

With "Daily goal" set to N tasks a day, a day of the "My month" calendar whose number of completed
tasks, as the heatmap counts them, is at least N SHALL carry a marker in addition to its shading,
the same for any such number; its tooltip SHALL end with "· goal reached"; and the legend SHALL
explain the marker as "Goal reached". Completed day-off tasks SHALL NOT count toward N. The shading
levels SHALL stay as in "My month heatmap". Days SHALL be judged by the goal as it is set now. With
"Daily goal" off, the calendar, its tooltips and its legend SHALL be as without this requirement.

#### Scenario: Goal day
- **GIVEN** the daily goal is 3, and 3 tasks were completed on December 3 and 2 on December 4
- **THEN** December 3 is shown at level 3 with a marker and the tooltip "2026-12-03: 3 done, 0 open · goal reached", and December 4 at level 2 without a marker

#### Scenario: Same marker beyond the goal
- **GIVEN** the daily goal is 3, and 3 tasks were completed on December 3 and 12 on December 5
- **THEN** December 3 and December 5 carry the same marker

#### Scenario: Legend
- **GIVEN** the daily goal is 3
- **THEN** the legend shows the marker with "Goal reached" next to "Less" … "More"

#### Scenario: Changing the goal
- **GIVEN** the daily goal is 3 and 3 tasks were completed on December 3
- **WHEN** the user sets "Daily goal" to 5
- **THEN** December 3 no longer carries a marker

#### Scenario: Chosen context
- **GIVEN** the daily goal is 2, the context `Work` with the tag `work`, and on December 3 one `#work` task and one `#home` task were completed
- **WHEN** the user chooses `Work`
- **THEN** December 3 is shown at level 1 without a marker

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese and the daily goal is 3
- **THEN** the legend names the marker "达成目标"

#### Scenario: Goal off
- **GIVEN** "Daily goal" is "Off" and 3 tasks were completed on December 3
- **THEN** December 3 has no marker, its tooltip reads "2026-12-03: 3 done, 0 open" and the legend has no marker entry
