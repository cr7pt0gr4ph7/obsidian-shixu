# inline-add-row Specification

## Purpose

Defines the "Add task" line in cards and columns: where it is shown, the field it turns into, its
keys, the defaults it takes from its card, the live preview, the list chip of day cards, handing
over to the "New task" dialog, switching between tasks and subtasks, focus and scroll after adding, input method editors and phones. Also
defines the "Add subtask" line of a task's expanded subtasks.

## Requirements

### Requirement: Add task line

The plugin SHALL show an "Add task" line with a plus icon after the open tasks and above the
completed tasks of: each list section of "All" in the list layout, the single list, and each day
card of "My day" and "My week". In each list column of the kanban layout the line SHALL be pinned
below the column's tasks, so it stays visible while the column is scrolled. At rest the line SHALL
be muted text without a field, also on cards without tasks. On a card without tasks the line SHALL
take the place of "No tasks": "No tasks" SHALL be shown only where the line is not. The line SHALL NOT be shown in a
collapsed section or card, in batch mode, in the "All" column of the kanban layout, or on the other
boards. Its tooltip SHALL be "Add task (Shift+N)" (see today-panel "Adding tasks in the Today
panel" for the panel's line).

#### Scenario: Line in a list section
- **GIVEN** the list `Home` has two open tasks and one completed task
- **WHEN** "All" is shown in the list layout
- **THEN** the `Home` section shows "Add task" below the two open tasks and above "Completed"

#### Scenario: No field at rest
- **GIVEN** "All" shows five list sections
- **THEN** each shows the line "Add task" and no text field is shown

#### Scenario: Empty card
- **GIVEN** the list `Home` has no tasks
- **WHEN** "All" is shown in the list layout with the quick filter "All"
- **THEN** the `Home` section shows the line "Add task" and not "No tasks"

#### Scenario: Empty kanban column
- **GIVEN** the list `Home` has no tasks
- **WHEN** "All" is shown in the kanban layout
- **THEN** the `Home` column shows the line "Add task" and not "No tasks"

#### Scenario: Empty card in batch mode
- **GIVEN** the list `Home` has no tasks
- **WHEN** batch mode is on in "All" in the list layout
- **THEN** the `Home` section shows "No tasks" and no line "Add task"

#### Scenario: Pinned in a kanban column
- **GIVEN** the `Work` column of the kanban layout has more tasks than fit and is scrolled to its top
- **THEN** "Add task" is visible at the bottom of the `Work` column

#### Scenario: Kanban All column
- **WHEN** "All" is shown in the kanban layout
- **THEN** the "All" column shows no "Add task" line

#### Scenario: Day cards
- **WHEN** "My day" shows three days
- **THEN** each expanded day card shows "Add task" below its open tasks

#### Scenario: Collapsed card
- **GIVEN** the user collapsed the `Work` section of "All"
- **THEN** the `Work` section shows no "Add task" line

#### Scenario: Batch mode
- **WHEN** the user turns batch mode on
- **THEN** no "Add task" line is shown

#### Scenario: Other boards
- **WHEN** "Matrix", "Schedule", "My month", "Unscheduled", "Recurring", "Waiting for" or the board layout of "My day" or "My week" is shown
- **THEN** no "Add task" line is shown

### Requirement: Opening the field

Clicking the "Add task" line SHALL turn it into a text field in place, with the focus in it. Only
one field SHALL be open at a time: opening another one closes the first. Shift+`N` (see main-view
"Keyboard shortcuts") SHALL open the field of the card that holds the selected task, otherwise of
the first card that shows the line, and scroll it into view. It SHALL NOT open an "Add subtask" line.

#### Scenario: Click opens the field
- **WHEN** the user clicks "Add task" in the `Home` section
- **THEN** the line becomes a text field with the focus in it, and the other sections still show the line

#### Scenario: One field at a time
- **GIVEN** the field of the `Home` section is open and empty
- **WHEN** the user clicks "Add task" in the `Work` section
- **THEN** the field of `Work` is open and `Home` shows the line again

#### Scenario: Shift+N with a selected task
- **GIVEN** a task of the list `Work` is selected in "All"
- **WHEN** the user presses Shift+`N`
- **THEN** the field of the `Work` section opens with the focus in it

#### Scenario: Shift+N with expanded subtasks
- **GIVEN** the subtasks of a task in `Home` are expanded in "All"
- **WHEN** the user presses Shift+`N`
- **THEN** the field "Add task" of the `Home` section opens, not the task's "Add subtask" line

#### Scenario: Shift+N without a selection
- **GIVEN** "My day" is shown and no task is selected
- **WHEN** the user presses Shift+`N`
- **THEN** the field of today's card opens

### Requirement: Adding a task

Enter, Shift+Enter or Ctrl/Cmd+Enter in the field SHALL add the task to the end of its list, with the text read
by quick-add parsing, show the notice "Added to <list>" and clear the field. Enter SHALL keep it
open; Shift+Enter and Ctrl/Cmd+Enter SHALL go on to the task's subtasks (see "Switching between tasks and subtasks"). When the
task is not shown in the card it was typed in because of a recognized date, the notice SHALL also
name the date. An empty field SHALL add nothing. A second submission while one is in progress SHALL
be ignored. Each added task SHALL be one undo step.

#### Scenario: Add with Enter
- **GIVEN** the field of the `Home` section is open
- **WHEN** the user types `Buy bread` and presses Enter
- **THEN** `- [ ] Buy bread` is appended to `Home`, the notice "Added to "Home"" is shown and the field is empty and open

#### Scenario: Several tasks in a row
- **GIVEN** the field of the `Home` section is open
- **WHEN** the user types `First`, presses Enter, types `Second` and presses Enter
- **THEN** `Home` ends with the tasks `First` and `Second`, in this order

#### Scenario: Ctrl+Enter adds
- **WHEN** the user types `Buy bread` and presses Ctrl+Enter (Cmd+Enter on macOS)
- **THEN** the open task `Buy bread` is added, once

#### Scenario: Quick-add parsing
- **GIVEN** today is 2026-12-18 and the field of the `Home` section is open
- **WHEN** the user types `Report tomorrow 3pm #work` and presses Enter
- **THEN** `- [ ] Report #work 📅 2026-12-19 ⏰ 15:00` is appended to `Home`

#### Scenario: Empty field
- **WHEN** the user presses Enter in the empty field
- **THEN** no task is added and the field stays open

#### Scenario: Task lands on another day
- **GIVEN** today is 2026-12-18 and the field of today's card in "My day" is open with the list `Home`
- **WHEN** the user types `Dentist tomorrow` and presses Enter
- **THEN** the task is added with the date 2026-12-19 and the notice reads "Added to "Home" · Tomorrow"

#### Scenario: Undo an added task
- **GIVEN** the user added `First` and `Second` from the field and left it
- **WHEN** the user presses Ctrl+Z
- **THEN** `Second` is removed and `First` stays

### Requirement: Adding a task as done

Ctrl/Cmd+Shift+Enter in the field SHALL add the task as done, as "Create as done" of
the "New task" dialog does: completed on its date, or on today when it has none, with the notice
"Added completed task to <list>". The field SHALL be cleared and stay open.

#### Scenario: Ctrl+Shift+Enter adds as done
- **GIVEN** today is 2026-12-18 and the field of the `Home` section is open
- **WHEN** the user types `Call mum` and presses Ctrl+Shift+Enter (Cmd+Shift+Enter on macOS)
- **THEN** `Call mum` is added to `Home` as a completed task with the date 2026-12-18, the notice "Added completed task to "Home"" is shown and the field is empty and open

### Requirement: Defaults from the card

A task added from the field SHALL get the list of its list section, single list or kanban column,
or the date of its day card, and the active tag. Values recognized in the text SHALL take
precedence, and tags from both SHALL be combined. On a day card the list SHALL be the one shown by
the list chip. The task SHALL also get its list's defaults for new tasks (see task-operations
"Adding a task"): the default date only when neither the text nor the day card gives a date.

