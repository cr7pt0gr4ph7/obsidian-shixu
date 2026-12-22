## MODIFIED Requirements

### Requirement: Dialog fields

The dialog SHALL have: the title with live parsing preview; a growing note field; date presets
"Today", "Tomorrow", "In 2 days", "Next Monday" (the coming Monday, 1–7 days ahead) and "No date";
start date, due date and time inputs, with "N days" shown for a range; the four priority pills; the
list input (in the list's color) with list suggestions; the repeat selector (see recurrence "Repeat selector" and
"Custom repeat editor"); and a tags input with
tag suggestions that completes the tag under the cursor.

#### Scenario: Next Monday
- **GIVEN** today is Monday 2026-12-07
- **WHEN** the user picks "Next Monday"
- **THEN** the due date is 2026-12-14

#### Scenario: Presets
- **GIVEN** today is Friday 2026-12-18
- **WHEN** the user picks "Today", "Tomorrow", "In 2 days" or "Next Monday"
- **THEN** the due date is 2026-12-18, 2026-12-19, 2026-12-20 or 2026-12-21, respectively
- **WHEN** the user picks "No date"
- **THEN** the due date is empty

#### Scenario: Next Monday on a Sunday
- **GIVEN** today is Sunday 2026-12-13
- **WHEN** the user picks "Next Monday"
- **THEN** the due date is 2026-12-14

#### Scenario: Live parsing preview
- **WHEN** the user types `Call mom tomorrow 3pm` in the title
- **THEN** a preview below the title shows the date and time recognized in it

#### Scenario: Growing note field
- **WHEN** the user types several lines in the note field
- **THEN** the field grows with its content

#### Scenario: Inputs and priority pills
- **WHEN** the dialog opens
- **THEN** it shows the start date, due date and time inputs and the priority pills "Important & urgent", "Important", "Urgent" and "Normal"

#### Scenario: List selector in the list's color
- **GIVEN** the list `Work` is red
- **WHEN** the user picks `Work` in the list selector
- **THEN** the selector is shown in red

#### Scenario: Repeat selector
- **GIVEN** the interface is English and the due date is Tuesday 2026-12-15
- **WHEN** the user opens the repeat selector
- **THEN** it offers "No repeat", "Daily", "Every weekday", "Weekly on Tuesday", "Monthly on the 15th", "Monthly on the 3rd Tuesday", "Yearly" and "Custom…"

#### Scenario: Repeat options follow the due date
- **GIVEN** the interface is English and the due date is Tuesday 2026-12-15
- **WHEN** the user changes the due date to Wednesday 2026-12-16
- **THEN** the repeat selector offers "Weekly on Wednesday" and "Monthly on the 16th" instead

#### Scenario: Picked rule kept when the date changes
- **GIVEN** the due date is Tuesday 2026-12-15 and the user picked "Weekly on Tuesday"
- **WHEN** the user changes the due date to Wednesday 2026-12-16
- **THEN** the repeat selector shows "Weekly on Tue" as the selected extra option and the task is created with `🔁 every week on Tuesday`

#### Scenario: Custom rule with an end in the dialog
- **GIVEN** the due date is Monday 2026-12-07
- **WHEN** the user sets "Every 1 week", "Ends" "After" 5 times in "Custom…" and creates the task `Physio`
- **THEN** the task is written as `- [ ] Physio 📅 2026-12-07 🔁 every week on Monday for 5 times [repeatLeft::5]`

#### Scenario: Tag suggestions complete the tag under the cursor
- **GIVEN** the tag `#travel` exists and the tags input holds `#fam #tra`
- **WHEN** the user picks `#travel` from the suggestions
- **THEN** the tags input holds `#fam #travel`
