# shixu-migration Specification

## Purpose

Defines what Quiet Tasks carries over from the plugin's former id `shixu` ("Shixu"). It is temporary:
the whole capability can be removed once installations have moved over.

## Requirements

### Requirement: Data of the former plugin

When the plugin starts and has no saved settings, and the folder of the plugin with the id `shixu`
holds a readable settings file, the plugin SHALL copy these before it reads its settings: the old
settings, the old plugin's `deleted-tasks.md` and `activity-log.md` unless a file of that name exists
already, and the state of the focus timer on this device. It SHALL NOT change or delete anything of the
old plugin. A part that cannot be copied SHALL be logged to the console and SHALL NOT keep the plugin
from starting. The calendar cache, hotkeys, `obsidian://shixu` links and `shixu_…` properties in list
files SHALL NOT be carried over.

#### Scenario: First start after the rename
- **GIVEN** `.obsidian/plugins/shixu/` holds settings with the task folder `Shixu/Tasks`, a deleted tasks file and an activity log, and Quiet Tasks was never started
- **WHEN** Quiet Tasks starts
- **THEN** its task folder is `Shixu/Tasks`, both files are in `.obsidian/plugins/quiet-tasks/`, and the files in `.obsidian/plugins/shixu/` are unchanged

#### Scenario: Focus timer on this device
- **GIVEN** the old plugin counted 3 focus sessions on this device
- **WHEN** Quiet Tasks starts for the first time
- **THEN** the count of 3 sessions is kept

#### Scenario: Settings already saved
- **GIVEN** Quiet Tasks has saved settings with the task folder `Work`
- **WHEN** it starts and `.obsidian/plugins/shixu/` still exists
- **THEN** the task folder stays `Work` and nothing is copied

#### Scenario: Never used before
- **GIVEN** there is no folder `.obsidian/plugins/shixu/` and Obsidian is in English
- **WHEN** Quiet Tasks starts for the first time
- **THEN** the task folder is `Projects/Tasks`

#### Scenario: Unreadable old settings
- **GIVEN** the old plugin's settings file is not valid JSON
- **WHEN** Quiet Tasks starts for the first time
- **THEN** it starts with the default settings

### Requirement: Emoji shorthands of the former plugin

If the old settings have the former setting "Emoji shorthands" off, the plugin SHALL turn off the emoji
of each field the setting applied to: important, urgent, shelved, goal, blocked-by, link and source
(see settings "Emoji choice per field"). Dates, time and repeat rule, which the old plugin always wrote as
emojis, SHALL keep theirs. Otherwise all emojis SHALL be on.

#### Scenario: Shorthands turned off
- **GIVEN** the old settings have "Emoji shorthands" off
- **WHEN** Quiet Tasks starts for the first time
- **THEN** an important task with a date is written as `- [ ] a 📅 2026-12-05 [important::yes]`

#### Scenario: Shorthands turned on
- **GIVEN** the old settings have "Emoji shorthands" on, or do not contain it
- **WHEN** Quiet Tasks starts for the first time
- **THEN** every field is written as its emoji