#### Scenario: List of the section
- **WHEN** the user adds `Buy bread` from the field of the `Home` section
- **THEN** the task is added to `Home` without a date

#### Scenario: Date of the day card
- **WHEN** the user adds `Buy bread` from the field of the card of 2026-12-21 in "My week"
- **THEN** the task is added with the date 2026-12-21

#### Scenario: Active tag
- **GIVEN** the tag filter `#errand` is active
- **WHEN** the user adds `Buy bread #food` from the field of the `Home` section
- **THEN** the task gets the tags `#food` and `#errand`

#### Scenario: Typed date wins over the card
- **GIVEN** today is 2026-12-18
- **WHEN** the user adds `Dentist tomorrow` from the field of the card of 2026-12-18
- **THEN** the task is added with the date 2026-12-19

#### Scenario: List defaults
- **GIVEN** today is 2026-12-18 and the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the user adds `Buy stamps` from the field of the `Errands` section
- **THEN** the task is added with the date 2026-12-18 and the tag `#out`

#### Scenario: Day card wins over the default date
- **GIVEN** the list chip of the card of 2026-12-21 in "My week" shows `Errands`, which has `default-date: today` and `default-tags: [out]`
- **WHEN** the user adds `Buy stamps` from the field of that card
- **THEN** the task is added with the date 2026-12-21 and the tag `#out`

