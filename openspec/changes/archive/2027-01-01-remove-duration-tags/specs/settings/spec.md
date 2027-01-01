## MODIFIED Requirements

### Requirement: Day planning settings

The page "Planning, focus & motivation" SHALL have, after "Reminders", the group "Day planning": "Working hours" (one or
more periods `HH:MM-HH:MM` separated by commas, default `09:00-12:30, 14:00-18:00`),
"Default task length in minutes" (5 to 240, default 30) and "Break duration between tasks in minutes" (0 to 60, default 10).
The description of "Default task length in minutes" SHALL say that it is planned for a task without an estimate
(see planning-boards "Timetable placement rule").
A value SHALL be committed when its input is left. Working hours that are not periods of this form,
or whose periods end before they start or overlap, and numbers outside their range, SHALL be
rejected with a notice and the previous value restored; empty SHALL mean the default. Changing
these settings SHALL NOT change any list file.

#### Scenario: Day planning section
- **WHEN** the user opens "Planning, focus & motivation" in the plugin's settings on a new installation
- **THEN** "Day planning" comes after "Reminders" and offers "Working hours" with `09:00-12:30, 14:00-18:00`, "Default task length in minutes" with 30 and "Break duration between tasks in minutes" with 10

#### Scenario: Change the working hours
- **WHEN** the user sets "Working hours" to `8:00-16:00` and leaves the input
- **THEN** the setting is saved as `08:00-16:00` and the next "Fit my day" proposes times between 08:00 and 16:00

#### Scenario: Invalid working hours
- **GIVEN** "Working hours" is `09:00-12:30, 14:00-18:00`
- **WHEN** the user enters `9-25` or `14:00-12:00` or `09:00-13:00, 12:00-18:00` and leaves the input
- **THEN** a notice explains the format and the setting stays `09:00-12:30, 14:00-18:00`

#### Scenario: Empty means default
- **WHEN** the user clears "Working hours" and leaves the input
- **THEN** the setting is `09:00-12:30, 14:00-18:00`

#### Scenario: Description of the default length
- **WHEN** the user looks at "Default task length in minutes"
- **THEN** its description reads "Minutes planned for a task without an estimate (5 to 240 minutes)."

#### Scenario: Length out of range
- **GIVEN** "Default task length in minutes" is 30
- **WHEN** the user enters `0` and leaves the input
- **THEN** a notice names the range and the setting stays 30

#### Scenario: No break
- **GIVEN** "Break duration between tasks in minutes" is 0 and a free working day from 09:00
- **WHEN** two 30-minute tasks are proposed
- **THEN** they are proposed for 09:00–09:30 and 09:30–10:00

#### Scenario: Settings do not touch files
- **GIVEN** the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user changes "Working hours" to `13:00-17:00`
- **THEN** the line is unchanged

### Requirement: What now settings

The page "Planning, focus & motivation" SHALL have a group "What now?", after "Day planning", with a description of the screen and "Manual order", a
choice between "Only as a tie-breaker" (the initial value) and "Always first", with a description
of both (see what-now "Suggested task"). Changes SHALL be saved at once, SHALL apply to an open "What now?"
screen and SHALL rewrite no list file. The skips of "Not now" and "Later today" SHALL be saved in
the settings file but SHALL NOT be shown in the settings tab.

#### Scenario: Initial values
- **GIVEN** a new installation
- **WHEN** the user opens "Planning, focus & motivation" in the settings
- **THEN** the group "What now?" shows "Manual order" set to "Only as a tie-breaker"

#### Scenario: Change the manual order setting
- **GIVEN** the "What now?" screen would suggest `c` before the ordered tasks `a` and `b`
- **WHEN** the user sets "Manual order" to "Always first"
- **THEN** the screen suggests `a` first

- **WHEN** the user opens "Folders & files"
- **THEN** the description of "Date emoji" names `🗓️` as the deadline emoji and recommends "⏳ Scheduled date" for use with the Tasks plugin
