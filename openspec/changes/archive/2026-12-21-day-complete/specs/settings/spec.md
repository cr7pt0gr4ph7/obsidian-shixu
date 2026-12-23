## ADDED Requirements

### Requirement: Motivation settings

The settings tab SHALL have a "Motivation" section, with a description, after "Customizations" and
before "Markdown fields", for optional encouragement in the view. It SHALL offer the toggle
'Show "Day complete"' (on by default), with a description: when on, today's card in "My day" marks a
finished day with one line (see planning-boards, "Day complete"). Changes SHALL be saved immediately
and apply to an open view.

#### Scenario: Motivation section
- **WHEN** the user opens the settings tab of a new installation
- **THEN** a "Motivation" heading with a description, between "Customizations" and "Markdown fields", offers 'Show "Day complete"', which has a description and is on

#### Scenario: Turning the line off
- **GIVEN** the Quiet Tasks view is open on "My day" and today's card shows "Day complete · 2 done"
- **WHEN** the user turns 'Show "Day complete"' off
- **THEN** the line is no longer shown, and the toggle is still off after a restart

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **THEN** the section is named "激励" and the toggle "显示“今日已完成”"