### Requirement: List chip

On day cards the open field SHALL show a chip with the name of the list the task goes to, in the
list's color: the list of an active list filter, otherwise the list used for the previous new task,
otherwise the first list. Clicking the chip SHALL open the list suggestions, including "New list";
the picked list SHALL be used for the tasks added next and remembered as the default for the next
new task. The fields of list sections, the single list and kanban columns SHALL show no chip.

#### Scenario: Chip shows the previous list
- **GIVEN** the user's previous new task went to the list `Errands`
- **WHEN** the user opens the field of today's card in "My day"
- **THEN** the field shows the chip `Errands`

#### Scenario: Change the list
- **GIVEN** the field of today's card shows the chip `Errands`
- **WHEN** the user clicks the chip, picks `Work` and adds `Send report`
- **THEN** the task is added to `Work`, the chip shows `Work` and the focus is in the field

#### Scenario: Picked list is remembered
- **GIVEN** the user picked `Work` in the chip and added a task
- **WHEN** the user opens "New task" from the header of "All"
- **THEN** the list `Work` is selected

#### Scenario: No chip in a list section
- **WHEN** the user opens the field of the `Home` section
- **THEN** the field shows no list chip

### Requirement: Live preview in the field

While the user types in the field, the plugin SHALL show the chips of quick-add parsing "Live
preview" below it. The preview SHALL take no room while nothing is recognized.

#### Scenario: Chips below the field
- **WHEN** the user types `Report tomorrow 3pm #work` in the field
- **THEN** chips for tomorrow's date, ⏰ 15:00 and `#work` are shown below the field

#### Scenario: Nothing recognized in the field
- **WHEN** the user types `Buy bread` in the field
- **THEN** no preview is shown

#### Scenario: Preview gone after adding
- **GIVEN** the field shows chips for `Report tomorrow`
- **WHEN** the user presses Enter
- **THEN** the field is empty and no preview is shown

#### Scenario: Chip switched off for one task
- **GIVEN** the field holds `Read today` and the chip "Today" is off
- **WHEN** the user presses Enter and types `Write today`
- **THEN** `Read today` is added without the date from the text, and the chip "Today" of the next task is on

### Requirement: Handing over to the dialog

Alt+Enter in the field, or its expand button with the tooltip "Open in "New task" (Alt+Enter)",
SHALL open the "New task" dialog with the field's text as the title and the card's defaults (list,
date, active tag) preset, the chips that were switched off still off, and close the field. Nothing SHALL be added until the dialog is confirmed.

#### Scenario: Alt+Enter opens the dialog
- **GIVEN** the field of the `Home` section holds `Plan trip`
- **WHEN** the user presses Alt+Enter
- **THEN** "New task" opens with the title `Plan trip` and the list `Home`, no task is added and the `Home` section shows the line again

#### Scenario: Expand button on a day card
- **GIVEN** the field of the card of 2026-12-21 holds `Plan trip` and its chip shows `Work`
- **WHEN** the user clicks the expand button
- **THEN** "New task" opens with the title `Plan trip`, the list `Work` and the date 2026-12-21

#### Scenario: Empty field
- **WHEN** the user presses Alt+Enter in the empty field of the `Home` section
- **THEN** "New task" opens with an empty title and the list `Home`

