## ADDED Requirements

### Requirement: Templates in the field

A text that starts with `/` in the "Add task" field SHALL open the template suggestions (see
templates "Template suggestions"). Picking a template SHALL add the template's task with its
subtasks to the end of the field's list at once, as one undo step, with the day of the field's card
as the given day of templates "The template's day" (none in a card without a day); the card's
other defaults SHALL apply as to a typed task where the template's task sets no value of its own.
The notice SHALL read "Added to <list>", and the field SHALL be cleared and stay open.

#### Scenario: Template in a day card
- **GIVEN** the task template `Trip` reads `- [ ] Trip 📅 {{date}}` with the subtask `  - [ ] Pack 📅 {{date-1d}}`, and the field of the day card of 2026-12-24 is open with the list `Home`
- **WHEN** the user types `/trip` and presses Enter on the suggestion
- **THEN** `- [ ] Trip 📅 2026-12-24` with the subtask `  - [ ] Pack 📅 2026-12-23` is appended to `Home`, the notice "Added to "Home"" is shown and the field is empty and open

#### Scenario: Template in a list section
- **GIVEN** today is 2026-12-20, the task template `- [ ] Send invoice 📅 {{date+3d}}` and the open field of the `Work` section
- **WHEN** the user picks the template
- **THEN** `- [ ] Send invoice 📅 2026-12-23` is appended to `Work`

#### Scenario: Suggestions closed with Escape
- **GIVEN** the field holds `/tr` and the suggestions are shown
- **WHEN** the user presses Escape
- **THEN** the suggestions close, the field stays open and still holds `/tr`
