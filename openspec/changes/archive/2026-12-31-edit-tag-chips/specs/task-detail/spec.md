## ADDED Requirements

### Requirement: Editing a tag in its chip

A double-click on the name of a tag in the tag field of the task details, the batch details, "Modify tags" and the context
dialog SHALL turn the name into a text field with the name selected; the tooltip of the name SHALL read "Double-click to
edit". Enter, leaving the field and picking a suggestion SHALL take the new name over (without a leading `#` and
whitespace), in the place of the old one. Escape SHALL keep the tag and close neither the details nor the dialog; an empty
name SHALL keep it too. Suggestions SHALL be those of "Tag suggestions", but none while the field holds the old name.
An invalid name SHALL stay in the field, marked as invalid, and Enter SHALL show a notice. If the field has a tag of
the new name already (in any case), the edited one SHALL go. Only the tags of these tasks or of this context SHALL
change, not other uses of the tag.

The task details SHALL save the new name at once. In the batch details and "Modify tags" it SHALL wait for "Apply",
marked as a change with a button that takes it back, and SHALL only be given to the tasks that have the tag; a name still
being typed SHALL count for "Apply". A tag marked to be removed SHALL NOT be editable.

#### Scenario: Rename a tag of a task
- **GIVEN** the tasks `- [ ] a #x #work #y` and `- [ ] b #work`
- **WHEN** the user double-clicks `#work` in the details of a, types `office` and presses Enter
- **THEN** a has `#x #office #y`, b still has `#work` and the details stay open

#### Scenario: Leave the field
- **WHEN** the user double-clicks `#work`, types `office` and clicks elsewhere
- **THEN** the task has `#office` instead of `#work`

#### Scenario: Give up editing
- **WHEN** the user double-clicks `#work`, types `office` and presses Escape, or empties the field and presses Enter
- **THEN** the task still has `#work` and the details stay open

#### Scenario: Pick a suggestion
- **GIVEN** the task has `#work #offer`, and the tag `office` exists
- **WHEN** the user double-clicks `#work` and types `off`
- **THEN** only `#office` is suggested, and Enter puts it in the place of `#work`

#### Scenario: Name of another tag
- **GIVEN** the task has `#x #work`
- **WHEN** the user changes `#x` to `Work`
- **THEN** the task has only `#work`

#### Scenario: Invalid name
- **WHEN** the user changes `#work` to `123` and presses Enter
- **THEN** a notice says the tag is invalid, `123` stays in the field and the task keeps `#work`

#### Scenario: Change only the case
- **WHEN** the user changes `#work` to `Work`
- **THEN** the task has `#Work`

#### Scenario: Rename a tag of several tasks
- **GIVEN** a has `#one #both` and b has `#both`, and "Modify tags" is open for both
- **WHEN** the user changes `#one` to `uno`
- **THEN** its pill reads `#uno`, marked as a change, with "1/2"
- **WHEN** the user clicks "Apply"
- **THEN** only a has `#uno`, in the place of `#one`, and one undo takes it back

#### Scenario: Take a new name back
- **GIVEN** the user changed `#one` to `uno` in "Modify tags"
- **WHEN** the user clicks the button that takes the change back, or changes `#uno` to `one`
- **THEN** the pill reads `#one` again and "Apply" is disabled

#### Scenario: Apply while editing
- **WHEN** the user double-clicks `#one` in "Modify tags", types `uno` and clicks "Apply" or presses Ctrl+Enter
- **THEN** the task has `#uno` instead of `#one`