#### Scenario: Chips switched off
- **GIVEN** the field holds `Read today #a` and the chip "Today" is off
- **WHEN** the user presses Alt+Enter
- **THEN** "New task" opens with the title `Read today #a`, and its chip "Today" is off

### Requirement: Leaving the field

Escape in the field SHALL discard its text and show the line again. When the focus leaves an empty
field, the line SHALL be shown again. When the focus leaves a field with text, the text SHALL be
kept in the field and no task SHALL be added; the text SHALL be dropped when the board is left.

#### Scenario: Escape discards
- **GIVEN** the field of the `Home` section holds `Buy br`
- **WHEN** the user presses Escape
- **THEN** no task is added, the section shows the line "Add task" and the Quiet Tasks tab stays active

#### Scenario: Click elsewhere with an empty field
- **GIVEN** the field of the `Home` section is open and empty
- **WHEN** the user clicks a task row
- **THEN** the `Home` section shows the line again

#### Scenario: Click elsewhere with text
- **GIVEN** the field of the `Home` section holds `Buy br`
- **WHEN** the user clicks a task row
- **THEN** no task is added and the field still holds `Buy br`

### Requirement: Focus and scroll after adding

After a task is added from the field, the field SHALL keep the focus, the detail drawer SHALL NOT
open, the board and its columns SHALL keep their scroll positions, and the field SHALL be scrolled
into view if the new row pushed it out. With the sort mode "Manual" the new task SHALL appear
directly above the field; with other sort modes it appears where the sort mode puts it.

#### Scenario: Focus stays in the field
- **WHEN** the user adds `Buy bread` from the field of the `Home` section
- **THEN** the focus is in the field and the detail drawer is closed

#### Scenario: New task above the field
- **GIVEN** the sort mode is "Manual"
- **WHEN** the user adds `Buy bread` from the field of the `Home` section
- **THEN** `Buy bread` is the last open task of the section, directly above the field

#### Scenario: Field stays in view
- **GIVEN** the field of the `Home` section is at the bottom edge of the board
- **WHEN** the user adds a task
- **THEN** the field is fully visible

#### Scenario: Kanban column keeps its scroll
- **GIVEN** the `Work` column is scrolled to its middle
- **WHEN** the user adds a task from the field of the `Work` column
- **THEN** the column keeps its scroll position and the field keeps the focus

### Requirement: Input method editors in the field

Keys an input method editor uses while it composes text in the field SHALL NOT add a task, open the
dialog or close the field.

#### Scenario: Enter confirms a composition
- **GIVEN** the user is composing `买面包` with an input method editor in the field
- **WHEN** the user presses Enter to confirm the composition
- **THEN** no task is added and the field holds `买面包`

#### Scenario: Escape cancels a composition
- **GIVEN** the user is composing text with an input method editor in the field
- **WHEN** the user presses Escape
- **THEN** the composition is cancelled, the field stays open and keeps its other text

### Requirement: Add task line on phones

On touch devices and at widths up to 760 pixels the line SHALL be shown as on the desktop. A tap
SHALL open the field with the on-screen keyboard, and the field SHALL be scrolled above the
keyboard. The keyboard's Enter key SHALL add the task and keep the field and the keyboard open. The
field SHALL show a send button that adds the task, next to the expand button.

#### Scenario: Tap opens the field
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps "Add task" in the `Home` section
- **THEN** the field is open with the focus in it and is visible above the on-screen keyboard

#### Scenario: Send button
- **GIVEN** the field holds `Buy bread` on a phone
- **WHEN** the user taps the send button
- **THEN** the task is added, the field is empty and the focus stays in it

#### Scenario: Tap outside
- **GIVEN** the field is open and empty on a phone
- **WHEN** the user taps a task row
- **THEN** the line is shown again

### Requirement: Templates in the field

A text that starts with `/` in the "Add task" field SHALL open the template suggestions (see
templates "Template suggestions"). Picking a template SHALL add the template's task with its
subtasks to the end of the field's list at once, as one undo step, with the day of the field's card
as the given day of templates "The template's day" (none in a card without a day); the card's
other defaults SHALL apply as to a typed task where the template's task sets no value of its own.
The notice SHALL read "Added to <list>", and the field SHALL be cleared and stay open.

