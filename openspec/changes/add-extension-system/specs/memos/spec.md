## ADDED Requirements

### Requirement: Switching Memos off

While the feature "Memos" is off (see extension-system "Switching a feature off and on"), the sidebar SHALL
show neither "Memos" nor the heading "Notes" if nothing else stands under it, "Next section" and
"Previous section" SHALL skip it. Files in the memo folder SHALL still not be lists. Opening the section by
script or link SHALL be treated like an unknown section.

#### Scenario: Memo folder inside the task folder
- **GIVEN** the task folder is `/`, the memo folder is `Memos` and the feature is off
- **THEN** `Memos/idea.md` is not a list

#### Scenario: Opened by a script
- **GIVEN** "Memos" is off
- **WHEN** a script awaits `api.open({ section: "memos" })`
- **THEN** the promise is rejected with an error whose `code` is `invalid`

### Requirement: View without Memos

A view that shows "Memos" when the feature is switched off SHALL save the open memo and show "My day". While
the feature is off, Settings → "Default view" SHALL NOT offer "Memos", and a view with "Memos" as its default
view SHALL open with "My day". The saved "Default view" SHALL be kept and apply again once the feature is on.

#### Scenario: Off while Memos is shown
- **GIVEN** the view shows "Memos" with a memo text that is not saved yet
- **WHEN** the user switches "Memos" off
- **THEN** the text is saved in the memo file and the view shows "My day"

#### Scenario: Memos as the default view
- **GIVEN** the default view is "Memos" and the feature is off
- **WHEN** the user opens the view
- **THEN** "My day" is shown
- **WHEN** the user switches "Memos" on and opens the view again
- **THEN** "Memos" is shown
