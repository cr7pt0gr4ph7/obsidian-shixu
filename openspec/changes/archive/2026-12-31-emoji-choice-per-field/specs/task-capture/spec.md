## MODIFIED Requirements

### Requirement: Text taken from the note

The plugin SHALL turn the text into the dialog's values as follows. A list marker (`-`, `*`, `+`, `1.`)
and quote markers (`>`) at the start of a line SHALL be removed. A line with a checkbox (`- [ ]`,
`- [x]`, `- [-]`) SHALL be read like a task line of a list file: its attributes, tags and links SHALL
fill the dialog's fields and the title SHALL be what remains, and a block id SHALL be dropped. A
checked line (`- [x]`) SHALL preset the dialog to create the task as done: "Create as done" is the
dialog's main button, and Enter and Ctrl/Cmd+Enter create the task as done, with the line's `✅` date
if it has one. Any other line SHALL be put into the title and parsed with quick add as the user types.
When the text has several lines and is not "Several list items", the first non-empty line SHALL be the
title and the other lines the note.

#### Scenario: Checkbox line with attributes
- **WHEN** the user captures the line `- [ ] Pay rent 📅 2026-12-28 ⏫ #home`
- **THEN** the dialog shows the title `Pay rent`, the date 2026-12-28, the priority "Important" and the tags `#home`

#### Scenario: Checked line
- **WHEN** the user captures the line `- [x] Called the bank ✅ 2026-12-21`
- **THEN** the dialog shows the title `Called the bank` and "Create as done" as its main button
- **WHEN** the user presses Enter
- **THEN** a completed task is added with the date and completion date 2026-12-21: with emoji shorthands on, `- [x] Called the bank 📅 2026-12-21 ↪️[[<note>]] ✅ 2026-12-21`

#### Scenario: Block id dropped
- **WHEN** the user captures the line `- [ ] Review the plan ^review`
- **THEN** the dialog's title is `Review the plan`

#### Scenario: Bullet and quote markers
- **WHEN** the user captures the line `> - Order new toner`
- **THEN** the dialog's title is `Order new toner`

#### Scenario: Paragraph
- **WHEN** the user selects the lines `Ask IT about the VPN`, `It drops every hour.` and `Since Monday.`
- **THEN** the dialog's title is `Ask IT about the VPN` and its note holds `It drops every hour.` and `Since Monday.`

### Requirement: Source link

A task captured from a note SHALL get a link of the type `source` (see task-links "Link types") to the
note, as its first link. It SHALL point to the nearest heading above the start of the selection or
cursor, `[[Note#Heading]]`, or to the note, `[[Note]]`, when there is no such heading or the heading
contains `#`, `^`, `|`, `[` or `]`. It SHALL be a wikilink with the shortest link text that is
unambiguous from the list file, whatever Obsidian's link format setting is. The dialog SHALL show the
source link below the title with the source icon and an `x` button that leaves it out; the plugin
SHALL NOT write anything into the note for the source link.

#### Scenario: Nearest heading
- **GIVEN** the note `Meeting notes` has the heading `## Agenda` above the selected line `Send the slides`
- **WHEN** the user creates the task from the dialog with emoji shorthands on
- **THEN** the task line is `- [ ] Send the slides ↪️[[Meeting notes#Agenda]]`
- **AND** the note `Meeting notes` is unchanged

#### Scenario: Ambiguous note name
- **GIVEN** the vault has `Work/Plan.md` and `Home/Plan.md`, and the user captures a line of `Work/Plan.md` without headings
- **THEN** the source link is `[[Work/Plan]]`

#### Scenario: Leave the source link out
- **WHEN** the user clicks the `x` of the source link in the dialog and creates the task
- **THEN** the task has no source link

#### Scenario: Heading that can't be linked
- **GIVEN** the selected line is below the heading `## Q1 [draft]` of `Plan`
- **THEN** the source link is `[[Plan]]`
