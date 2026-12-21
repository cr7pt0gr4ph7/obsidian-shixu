## MODIFIED Requirements

### Requirement: Initial and saved quick-add languages

The initial quick-add languages SHALL be Chinese and English; German SHALL start turned off. Unsupported values in the saved quick-add languages SHALL be dropped. A saved empty list (all
languages turned off) SHALL be kept.

#### Scenario: All languages turned off
- **GIVEN** the user turned off all quick-add languages
- **WHEN** Obsidian restarts
- **THEN** all languages are still off

#### Scenario: Unsupported value dropped
- **GIVEN** the saved quick-add languages are English and `fr`
- **WHEN** the plugin starts
- **THEN** the saved quick-add languages become English only

#### Scenario: No saved languages
- **GIVEN** the settings file contains other settings but no quick-add languages
- **WHEN** the plugin starts
- **THEN** Chinese and English are saved as quick-add languages

### Requirement: Quick add settings and help

Under "Quick add parsing" the settings SHALL have one toggle per language (Chinese, English, German) as
described in quick-add-parsing, and at the end a "Help & quick syntax" section about quick syntax, tag filters,
search, mouse/touch actions and keyboard shortcuts.

#### Scenario: Turn off Chinese
- **WHEN** the user turns off Chinese
- **THEN** new tasks no longer recognize Chinese keywords

#### Scenario: Language toggles
- **WHEN** the user opens "Quick add parsing"
- **THEN** there is one toggle each for Chinese, English and German, each describing the keywords of its language

#### Scenario: Help section
- **WHEN** the user scrolls to the end of the settings tab
- **THEN** a "Help & quick syntax" section explains quick syntax, tag filters, search, mouse and touch actions and keyboard shortcuts
