## MODIFIED Requirements

### Requirement: Row actions

Clicking the circle SHALL complete or reopen the task. Clicking the row SHALL open it in the detail
drawer, except on the subtask count and chevron, which toggle the subtasks instead (see
"Subtasks in rows"). Clicking a wikilink SHALL open the linked note. Clicking a tag chip or list name SHALL filter
by it, as in "Filtering from a task row" of the main view. Double-clicking the title SHALL edit it in place (see "Editing a title by
double-click"): Enter or leaving the field saves a changed, non-empty title, Escape cancels.

#### Scenario: Rename in place
- **WHEN** the user double-clicks a title, types `New title` and presses Enter
- **THEN** the task is saved with the title `New title`

#### Scenario: Complete with the circle
- **WHEN** the user clicks the circle of an open task
- **THEN** the task is completed, and clicking the circle again reopens it

#### Scenario: Open the drawer
- **WHEN** the user clicks the row outside the circle, links and chips
- **THEN** the task opens in the detail drawer

#### Scenario: Open a wikilink
- **WHEN** the user clicks the link "notes" in `Read [[Book notes|notes]]`
- **THEN** the note `Book notes` opens and the drawer does not open

#### Scenario: Tag chip toggles the filter
- **WHEN** the user clicks the chip `#work` twice
- **THEN** the tag filter `#work` is set and cleared again

#### Scenario: Leave the field to save
- **WHEN** the user double-clicks a title, types `New title` and clicks elsewhere
- **THEN** the task is saved with the title `New title`

#### Scenario: Escape cancels renaming
- **WHEN** the user double-clicks the title `Old`, types `New` and presses Escape
- **THEN** the task keeps the title `Old`

#### Scenario: Empty title not saved
- **WHEN** the user double-clicks the title `Old`, clears it and presses Enter
- **THEN** the task keeps the title `Old`

## ADDED Requirements

### Requirement: Editing a title by double-click

A double-click with a mouse or pen on a task row's title SHALL edit the title in place (see "Row actions") without
opening the task's details, in the detail drawer of the Quiet Tasks view and in the dialog of the Today panel alike. A
single click on the title SHALL therefore open the details only after a short wait (300 ms) without a second click, or
as soon as the pointer is pressed elsewhere. Clicks on the rest of the row SHALL open them at once, and so SHALL a tap
on a touchscreen, also on the title: touch never edits a title in place, while a mouse connected to a phone does.
Shift+click and clicks in batch mode SHALL act at once and never edit. On devices where the setting "Double-click a
task's title to edit it" is off (see settings, "Customizations"), a click on the title SHALL open the details at once
and a double-click SHALL NOT edit the title.

#### Scenario: Double-click edits without opening the details
- **WHEN** the user double-clicks the title of `a` in the Quiet Tasks view or in the Today panel
- **THEN** the title of `a` is edited in its row, and neither the detail drawer nor the details dialog opens

#### Scenario: Single click on the title
- **WHEN** the user clicks the title of `a` once
- **THEN** the details of `a` open after 300 ms

#### Scenario: Click elsewhere during the wait
- **WHEN** the user clicks the title of `a` and right after it the row of `b`, both in the Quiet Tasks view
- **THEN** the detail drawer shows `b` and stays with `b`

#### Scenario: Tap on a touchscreen
- **WHEN** the user taps the title of `a` with a finger
- **THEN** the details of `a` open at once, and a second tap does not edit the title

#### Scenario: Double-click editing off
- **GIVEN** "Double-click a task's title to edit it" is off on this device
- **WHEN** the user double-clicks the title of `a`
- **THEN** the details of `a` open at the first click and the title is not edited
