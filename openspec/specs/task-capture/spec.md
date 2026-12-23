# task-capture Specification

## Purpose

Defines how tasks are captured from notes: "Add to Quiet Tasks" takes the selected text or the current
line of a note into the "New task" dialog, or several list items into a list at once, with a source
link back to the note; "Add task about this note" creates a task about a whole note.

## Requirements

### Requirement: Add to Quiet Tasks

The plugin SHALL add "Add to Quiet Tasks" to the context menu of the Markdown editor, with the plugin's
icon, and as the command `capture-selection` "Add to Quiet Tasks". Both SHALL take the selected text, or
the current line when nothing is selected, and open the "New task" dialog prefilled with it (see "Text
taken from the note"), with a source link to the note (see "Source link"). With text, the dialog SHALL
be headed "New task from selection" instead of "New task". The dialog SHALL work
whether or not the Quiet Tasks view is open. In the reading view the entry and the command SHALL NOT be
offered.

#### Scenario: Selected text
- **GIVEN** the note `Meeting notes` is open in the editor and the user selected `Send the slides to Anna`
- **WHEN** the user right-clicks the selection and chooses "Add to Quiet Tasks"
- **THEN** the dialog "New task from selection" opens with the title `Send the slides to Anna` and the source link `[[Meeting notes]]`

#### Scenario: Current line
- **GIVEN** nothing is selected and the cursor is in the line `Call the plumber tomorrow`
- **WHEN** the user runs "Add to Quiet Tasks" from the command palette
- **THEN** the dialog opens with the title `Call the plumber tomorrow` and the preview shows tomorrow's date

#### Scenario: Empty line
- **GIVEN** nothing is selected and the cursor is in an empty line of `Project X`
- **WHEN** the user runs "Add to Quiet Tasks"
- **THEN** the dialog opens with an empty title and the source link `[[Project X]]`

#### Scenario: View not open
- **GIVEN** the Quiet Tasks view is not open
- **WHEN** the user runs "Add to Quiet Tasks" in a note
- **THEN** the dialog opens, and creating the task adds it to the selected list without opening the view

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
- **THEN** the dialog shows the title `Pay rent`, the due date 2026-12-28, the priority "Important" and the tags `#home`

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

### Requirement: Several list items

When the selection holds two or more list items at its lowest indentation, "Add to Quiet Tasks" SHALL NOT
open the dialog. It SHALL open the list picker (see commands "List picker"), titled "Add N tasks to
list…" and listing all lists, and on a choice SHALL add one task per such item to the end of that list,
in the order of the note, as one undo step. Each item SHALL be read as in "Text taken from the note",
without the dialog: checked items as completed (dated with their `✅` date, or today), other items with
quick add. Items nested under an item SHALL become its subtasks, other nested lines its note, as with
task lines pasted from outside (see task-clipboard "Pasting task lines from outside"). Each new
top-level task SHALL get the source link. The notice "Added N tasks to "<list>"" SHALL be shown.
Escape in the picker SHALL add nothing.

#### Scenario: Plain list
- **GIVEN** the selection in `Party` is `- Buy balloons`, `- Order cake friday` and `- Invite neighbours`, and today is Tuesday 2026-12-22
- **WHEN** the user chooses "Add to Quiet Tasks" and picks `Home`
- **THEN** `Home.md` ends with the tasks `Buy balloons`, `Order cake` dated 2026-12-25 and `Invite neighbours`, each with the source link `[[Party]]`
- **AND** the notice reads "Added 3 tasks to "Home""

#### Scenario: Nested items and checked items
- **GIVEN** the selection is `- [ ] Pack`, `  - [ ] Charger`, `  - [x] Passport` and `- [x] Book hotel ✅ 2026-12-20`
- **WHEN** the user adds it to `Travel`
- **THEN** `Travel.md` gets the open task `Pack` with the open subtask `Charger` and the completed subtask `Passport`, and the completed task `Book hotel` with the completion date 2026-12-20

#### Scenario: One undo step
- **GIVEN** three tasks were added to `Home` from a selection
- **WHEN** the user presses Ctrl+Z in the Quiet Tasks view
- **THEN** all three tasks are removed

#### Scenario: Cancel the picker
- **WHEN** the user chooses "Add to Quiet Tasks" on a selection of two list items and presses Escape in the picker
- **THEN** no task is added and the note is unchanged

#### Scenario: One item
- **WHEN** the user selects the single item `- Buy balloons` and chooses "Add to Quiet Tasks"
- **THEN** the dialog "New task from selection" opens with the title `Buy balloons`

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
- **WHEN** the user creates the task from the dialog with "Use emoji shorthands" on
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

### Requirement: Replace selection with link

When the dialog was opened by "Add to Quiet Tasks" with text, it SHALL show the toggle "Replace selection
with link", on or off as the user left it last time (see settings "Capture settings"). When the
task is created with it on, the task SHALL get a block id (see task-file-format "Block ids written
on request") and the captured text in the note SHALL be replaced by `[[<list link>#^<block id>|<title>]]`,
where `<list link>` is the shortest unambiguous link text of the list file. When the captured text was
a list item, its indentation and list marker SHALL be kept and its checkbox removed. With "Several list
items", the same setting SHALL apply: each captured top-level item SHALL be replaced by a link to its
task, and its nested lines SHALL be removed. The replacement SHALL be one edit of the note that Ctrl+Z
in the note undoes; it SHALL NOT be part of the undo step of the task.

#### Scenario: Replace a sentence
- **GIVEN** "Replace selection with link" is on and the user selected `Send the slides` in `Meeting notes`
- **WHEN** the user creates the task in the list `Work`
- **THEN** `Work.md` gets `- [ ] Send the slides ↪️[[Meeting notes]] ^qx-` followed by six lower-case letters or digits
- **AND** the selection in the note reads `[[Work#^qx-…|Send the slides]]` with that block id

#### Scenario: Replace a checkbox line
- **GIVEN** "Replace selection with link" is on
- **WHEN** the user captures the line `  - [ ] Pay rent 📅 2026-12-28` into `Home`
- **THEN** the line in the note reads `  - [[Home#^qx-…|Pay rent]]`

#### Scenario: Remembered
- **GIVEN** the user turned "Replace selection with link" off and created a task
- **WHEN** the user runs "Add to Quiet Tasks" again
- **THEN** the toggle is off

#### Scenario: Undo in the note
- **GIVEN** a selection was replaced with a link to the new task
- **WHEN** the user presses Ctrl+Z in the note
- **THEN** the note shows the captured text again and the task stays in its list

#### Scenario: Not without text
- **WHEN** the dialog is opened by "Add to Quiet Tasks" on an empty line, or by "Add task about this note"
- **THEN** it shows no "Replace selection with link" toggle

### Requirement: Add task about this note

The plugin SHALL add "Add task about this note" to the file menu of Markdown files, with the plugin's
icon, and as the command `capture-note` "Add task about this note" for the active note. Both SHALL open
the "New task" dialog with an empty title and the source link `[[Note]]`.

#### Scenario: From the file explorer
- **WHEN** the user right-clicks `Project X.md` in the file explorer and chooses "Add task about this note"
- **THEN** the "New task" dialog opens with an empty title, the focus in the title and the source link `[[Project X]]`

#### Scenario: Not for other files
- **WHEN** the user right-clicks a PDF or a folder in the file explorer
- **THEN** the menu has no "Add task about this note"

### Requirement: Not offered in list files

"Add to Quiet Tasks" and "Add task about this note" SHALL NOT be offered, as menu entries or commands, for
files in the task folder.

#### Scenario: List file in the editor
- **GIVEN** the list file `Tasks/Work.md` is open in the editor
- **WHEN** the user right-clicks a task line
- **THEN** the menu has no "Add to Quiet Tasks" and the command palette offers neither command

### Requirement: Capture on phones

The commands SHALL work on phones and tablets like on the desktop, also from the mobile toolbar when
the user adds them there. Where Obsidian mobile shows plugin entries in the editor's menu and the file
menu, the entries SHALL be shown there too. The list picker and the dialog SHALL follow the phone
layout (see mobile).

#### Scenario: Command from the mobile toolbar
- **GIVEN** the user added "Add to Quiet Tasks" to the mobile toolbar and selected a line on a phone
- **WHEN** the user taps it
- **THEN** the "New task" dialog opens prefilled with the line
