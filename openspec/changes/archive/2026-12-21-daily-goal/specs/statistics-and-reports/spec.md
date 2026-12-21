## ADDED Requirements

### Requirement: Goal streak

With "Daily goal" set to N tasks a day, the second line of the streak card SHALL read "Goal reached
G days in a row", in place of its other texts, where G is the number of days with at least N
completions, counted back from today by the rules of the streak (see "Streak and open tasks cards"
and "Rest in the streak"): today does not end it while it is below the goal, and rest days, days off
and the week's one missed day do not end it. For G of 0 the line SHALL read "Goal: N tasks a day".
The card's number SHALL stay the streak of days with at least one completion. Days SHALL be judged
by the goal as it is set now. With "Daily goal" off, the card SHALL be as without this requirement.

#### Scenario: Both figures
- **GIVEN** the daily goal is 3, today is 2026-12-18, and the completions per day were 1 on December 14, 3 on December 15, 4 on December 16, 3 on December 17 and 3 today
- **THEN** the streak card shows 5 days and "Goal reached 4 days in a row"

#### Scenario: Today below the goal
- **GIVEN** the daily goal is 3, today is 2026-12-18, 3 tasks were completed on each of December 16 and 17 and 1 today
- **THEN** the streak card shows 3 days and "Goal reached 2 days in a row"

#### Scenario: No goal day
- **GIVEN** the daily goal is 3, today is 2026-12-18, and 1 task was completed on each of December 17 and 18
- **THEN** the streak card shows 2 days and "Goal: 3 tasks a day"

#### Scenario: Rest days in the goal streak
- **GIVEN** the daily goal is 2, "Rest days" has Saturday and Sunday, today is Monday 2026-12-21, and 2 tasks were completed on each of December 17, 18 and 21 and none on December 19 and 20
- **THEN** the second line reads "Goal reached 3 days in a row"

#### Scenario: Day below the goal ends the goal streak
- **GIVEN** the daily goal is 2, "Allow one missed day a week" is off, today is 2026-12-18, and the completions per day were 2 on December 15, 1 on December 16, 2 on December 17 and 2 today
- **THEN** the streak card shows 4 days and "Goal reached 2 days in a row"

#### Scenario: Changing the goal
- **GIVEN** the daily goal is 2, today is 2026-12-18, 2 tasks were completed on each of December 16, 17 and 18, and the second line reads "Goal reached 3 days in a row"
- **WHEN** the user sets "Daily goal" to 3
- **THEN** the second line reads "Goal: 3 tasks a day"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, the daily goal is 3 and the goal was reached on the last 4 days
- **THEN** the second line reads "连续 4 天达成目标"

#### Scenario: Goal off
- **GIVEN** "Daily goal" is "Off" and tasks were completed on each of the last 3 days
- **THEN** the streak card shows 3 days and "Keep up the steady pace"
