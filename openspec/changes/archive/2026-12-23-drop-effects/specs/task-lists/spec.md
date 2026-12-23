## MODIFIED Requirements

### Requirement: Pinning to favorites

The user SHALL be able to pin and unpin lists and tags to the sidebar's "My favorites" group, from
the pin button that appears on a sidebar entry or from its menu. Pinned entries SHALL be kept in
the settings in the order they were pinned or dragged to (see sidebar "Reordering favorites"). Pinning an entry while "My favorites" is collapsed and
has no visible entries SHALL expand it.

#### Scenario: First pin expands favorites
- **GIVEN** "My favorites" is collapsed and empty
- **WHEN** the user pins the list `Work`
- **THEN** "My favorites" expands and shows `Work`

#### Scenario: Pin a tag from its menu
- **WHEN** the user chooses "Pin to favorites" in the `⋯` menu of `#work`
- **THEN** `work` is shown in "My favorites"

#### Scenario: Unpin with the pin button
- **GIVEN** the list `Work` is pinned
- **WHEN** the user clicks its pin button
- **THEN** `Work` is removed from "My favorites"

#### Scenario: Pin order is saved
- **GIVEN** the user pinned `Home`, then `Work`
- **WHEN** Obsidian restarts
- **THEN** "My favorites" shows `Home` before `Work`

#### Scenario: Collapsed favorites with entries stay collapsed
- **GIVEN** "My favorites" is collapsed and holds `Home`
- **WHEN** the user pins the list `Work`
- **THEN** "My favorites" stays collapsed
