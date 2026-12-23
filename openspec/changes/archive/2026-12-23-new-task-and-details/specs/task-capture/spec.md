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
- **THEN** a completed task is added with the date and completion date 2026-12-21: with "Use emoji shorthands" on, `- [x] Called the bank 📅 2026-12-21 ↪️[[<note>]] ✅ 2026-12-21`

#### Scenario: Block id dropped
- **WHEN** the user captures the line `- [ ] Review the plan ^review`
- **THEN** the dialog's title is `Review the plan`

#### Scenario: Bullet and quote markers
- **WHEN** the user captures the line `> - Order new toner`
- **THEN** the dialog's title is `Order new toner`

#### Scenario: Paragraph
- **WHEN** the user selects the lines `Ask IT about the VPN`, `It drops every hour.` and `Since Monday.`
- **THEN** the dialog's title is `Ask IT about the VPN` and its note holds `It drops every hour.` and `Since Monday.`
