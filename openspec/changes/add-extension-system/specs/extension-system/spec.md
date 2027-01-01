## ADDED Requirements

### Requirement: Switching a feature off and on

The user SHALL be able to switch the features "Focus timer" and "Memos" off and on (see settings
"Features settings"). The switch SHALL apply at once, in open views too, without a restart. While a
feature is off, the plugin SHALL show nothing of it in the interface and offer none of its commands,
and its keys and hotkeys SHALL do nothing. Requirements about a feature apply only while it is on.

#### Scenario: Off without a restart
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user switches "Memos" off in the settings
- **THEN** the sidebar of the open view no longer shows "Memos"

#### Scenario: Text being edited is kept
- **GIVEN** the detail drawer is open with a changed title that is not saved yet
- **WHEN** "Focus timer" is switched off
- **THEN** the drawer still shows the changed title and saves it as usual

### Requirement: Data of a feature that is off

Switching a feature off or on SHALL NOT change its settings, its files or any task line, except to
record what was still running (see focus-timer "Session when the focus timer is switched off").
Switched on again, the feature SHALL have its earlier settings and hotkeys.

#### Scenario: Files stay as they are
- **GIVEN** no focus session is running
- **WHEN** the user switches "Focus timer" and "Memos" off and on again
- **THEN** no list file, memo or focus log was changed

#### Scenario: Settings and hotkeys come back
- **GIVEN** "Focus length" is 50 and the user bound a hotkey to "Start focus on selected task"
- **WHEN** the user switches "Focus timer" off, restarts Obsidian and switches it on again
- **THEN** "Focus length" is 50 and the hotkey starts a session

### Requirement: Stable order

What features add to a place of the interface SHALL always appear in the same order there, on every
device and also after a feature was switched off and on again.

#### Scenario: Order after switching
- **GIVEN** the sidebar shows "Memos" under Notes, between the groups Tasks and Planning
- **WHEN** the user switches "Memos" off and on again
- **THEN** "Memos" is again under Notes, between Tasks and Planning, and "Next section" on "Waiting for" shows "Memos"

### Requirement: Feature that fails

When a feature cannot be started, the plugin SHALL load without it, show a notice that names the
feature, and mark it in Settings → "Features" as not started. An error in one item of a feature, such
as a row detail or a menu entry, SHALL leave out only that item. Neither SHALL keep tasks from being
shown, changed or saved.

#### Scenario: Error at the start
- **GIVEN** "Memos" throws an error while it is started
- **WHEN** Obsidian starts
- **THEN** a notice names "Memos", the view opens without the section "Memos", and tasks can be completed

#### Scenario: Error in a row
- **GIVEN** a feature throws an error while it makes its detail for the row of `Write report`
- **THEN** the row of `Write report` is shown without that detail and can be completed
