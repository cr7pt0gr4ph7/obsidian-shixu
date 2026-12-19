## MODIFIED Requirements

### Requirement: Presets from the context

The dialog SHALL be preset with the date, time, repeat rule, priority, list and tag given by where it
was opened (see main-view "Context defaults for new tasks"). If the given list does not exist, the
first list SHALL be selected. The selected list's defaults SHALL then be filled in (see "List
defaults in the dialog"): its default date if the context gives no date, and its default tags in
addition to the context's tag. After a task is created, its list SHALL be remembered as the default
for the next dialog opened from the view.

#### Scenario: From a day card
- **WHEN** the user clicks `+` on the card of 2026-12-09 in "My week"
- **THEN** the due date is preset to 2026-12-09

#### Scenario: Missing list
- **GIVEN** the dialog is opened with the list `Old`, which no longer exists
- **THEN** the first list is selected

#### Scenario: Remember the list
- **GIVEN** the user creates a task in the list `Errands` from the dialog opened in "All"
- **WHEN** the user opens "New task" from the header again
- **THEN** the list `Errands` is selected

#### Scenario: Priority and tag presets
- **GIVEN** the tag filter `#errand` is active
- **WHEN** the user clicks `+` in quadrant Ⅱ of "Matrix"
- **THEN** the priority "Important" is selected and the tags input holds `#errand`

#### Scenario: From a schedule slot
- **WHEN** the user clicks the empty 15:00 slot of today in "Schedule"
- **THEN** the dialog opens with today's date and the time 15:00

#### Scenario: List defaults preset
- **GIVEN** today is 2026-12-18 and the list `Errands` has the default date "Tomorrow" and the default tag `#out`
- **WHEN** the user presses `N` while the list `Errands` is shown
- **THEN** the due date is preset to 2026-12-19 and the tags input holds `#out`

#### Scenario: Context date wins over the list default
- **GIVEN** the list `Errands` has the default date "Today" and was used for the previous new task
- **WHEN** the user clicks `+` on the card of 2026-12-22 in "My week"
- **THEN** the list `Errands` is selected and the due date is preset to 2026-12-22

#### Scenario: Context tag and default tags
- **GIVEN** the tag filter `#urgent` is active and the list `Errands` has the default tag `#out`
- **WHEN** the user presses `N` while the list `Errands` is shown
- **THEN** the tags input holds `#urgent #out`

## ADDED Requirements

### Requirement: List defaults in the dialog

The dialog SHALL show the chosen list's defaults for new tasks (see task-lists "List defaults in the
frontmatter") as ordinary values of its fields, which the user can change or remove: the default
date as the due date, unless the context gave a date or the dialog was opened in "Unscheduled", and
the default tags in the tags input, without repeating a tag already there (ignoring case). When the
user chooses another list, the plugin SHALL remove the previous list's default tags that it filled
in and that are still in the tags input, clear the due date if it is still the date filled in from
the previous list, and then fill in the new list's defaults: its default tags, and its default date
if the due date is empty and the dialog was not opened in "Unscheduled". A date from the context, a
date the user set and tags the user typed SHALL be kept. The task SHALL be created with what the
fields show, so a default the user removed is not applied.

#### Scenario: Switch to a list with defaults
- **GIVEN** today is 2026-12-18, the dialog is open with the list `Home` (no defaults), no date and `#family` typed in the tags input
- **WHEN** the user chooses the list `Errands`, which has the default date "Today" and the default tag `#out`
- **THEN** the due date is 2026-12-18 and the tags input holds `#family #out`

#### Scenario: Switch away from a list with defaults
- **GIVEN** today is 2026-12-18 and the dialog shows the defaults of `Errands`: the due date 2026-12-18 and `#out`
- **WHEN** the user chooses the list `Home`, which has no defaults
- **THEN** the due date is empty and the tags input is empty

#### Scenario: Date set by the user is kept
- **GIVEN** the dialog shows the defaults of `Errands` and the user changed the due date to 2026-12-24
- **WHEN** the user chooses the list `Work`, which has the default date "Tomorrow"
- **THEN** the due date stays 2026-12-24

#### Scenario: Context date is kept on a switch
- **GIVEN** the dialog was opened from the card of 2026-12-22 in "My week"
- **WHEN** the user chooses the list `Errands`, which has the default date "Today"
- **THEN** the due date stays 2026-12-22 and the default tags of `Errands` are added

#### Scenario: Removed default is not applied
- **GIVEN** the dialog shows the defaults of `Errands`: today's date and `#out`
- **WHEN** the user picks "No date", deletes `#out` from the tags input and creates the task `Buy stamps`
- **THEN** `- [ ] Buy stamps` is added to `Errands.md` without a date and without a tag

#### Scenario: Opened in Unscheduled
- **GIVEN** the list `Errands` has the default date "Today" and the default tag `#out` and was used for the previous new task
- **WHEN** the user clicks `+` in the header of "Unscheduled"
- **THEN** the due date is empty and the tags input holds `#out`

#### Scenario: Tag already present
- **GIVEN** the tag filter `#Out` is active and the list `Errands` has the default tag `#out`
- **WHEN** the user presses `N` while the list `Errands` is shown
- **THEN** the tags input holds `#Out` only

#### Scenario: New list from the list input
- **GIVEN** the dialog shows the defaults of `Errands`: today's date and `#out`
- **WHEN** the user picks "New list `Garden`" in the list input
- **THEN** `Garden` is chosen, the due date is empty and the tags input is empty

#### Scenario: Keep open keeps the fields
- **GIVEN** "Keep open" is on and the dialog shows the defaults of `Errands`
- **WHEN** the user creates a task
- **THEN** the due date and the tags input still show the defaults of `Errands` for the next task