#### Scenario: Template in a day card
- **GIVEN** the task template `Trip` reads `- [ ] Trip 📅 {{date}}` with the subtask `  - [ ] Pack 📅 {{date-1d}}`, and the field of the day card of 2026-12-24 is open with the list `Home`
- **WHEN** the user types `/trip` and presses Enter on the suggestion
- **THEN** `- [ ] Trip 📅 2026-12-24` with the subtask `  - [ ] Pack 📅 2026-12-23` is appended to `Home`, the notice "Added to "Home"" is shown and the field is empty and open

#### Scenario: Template in a list section
- **GIVEN** today is 2026-12-20, the task template `- [ ] Send invoice 📅 {{date+3d}}` and the open field of the `Work` section
- **WHEN** the user picks the template
- **THEN** `- [ ] Send invoice 📅 2026-12-23` is appended to `Work`

#### Scenario: Suggestions closed with Escape
- **GIVEN** the field holds `/tr` and the suggestions are shown
- **WHEN** the user presses Escape
- **THEN** the suggestions close, the field stays open and still holds `/tr`

### Requirement: Add subtask line

A task whose subtasks are expanded in its row SHALL show a muted "Add subtask" line with a plus icon
after its open subtasks and above "Completed subtasks (n)", indented like the subtasks, on every
board with task rows and in the Today panel. This SHALL also apply to a subtask that has expanded
subtasks of its own. The line SHALL NOT be shown in batch mode.

It SHALL open, keep its draft and be left like the "Add task" line (see "Opening the field" and
"Leaving the field"), with the live preview and the phones' send button. If the task is shown in
several cards, only the clicked line SHALL open. Enter SHALL add the text, read by quick-add parsing,
as the last subtask, and Ctrl/Cmd+Shift+Enter as a completed one; the field SHALL be
cleared, stay open and keep the focus, and no notice SHALL be shown. Shift+Enter and Ctrl/Cmd+Enter SHALL add the
subtask too and go back to adding tasks (see "Switching between tasks and subtasks"). Each added
subtask SHALL be one undo step.

The subtask SHALL get no date from the day card, no active tag and none of the list's defaults for
new tasks. The field SHALL have no list chip, no template suggestions and no expand button, and
Alt+Enter SHALL do nothing in it.

#### Scenario: Line below the open subtasks
- **GIVEN** a task with the open subtasks `A` and `B` and the completed subtask `C`
- **WHEN** the user expands its subtasks
- **THEN** its row shows `A`, `B`, "Add subtask" and "Completed subtasks (1)", in this order

#### Scenario: No line while collapsed
- **GIVEN** the subtasks of a task are collapsed
- **THEN** no "Add subtask" line is shown

#### Scenario: No line in batch mode
- **GIVEN** the subtasks of a task are expanded
- **WHEN** the user turns batch mode on
- **THEN** no "Add subtask" line is shown

#### Scenario: Add several subtasks
- **GIVEN** the user clicked "Add subtask" of a task with the subtask `A`
- **WHEN** the user types `B`, presses Enter, types `C` and presses Enter
- **THEN** the task's subtasks are `A`, `B` and `C`, the field is empty and has the focus, and no drawer is open

#### Scenario: Add a completed subtask
- **WHEN** the user types `Done` in the field and presses Ctrl+Shift+Enter
- **THEN** `Done` is added as a completed subtask and the count of "Completed subtasks" goes up by one

#### Scenario: No defaults for subtasks
- **GIVEN** the tag filter `#home` is active in "My day" and a task of today's card has expanded subtasks
- **WHEN** the user adds `Buy paint` from its "Add subtask" line
- **THEN** the subtask `Buy paint` has no date and no tag

#### Scenario: Date typed in a subtask
- **GIVEN** today is 2026-12-05
- **WHEN** the user adds `Call shop tomorrow` from an "Add subtask" line
- **THEN** the subtask `Call shop` is added with the date 2026-12-06

#### Scenario: Subtask of a subtask
- **GIVEN** the subtask `A` has a subtask of its own and both levels are expanded
- **WHEN** the user adds `Deep` from the "Add subtask" line of `A`
- **THEN** `Deep` is the last subtask of `A`

