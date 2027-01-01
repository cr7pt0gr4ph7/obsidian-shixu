## ADDED Requirements

### Requirement: Task length setting

The group "Task lines" of "Folders & files" SHALL offer "Task length", after "Space after date emojis", with the choices
"Estimate field (⏰ 14:00 [estimate::1h30m])" and "Time range (⏰ 14:00-15:30)" (see task-file-format "Time ranges").
"Estimate field" SHALL be the initial value, for new and existing installations. The description SHALL say that both
forms are always read, that a range is used only for tasks with a time, and that older versions of the plugin lose the
length of a range. Changing it SHALL NOT rewrite files; a list takes the new form the next time it is saved.

#### Scenario: Estimate field by default
- **GIVEN** a new installation, or an existing one without a saved "Task length"
- **WHEN** the user opens "Folders & files"
- **THEN** "Task length" shows "Estimate field (⏰ 14:00 [estimate::1h30m])"

#### Scenario: Switching does not rewrite files
- **GIVEN** a list file contains `- [ ] a ⏰ 14:00 [estimate::1h30m]`
- **WHEN** the user picks "Time range (⏰ 14:00-15:30)"
- **THEN** the file is unchanged until the list is saved again, which writes `- [ ] a ⏰ 14:00-15:30`

### Requirement: Timeline settings

The group "Day planning" SHALL offer, after "Break duration between tasks in minutes", "Timeline hours" (one period
`HH:00-HH:00` of whole hours, at least two hours long, `24:00` allowed as the end; default `07:00-23:00`) and "Timeline
step" ("5 minutes", "10 minutes", "15 minutes", "20 minutes", "30 minutes" or "1 hour"; default "15 minutes"). "Timeline
hours" SHALL be committed when its input is left; a value of another form SHALL be rejected with a notice and the
previous value restored, and empty SHALL mean the default. Their descriptions SHALL say that they apply to "Schedule"
(see planning-boards "Shown hours of the schedule" and "Moving and resizing blocks").

#### Scenario: Timeline settings offered
- **WHEN** the user opens "Planning, focus & motivation" on a new installation
- **THEN** "Day planning" ends with "Timeline hours" set to `07:00-23:00` and "Timeline step" set to "15 minutes"

#### Scenario: Earlier day
- **WHEN** the user sets "Timeline hours" to `6:00-22:00` and leaves the input
- **THEN** the setting is saved as `06:00-22:00` and "Schedule" starts at 06:00

#### Scenario: Invalid hours
- **GIVEN** "Timeline hours" is `07:00-23:00`
- **WHEN** the user enters `07:30-23:00`, `10:00-11:00` or `20:00-08:00` and leaves the input
- **THEN** a notice explains the format and the setting stays `07:00-23:00`
