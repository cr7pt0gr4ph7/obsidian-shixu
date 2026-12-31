## MODIFIED Requirements

### Requirement: Context dialog

The "New context" and "Edit context" dialogs SHALL have a name field, a live preview, the color and icon picker
(see "Context color and icon"), the tags and the default list (see "Default list of a context").
The tags SHALL be shown as badges like in "Modify tags" (see task-detail), followed by an input with
tag suggestions (parent paths of nested tags included, the context's own tags left out). Picking a
suggestion, or Enter with a typed tag, SHALL add a badge and empty the input. Each badge SHALL have an
"Include sub-tags" toggle (on for added tags) and a remove button; with sub-tags included the badge
SHALL end in `/…`. Removing a tag SHALL take its badge away at once. A double-click on a
badge's name SHALL edit it (see task-detail "Editing a tag in its chip"), keeping its "Include sub-tags" setting. Nothing SHALL change before "Save",
which SHALL also take over a tag still in the input. A leading `#` SHALL be ignored, and a tag the
context already has (case ignored) SHALL not be added again.
"Save" SHALL be refused with a notice when the name is empty, another context has the same name
(case ignored), or a tag is not a valid tag. Saving SHALL keep a context's position; renaming the
chosen context SHALL keep it chosen. Enter in a field, in the tag input only without text, SHALL save;
Escape SHALL cancel.

#### Scenario: Create a context
- **WHEN** the user opens "New context", types the name `Work`, adds the tags `#work` (sub-tags on) and `office` (sub-tags off) and clicks "Save"
- **THEN** "My contexts" lists `Work`, containing the tag `work` with sub-tags and the tag `office` without

#### Scenario: Edit a context
- **GIVEN** the context `Work` with the tag `work`
- **WHEN** the user chooses "Edit context" on `Work`, renames it to `Job` and saves
- **THEN** "My contexts" lists `Job` in the place of `Work`, with the tag `work`

#### Scenario: Rename the chosen context
- **GIVEN** the context `Work` is chosen
- **WHEN** the user renames it to `Job`
- **THEN** `Job` is chosen

#### Scenario: Duplicate name
- **GIVEN** the context `Work`
- **WHEN** the user saves a new context named `work`
- **THEN** a notice says a context with that name exists and the dialog stays open

#### Scenario: Empty name
- **WHEN** the user clicks "Save" with an empty name
- **THEN** a notice asks for a name and the dialog stays open

#### Scenario: Invalid tag
- **WHEN** the user types the tag `#123` and presses Enter or clicks "Save"
- **THEN** a notice says `123` is not a valid tag, the dialog stays open and the text stays in the input

#### Scenario: Repeated tag
- **GIVEN** the dialog shows the badge `#work` with sub-tags off
- **WHEN** the user enters `#Work`
- **THEN** the only badge is still `#work`, with sub-tags off

#### Scenario: Pick a suggestion for the typed tag
- **GIVEN** a task has the tag `#home/laundry`
- **WHEN** the user types `#home` in the tag input and picks the suggestion `#home` with Enter
- **THEN** the badge `#home` is added, the input is empty, the dialog stays open and `#home` is not suggested again

#### Scenario: Enter in the tag input
- **WHEN** the user types `work` in the tag input and presses Enter twice
- **THEN** the first Enter adds the badge `#work` and the second saves the context

#### Scenario: Include sub-tags of a badge
- **GIVEN** the context `Work` with the tag `work` and its sub-tags
- **WHEN** the user clicks "Include sub-tags" in the badge `#work/…`
- **THEN** the badge shows `#work`, and saving leaves the sub-tags out of the context

#### Scenario: Remove a tag
- **GIVEN** the context `Work` with the tags `work` and `office`
- **WHEN** the user clicks the remove button of `#work`
- **THEN** only the badge `#office` is left; "Save" removes the tag from the context, "Cancel" keeps it

#### Scenario: Edit a tag in its badge
- **GIVEN** the context `Work` with the tag `work` without its sub-tags
- **WHEN** the user double-clicks `#work` in its badge, types `job`, presses Enter and saves
- **THEN** the context has the tag `job` without its sub-tags in the place of `work`

#### Scenario: Save with a typed tag
- **WHEN** the user types `#work` in the tag input and saves without pressing Enter there
- **THEN** the context contains the tag `work` with sub-tags