#### Scenario: Task shown in several cards
- **GIVEN** a task from 2026-12-05 to 2026-12-06 with expanded subtasks is shown in two cards of "My day"
- **WHEN** the user clicks "Add subtask" in the second card
- **THEN** the field opens in the second card and the first card shows the line

#### Scenario: Select text with the mouse
- **GIVEN** an "Add subtask" field holds `Buy paint`
- **WHEN** the user drags the mouse over the text
- **THEN** the text is selected and the task row is not dragged

#### Scenario: Escape discards the subtask
- **WHEN** the user types `Bu` in the field and presses Escape
- **THEN** no subtask is added and the line "Add subtask" is shown

#### Scenario: Chip switched off
- **GIVEN** the "Add subtask" field holds `Read #a` and the chip "#a" is off
- **WHEN** the user presses Enter
- **THEN** the subtask `Read a` is added without the tag, and the chips of the next subtask are on

### Requirement: Switching between tasks and subtasks

After adding the task of an "Add task" field, Shift+Enter or Ctrl/Cmd+Enter SHALL expand the new task and open its
"Add subtask" field with the focus, although the task has no subtasks yet, also when the board does
not show the new task (see "New task the board does not show"). In the empty "Add task" field,
both SHALL do nothing.

In an "Add subtask" field, Shift+Enter or Ctrl/Cmd+Enter SHALL add the typed subtask, if any, and open an "Add task"
field with the focus: the one the task was added from, otherwise that of the card the task is shown
in, otherwise the first one on the board. On boards without "Add task" lines the subtask SHALL be
added and the field SHALL stay open.

A task without subtasks SHALL show its "Add subtask" line only while the field is open or holds a
draft. Ctrl/Cmd+Shift+Enter SHALL add as done without switching.

#### Scenario: On to the subtasks
- **GIVEN** the "Add task" field of the `Home` section is open
- **WHEN** the user types `Plan trip` and presses Ctrl+Enter (Cmd+Enter on macOS)
- **THEN** `Plan trip` is added to `Home`, and the "Add subtask" field below it is open and has the focus

#### Scenario: Shift+Enter switches too
- **GIVEN** the "Add task" field of the `Home` section is open
- **WHEN** the user types `Plan trip`, presses Shift+Enter, types `Pack` and presses Shift+Enter
- **THEN** the open task `Plan trip` has the open subtask `Pack`, and the "Add task" field of `Home` has the focus

#### Scenario: Back to tasks with a last subtask
- **GIVEN** the user added `Plan trip` with Ctrl+Enter and then the subtask `Book train` with Enter
- **WHEN** the user types `Pack` and presses Ctrl+Enter
- **THEN** `Plan trip` has the subtasks `Book train` and `Pack`, and the "Add task" field of `Home` is open and has the focus

#### Scenario: Back to tasks from the empty field
- **GIVEN** the user added `Plan trip` with Ctrl+Enter
- **WHEN** the user presses Ctrl+Enter in the empty "Add subtask" field
- **THEN** no subtask is added, the "Add task" field has the focus and `Plan trip` shows no "Add subtask" line

#### Scenario: Leaving without a subtask
- **GIVEN** the user added `Plan trip` with Ctrl+Enter
- **WHEN** the user presses Escape in the "Add subtask" field
- **THEN** `Plan trip` stays, without an "Add subtask" line

#### Scenario: From a clicked subtask line
- **GIVEN** the user clicked "Add subtask" of a task in the `Work` section
- **WHEN** the user types `Call` and presses Ctrl+Enter
- **THEN** the subtask is added and the "Add task" field of `Work` has the focus

#### Scenario: Task shown in another day card
- **GIVEN** today is 2026-12-18 and the "Add task" field of today's card in "My day" is open
- **WHEN** the user types `Dentist tomorrow` and presses Ctrl+Enter, and then Ctrl+Enter again
- **THEN** the "Add subtask" field opens in tomorrow's card, and then the "Add task" field of today's card has the focus

#### Scenario: Board without Add task lines
- **GIVEN** the user clicked "Add subtask" of a task in "Matrix"
- **WHEN** the user types `Call` and presses Ctrl+Enter
- **THEN** the subtask is added and the "Add subtask" field stays open with the focus

### Requirement: Moving the field with the keyboard

In an "Add task" or "Add subtask" field, Alt with the arrow keys SHALL move the place where the typed task is added,
in the Quiet Tasks view and in the Today panel, without changing an existing task:

- Alt+→ SHALL go one level down, to the "Add subtask" field of the last open task shown above the field on its level.
- Alt+← SHALL go one level up: from the subtasks of a subtask to those of the task it belongs to, and from the subtasks of a
  top-level task to the "Add task" field the task was added from, or else that of its card.
- Alt+↑ and Alt+↓ SHALL go from an "Add subtask" field to that of the previous or next open task on the same level in
  the card, and from an "Add task" field to that of the previous or next card.

Where there is no such place, nothing SHALL happen. The typed text, the preview chips switched off and the text selection
SHALL come along. A text that waited in the other field SHALL be shown there again once the carried one has gone on, is
added or is discarded. A task the field goes into SHALL be expanded; when the field leaves it without a subtask added, it SHALL
be collapsed again if it was collapsed before, except when the field goes further down inside it. A held Alt+→ or Alt+←
SHALL NOT repeat. While "Tab and Shift+Tab indent tasks" is on, Tab and Shift+Tab SHALL act as Alt+→ and Alt+← (see
task-operations "Tab as an indent key").

#### Scenario: One level up and down
- **GIVEN** `Home` contains `trip` with the subtask `train`, then `call`, and `Pack bags` is typed in the "Add subtask" field of `trip`
- **WHEN** the user presses Alt+→
- **THEN** the text is in the "Add subtask" field of `train`
- **WHEN** the user presses Alt+← twice
- **THEN** the text is in the "Add task" field of `Home`, with the focus and the cursor where it was in the text
- **WHEN** the user presses Alt+→ and Enter
- **THEN** `Pack bags` is a subtask of `call`

#### Scenario: To the next task
- **GIVEN** `Home` contains `x`, collapsed with a subtask, and `trip`, whose "Add subtask" field holds `Pack`
- **WHEN** the user presses Alt+↑
- **THEN** `x` is expanded and `Pack` is in its "Add subtask" field
- **WHEN** the user presses Alt+↓
- **THEN** `Pack` is in the field of `trip` again and `x` is collapsed

#### Scenario: To the next card
- **GIVEN** `Buy milk` is typed in the "Add task" field of `Home`, followed by the section `Work`
- **WHEN** the user presses Alt+↓ and Enter
- **THEN** `Buy milk` is added to `Work`

#### Scenario: Text waiting in the other field
- **GIVEN** the "Add task" field of `Home` holds the draft `Later` and `Pack` is typed in an "Add subtask" field
- **WHEN** the user presses Alt+← and Enter
- **THEN** `Pack` is added as a task and the field shows `Later`

#### Scenario: In the Today panel
- **GIVEN** `sub` is typed in the "Add task" field of a card of the Today panel whose last open task is `b`
- **WHEN** the user presses Alt+→
- **THEN** `sub` is in the "Add subtask" field of `b`

### Requirement: Keys in the placeholder

While it has the focus, the empty "Add task" field SHALL name its keys after its placeholder, with the keys in bold: "Add task ·
**↵** to create task · **shift ↵** or **ctrl ↵** to create & add subtasks". The empty "Add subtask" field
SHALL show "Add subtask · **↵** to create subtask · **shift ↵** or **ctrl ↵** to create & go back to tasks",
and on boards without "Add task" lines only "Add subtask · **↵** to create subtask". On macOS "ctrl"
SHALL be "cmd". A field too narrow for the text SHALL cut it off with "…"; the field's tooltip SHALL hold
the whole text. On touch devices the placeholder and the tooltip SHALL be "Add task" or "Add subtask"
alone. The lines at rest and a field without the focus SHALL NOT name the keys.

#### Scenario: Keys of the Add task field
- **WHEN** the user opens an "Add task" field
- **THEN** it shows "Add task · ↵ to create task · shift ↵ or ctrl ↵ to create & add subtasks" until something is typed

#### Scenario: Focus in the list chip
- **GIVEN** the empty "Add task" field of a day card is open
- **WHEN** the focus moves to its list chip
- **THEN** the field shows only "Add task", and the keys again once the focus is back in it

#### Scenario: Keys of the Add subtask field
- **WHEN** the user opens an "Add subtask" field in a list section
- **THEN** it shows "Add subtask · ↵ to create subtask · shift ↵ or ctrl ↵ to create & go back to tasks"

#### Scenario: Subtask keys on a board without Add task lines
- **WHEN** the user opens an "Add subtask" field in "Matrix"
- **THEN** it shows "Add subtask · ↵ to create subtask"

#### Scenario: Keys on macOS
- **GIVEN** Obsidian runs on macOS
- **THEN** the fields show "cmd ↵" in place of "ctrl ↵"

#### Scenario: Touch device
- **GIVEN** the device has a touch screen as its main pointer
- **WHEN** the user opens an "Add task" field
- **THEN** its placeholder is "Add task"

### Requirement: New task the board does not show

A task added with Shift+Enter or Ctrl/Cmd+Enter that the board does not show, because of its date, a filter, the
search or the chosen context, SHALL be shown as a row above the "Add task" line it was added with
while its subtasks are entered. It SHALL leave the board once no "Add subtask" field of the task or
of its subtasks is open or holds a draft: after going back to tasks, after Escape, and when
the empty field is left. A press inside the row SHALL keep it until the next press or key outside of
it. Opening another board or collapsing the card SHALL end it too.

If the board itself shows the task meanwhile, only that row SHALL stay, with the open field and the
focus.

#### Scenario: Subtasks of a task for a later day
- **GIVEN** today is 2026-12-18 and the "Add task" field of today's card in "My day" is open
- **WHEN** the user types `Dentist 2027-03-18`, presses Ctrl+Enter, types `Call`, presses Enter, types `Bring card` and presses Ctrl+Enter
- **THEN** today's card shows `Dentist` with its subtasks until the last Ctrl+Enter, and then the "Add task" field has the focus and the card shows `Dentist` no more

#### Scenario: Leaving the empty field
- **GIVEN** today's card shows such a task with its empty "Add subtask" field open
- **WHEN** the user presses Escape or clicks elsewhere
- **THEN** the card shows the task no more

#### Scenario: Draft of a subtask
- **GIVEN** today's card shows such a task and `Ca` is typed in its "Add subtask" field
- **WHEN** the user clicks elsewhere
- **THEN** the card still shows the task, with the draft

#### Scenario: A subtask makes the board show it
- **GIVEN** "All" is searched for `milk` and the user added `Shopping` with Ctrl+Enter
- **WHEN** the user adds the subtask `Oat milk`
- **THEN** the board shows `Shopping` once, among the matches, with the "Add subtask" field open and focused, and no notice is shown later

#### Scenario: Another board
- **GIVEN** today's card shows such a task
- **WHEN** the user opens "Unscheduled"
- **THEN** the notice for the task is shown

### Requirement: Notice for a task the board does not show

When such a task leaves the board, and the board shown then does not show it either, a notice SHALL
name the task and its list for 8 seconds, with the link "Show in list". A task that was deleted
meanwhile SHALL get none.

A click anywhere on the notice SHALL open the Quiet Tasks view, also from the Today panel, at the
task's list, expand the task, scroll its row into view, give it the focus and highlight it for
about 2 seconds. The detail drawer SHALL stay closed. The search, the filters and the chosen context
SHALL be removed only if they hide the task. With reduced motion the highlight SHALL not fade. If the
list still has no row for the task, its details SHALL open.

#### Scenario: Click on the notice
- **GIVEN** `Dentist` of the list `Home` left today's card, with the notice ""Dentist" is in "Home" and not shown here. Show in list"
- **WHEN** the user clicks the notice
- **THEN** the list `Home` is shown, and the row of `Dentist` has the focus and is highlighted for a moment

#### Scenario: Search that hides the task
- **GIVEN** the notice for `Dentist` is shown and the search is `milk`
- **WHEN** the user clicks the notice
- **THEN** the search is empty and the row of `Dentist` has the focus

#### Scenario: From the Today panel
- **GIVEN** the notice comes from the Today panel and the Quiet Tasks view is closed
- **WHEN** the user clicks the notice
- **THEN** the Quiet Tasks view opens at the list `Home` with the row of `Dentist` highlighted
