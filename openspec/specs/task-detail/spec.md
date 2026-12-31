# task-detail Specification

## Purpose

Defines the detail drawer that opens for a selected task: editing every attribute of the task,
its subtasks and its note, saving behavior, keyboard handling and the footer actions.

## Requirements

### Requirement: Opening and closing

Selecting a task (clicking its row, "Edit details", `↑`/`↓`) SHALL open the detail drawer over the
board, without narrowing it, on every section except "Memos" and "Statistics". In batch mode only
"Edit details" and a script or link that opens a task SHALL open it (see task-rows "Edit details in batch mode").
Where the setting "Open task details by double-click" is on, a click, `↑` and `↓` only select the task, and it SHALL stay
selected when the drawer closes (see task-rows "Opening details by double-click").
The drawer SHALL close with its close button, a click on the backdrop, Escape, the mobile "Back"
button or a swipe to the right on touch devices, saving pending edits first. If the task no longer
exists, the drawer SHALL close. Turning batch mode on or switching to "Memos" or "Statistics" SHALL
close the drawer as its close button would, so that it stays closed when batch mode ends or the user
switches back.

#### Scenario: Close with the backdrop
- **GIVEN** the user typed in the note
- **WHEN** the user clicks next to the drawer
- **THEN** the note is saved and the drawer closes

#### Scenario: Open by clicking a row
- **WHEN** the user clicks a task row in "All"
- **THEN** the detail drawer opens over the board and the board keeps its width

#### Scenario: Open from the task menu
- **WHEN** the user chooses "Edit details" in a task's menu
- **THEN** the detail drawer opens for that task

#### Scenario: Not in Memos, Statistics or batch mode
- **GIVEN** batch mode is on
- **WHEN** the user clicks a task row
- **THEN** no detail drawer opens

#### Scenario: Batch mode closes the drawer
- **GIVEN** the drawer is open and the user typed in the note
- **WHEN** the user turns batch mode on, then leaves it with Escape
- **THEN** the note is saved and the drawer stays closed

#### Scenario: Memos and Statistics close the drawer
- **GIVEN** the drawer is open
- **WHEN** the user switches to "Statistics" and back
- **THEN** the drawer stays closed

#### Scenario: Close button
- **GIVEN** the user typed in the title
- **WHEN** the user clicks the drawer's close button
- **THEN** the title is saved and the drawer closes

#### Scenario: Close with Escape
- **GIVEN** no field in the drawer has focus
- **WHEN** the user presses Escape
- **THEN** the drawer closes

#### Scenario: Task deleted elsewhere
- **GIVEN** a task is open in the drawer
- **WHEN** its line is removed from the list file in another editor
- **THEN** the drawer closes

### Requirement: List selector

The drawer's top left SHALL show the task's list as a pill in the list's color with its icon and the
list's name in a text input. The pill SHALL fill the width of the header that its buttons leave free,
with the arrow at its right end. While the input does not have focus, a name that does not fit SHALL be
shortened with an ellipsis in its middle, so that its start and its end stay visible; with focus, the input
SHALL hold the full name. The pill's tooltip SHALL be the full name. While the input has focus, the existing lists SHALL be suggested (all
of them until the user types, then those matching the text word by word, in the order of the
task-lists spec's "Word-by-word list matching"), followed by "New list" with a plus icon. Picking a
list, or leaving the input or pressing Enter with the name of an existing list typed (ignoring
case), SHALL move the task there (saving pending edits first), keep it open in the drawer and show a
notice; any other text SHALL be reverted. Picking "New list" SHALL create a list named like the
typed text and move the task there; without typed text it SHALL ask for the name first. While the
suggestions are open, Enter and Escape SHALL act on them only; after Escape closed them, Arrow down
SHALL open them again.

#### Scenario: Move from the drawer
- **WHEN** the user picks `Home` in the list pill
- **THEN** the task moves to `Home` and stays open in the drawer

#### Scenario: List pill
- **GIVEN** a task of the red list `Work`
- **WHEN** it is opened in the drawer
- **THEN** the top left shows a red pill with the icon and the name of `Work`

#### Scenario: List pill fills the header
- **WHEN** a task is open in the drawer
- **THEN** the list pill reaches from the header's left edge to the "Close" button, on phones from the "Back" button to the right edge

#### Scenario: Long list name shortened in the middle
- **GIVEN** a task of a list whose name is wider than the list pill
- **WHEN** the task is open in the drawer or the details dialog and the list pill does not have focus
- **THEN** the pill shows the start and the end of the name with `…` between them

#### Scenario: Full name in the tooltip
- **GIVEN** a task of the list `Work` is open in the drawer or the details dialog
- **WHEN** the pointer rests on the list pill
- **THEN** a tooltip shows `Work`

#### Scenario: Full name while focused
- **GIVEN** the list pill shows a name shortened in the middle
- **WHEN** the user focuses the list pill
- **THEN** its input shows the full name without the shortening, selected

#### Scenario: Lists matched word by word
- **GIVEN** the lists `Home office`, `Office at home`, `Home garden office` and `Garden` exist
- **WHEN** the user types `home office` in the list pill
- **THEN** `Home office`, `Home garden office` and `Office at home` are suggested in this order, followed by "New list"

#### Scenario: Suggest matching lists
- **GIVEN** the lists `Work`, `Homework` and `Wishlist` exist
- **WHEN** the user types `w` in the list pill
- **THEN** `Work` and `Wishlist` are suggested before `Homework`, followed by "New list"

#### Scenario: Unknown name reverted
- **GIVEN** the task is in `Work` and no list `Gardn` exists
- **WHEN** the user types `Gardn` in the list pill and leaves it
- **THEN** the pill shows `Work` again and the task stays in `Work`

#### Scenario: New list from the drawer
- **GIVEN** no list `Garden` exists
- **WHEN** the user types `Garden` in the list pill and picks "New list"
- **THEN** the list `Garden` is created and the task moves there

#### Scenario: Notice and pending edits
- **GIVEN** the user typed a new note
- **WHEN** the user picks `Home` in the list pill
- **THEN** the note is saved, the task moves to `Home` and the notice "Moved to "Home"" is shown

### Requirement: Title and note

The title SHALL be edited in a growing text area that does not accept line breaks (pasted line
breaks become spaces); it SHALL be saved when leaving it, and an empty title SHALL be reverted. The
note SHALL be edited in a growing text area and saved 600 ms after typing stops and when leaving it;
each line SHALL become one note line. Outside code blocks, each run of empty lines SHALL be saved as
one empty note line, and empty lines at the start and the end of the note SHALL be dropped, so the
note's paragraphs, code blocks and callouts stay apart as in the task file.

#### Scenario: Note lines
- **WHEN** the user types `first`, two empty lines and `second` in the note
- **THEN** the task is saved with the note lines `first`, an empty line and `second`

#### Scenario: Note blocks kept apart
- **GIVEN** a task whose note has a paragraph, a code block with an empty line and a callout, each
  after an empty line
- **WHEN** the user edits the paragraph in the drawer
- **THEN** the empty lines are written back as before, and the code block and the callout stay
  apart from the paragraph

#### Scenario: No line breaks in the title
- **WHEN** the user pastes `Buy` and `milk` on two lines into the title
- **THEN** the title becomes `Buy milk`

#### Scenario: Title saved when leaving
- **WHEN** the user changes the title to `Buy oat milk` and moves the focus to the note
- **THEN** the title is saved

#### Scenario: Empty title reverted
- **GIVEN** the task `Buy milk`
- **WHEN** the user clears the title and leaves it
- **THEN** the title is `Buy milk` again

#### Scenario: Note autosave
- **WHEN** the user types in the note and stops typing
- **THEN** the note is saved 600 ms later, without leaving the field

#### Scenario: Growing fields
- **WHEN** the user types a long title or several note lines
- **THEN** the title and note fields grow with their content

### Requirement: Subtasks in the drawer

The drawer SHALL list the task's subtasks (open first, completed ones behind a "Completed subtasks
(n)" toggle) with a checkbox (complete/reopen), an editable title (saved when leaving; empty reverts)
and a `×` button (delete). An input at the end SHALL add a subtask on Enter, with quick-add parsing,
and keep focus for the next one. A count `done/total` SHALL be shown in the heading. The task's links
SHALL stand among the open subtasks (see `task-links`).

#### Scenario: Add several subtasks
- **WHEN** the user types `Buy paint`, presses Enter, types `Paint wall` and presses Enter
- **THEN** both subtasks are added and the input still has focus

#### Scenario: Completed subtasks toggle
- **GIVEN** a task with the open subtask `A` and the completed subtasks `B` and `C`
- **WHEN** it is opened in the drawer
- **THEN** the heading shows `2/3`, `A` is listed and "Completed subtasks (2)" hides `B` and `C`
- **WHEN** the user clicks "Completed subtasks (2)"
- **THEN** `B` and `C` are shown

#### Scenario: Complete a subtask
- **WHEN** the user ticks the checkbox of the subtask `A`
- **THEN** `A` is completed, and ticking it again reopens it

#### Scenario: Rename and revert a subtask
- **WHEN** the user changes the subtask title `A` to `A2` and leaves it
- **THEN** the subtask is saved as `A2`
- **WHEN** the user clears the title and leaves it
- **THEN** the subtask is titled `A2` again

#### Scenario: Delete a subtask
- **WHEN** the user clicks `×` on the subtask `A`
- **THEN** `A` is deleted

#### Scenario: Quick-add parsing in subtasks
- **GIVEN** today is 2026-12-05
- **WHEN** the user adds the subtask `Call shop tomorrow`
- **THEN** the subtask `Call shop` is added with the date 2026-12-06

### Requirement: Collapsible subtasks section

The "Subtasks & Links" heading SHALL be followed by a small chevron; clicking the heading or the chevron
SHALL collapse or expand the subtasks, the links, the "Completed subtasks (n)" toggle and the add input. The
`done/total` count and the number of links SHALL stay visible while the section is collapsed. When the
drawer opens for a task, the section SHALL be collapsed if the task has no subtasks and no links, and
expanded otherwise.

While the heading has the focus, typing a character (any key that types text, Space excluded, without
Ctrl/Cmd) SHALL expand the section, move the focus to the subtask input and put the character at the
end of its text. Enter and Space SHALL still toggle the section, Tab and Shift+Tab SHALL move the
focus on, and Ctrl/Cmd+Enter SHALL keep its meaning in the drawer.

#### Scenario: Task without subtasks
- **WHEN** a task without subtasks is opened in the drawer
- **THEN** the "Subtasks & Links" section is collapsed
- **WHEN** the user clicks "Subtasks & Links"
- **THEN** the add input is shown

#### Scenario: Task with only links
- **WHEN** a task without subtasks but with a link is opened in the drawer
- **THEN** the "Subtasks & Links" section is expanded

#### Scenario: Collapse a task's subtasks
- **GIVEN** a task with the open subtask `A` and the completed subtask `B`, opened in the drawer
- **THEN** the section is expanded
- **WHEN** the user clicks the chevron after "Subtasks & Links"
- **THEN** `A` and the "Completed subtasks (1)" toggle are hidden and the heading still shows `1/2`

#### Scenario: Type on the heading
- **GIVEN** a task without subtasks is open in the drawer and the "Subtasks & Links" heading has the focus
- **WHEN** the user types `x`
- **THEN** the section is expanded, the subtask input has the focus and holds `x`, and no subtask is added yet

### Requirement: Menu of a subtask row

Right-clicking a subtask row in the drawer SHALL save a title being edited in it and open the task menu
of the subtask (see task-rows "Task menu"). On touch devices a long-press on the row SHALL open it, except while its title is being edited. On hover the rows of subtasks and links SHALL show a `⋯` button that opens
their menu; on touch devices, where long-press is the gesture, the button is hidden.

#### Scenario: Right-click a subtask
- **GIVEN** the user changed the title of the subtask `A` to `A2` without leaving the field
- **WHEN** the user right-clicks its row
- **THEN** the subtask is saved as `A2` and its task menu opens, with "Convert to link"

#### Scenario: Menu button of a subtask or link
- **GIVEN** the drawer shows a task with the subtask `A` and the link `[[Plan]]`
- **WHEN** the user clicks the `⋯` button on the row of `A`
- **THEN** the task menu of `A` opens
- **WHEN** the user clicks the `⋯` button on the row of `Plan`
- **THEN** the menu of the link opens, with "Convert to subtask"

#### Scenario: Long-press a subtask
- **GIVEN** a touch device
- **WHEN** the user long-presses the row of the subtask `A`
- **THEN** the task menu of `A` opens
- **WHEN** the user long-presses the title of `A` while editing it
- **THEN** no menu opens

### Requirement: Reordering subtasks

Each subtask row SHALL have a grip at its start. Dragging the grip up or down (with a mouse, pen or
touch) SHALL move the subtask to where it is dropped. While it is dragged, the row SHALL follow the
pointer and the subtasks it passes SHALL slide aside to open a gap where it will land; Escape SHALL
cancel the drag and slide them back. Alt+↑ and Alt+↓ in a subtask row SHALL move it one place up or
down. Open and completed subtasks SHALL be reordered within their own group. A move SHALL rewrite the
list file with the subtask (and its note and subtasks) at its new place among its siblings, as one
undo step, and focus SHALL stay on the moved row's control.

#### Scenario: Drag a subtask
- **GIVEN** the task `p` with the subtasks `A`, `B` and `C`
- **WHEN** the user drags the grip of `C` above `A`
- **THEN** `A` and `B` slide down to open a gap above `A`
- **WHEN** the user releases it
- **THEN** the subtasks are written in the order `C`, `A`, `B`

#### Scenario: Move with the keyboard
- **GIVEN** the task `p` with the subtasks `A`, `B` and `C`
- **WHEN** the user presses Alt+↓ in the title of `A`
- **THEN** the subtasks are written in the order `B`, `A`, `C` and the title of `A` keeps focus

#### Scenario: Completed subtasks in between
- **GIVEN** the task `p` with the open subtask `A`, the completed subtask `B` and the open subtask `C`
- **WHEN** the user moves `C` above `A` in the drawer
- **THEN** the subtasks are written in the order `C`, `A`, `B`

#### Scenario: Cancel a drag
- **WHEN** the user drags the grip of a subtask, presses Escape and releases it
- **THEN** the other subtasks slide back, the order is unchanged and the drawer stays open

#### Scenario: Undo a reorder
- **WHEN** the user moves a subtask and then undoes
- **THEN** the subtasks are back in their previous order

### Requirement: Dates, time and repeat

The drawer SHALL have inputs for start date ("Start date (optional, for multi-day)"), date, time
and a repeat selector, and show "N days" for multi-day tasks.

#### Scenario: Start date on an undated task
- **WHEN** the user sets the start date 2026-12-08 on a task without a date
- **THEN** the task is saved with `🛫 2026-12-08 📅 2026-12-08`

#### Scenario: Inputs
- **WHEN** a task is opened in the drawer
- **THEN** it shows the inputs "Start date (optional, for multi-day)", date and time, and the repeat selector

#### Scenario: Range badge
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **WHEN** it is opened in the drawer
- **THEN** "3 days" is shown

### Requirement: Saving date and time inputs

Date and time inputs SHALL be saved
when the input is left (or immediately when changed without keyboard focus, e.g. by a picker), so
that typing a date segment by segment never saves a partial date. Setting a start date on a task
without a date SHALL also set its date to the start date. Changing the repeat selector SHALL save
immediately.

#### Scenario: Typing a date
- **WHEN** the user types a date digit by digit and then presses Tab
- **THEN** only the complete date is saved, once

#### Scenario: Picker saves immediately
- **WHEN** the user picks 2026-12-20 in the date picker of the date
- **THEN** the date is saved without leaving the input

#### Scenario: Start date sets the date
- **GIVEN** a task without a date
- **WHEN** the user sets the start date 2026-12-08 and leaves the input
- **THEN** the task is saved with the start date and the date 2026-12-08

#### Scenario: Repeat saves immediately
- **WHEN** the user picks "Weekly" in the repeat selector
- **THEN** the task is saved with `🔁 every week`

#### Scenario: Time saved when leaving
- **WHEN** the user types `0930` in the time input and presses Tab
- **THEN** the task is saved with `⏰ 09:30`

### Requirement: Quick date buttons

For an open task the drawer SHALL offer the date buttons chosen in the settings (see settings "Date chip
settings") of "Today", "Tomorrow", "In 2 days", "Weekend" (the coming Saturday, or today on a Saturday),
"Next Monday" (the coming Monday, 1–7 days ahead), "Next week" (+7 days), "Next month" (same day next
month, clamped to its last day) and — if the task has a date or start date — "Clear" (removes both). By
default all but "In 2 days" and "Next Monday" SHALL be shown. They SHALL
reschedule like the task menu. The buttons SHALL form one Tab stop, navigable with the arrow keys,
Home and End.

#### Scenario: Weekend on a Saturday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user clicks "Weekend"
- **THEN** the task's date becomes 2026-12-05

#### Scenario: Weekend on a Sunday
- **GIVEN** today is Sunday 2026-12-06
- **WHEN** the user clicks "Weekend"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Clear dates
- **WHEN** the user clicks "Clear" on a multi-day task
- **THEN** its start date and date are removed

#### Scenario: Reschedule buttons
- **GIVEN** today is Wednesday 2026-12-09 and an open task
- **WHEN** the user clicks "Today", "Tomorrow", "Weekend", "Next week" or "Next month"
- **THEN** the task's date becomes 2026-12-09, 2026-12-10, 2026-12-12, 2026-12-16 or 2027-01-09, respectively

#### Scenario: Next month at the month end
- **GIVEN** today is 2027-01-31
- **WHEN** the user clicks "Next month"
- **THEN** the task's date becomes 2027-02-28

#### Scenario: No Clear without a date
- **GIVEN** an open task without a date or start date
- **THEN** the quick date buttons do not include "Clear"

#### Scenario: Not for completed tasks
- **GIVEN** a completed task
- **WHEN** it is opened in the drawer
- **THEN** no quick date buttons are shown

#### Scenario: Reschedule like the task menu
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **WHEN** the user clicks "Tomorrow" on 2026-12-09
- **THEN** the task is rescheduled exactly as "Tomorrow" in the task menu would

#### Scenario: One Tab stop
- **GIVEN** the "Today" button has focus
- **WHEN** the user presses `→`, then End, then Home
- **THEN** the focus moves to "Tomorrow", then to the last button, then back to "Today"
- **WHEN** the user presses Tab
- **THEN** the focus leaves the quick date buttons

### Requirement: Priority and postponed badge

The drawer SHALL show four priority pills, "Important & urgent", "Important", "Urgent" and
"Normal", with the current one selected; choosing one SHALL save it. The pills SHALL form a radio
group navigable with the arrow keys, Home, End and the number keys (1–4; 0 selects "Normal"). If the
task was postponed, a "Postponed N days" badge SHALL be shown.

#### Scenario: Keyboard choice
- **GIVEN** a priority pill has focus
- **WHEN** the user presses `2`
- **THEN** the task becomes important and not urgent

#### Scenario: Current priority selected
- **GIVEN** an urgent task that is not important
- **WHEN** it is opened in the drawer
- **THEN** the pill "Urgent" is selected

#### Scenario: Click a pill
- **WHEN** the user clicks "Important & urgent"
- **THEN** the task is saved as important and urgent

#### Scenario: Arrow keys and zero
- **GIVEN** the pill "Important" has focus and is selected
- **WHEN** the user presses `→`
- **THEN** "Urgent" is selected and saved
- **WHEN** the user presses `0`
- **THEN** "Normal" is selected and saved

#### Scenario: Home and End
- **GIVEN** a priority pill has focus
- **WHEN** the user presses End, then Home
- **THEN** "Normal" is selected, then "Important & urgent"

#### Scenario: Postponed badge
- **GIVEN** the task `- [ ] a 📅 2026-12-18 [postponed::3]`
- **WHEN** it is opened in the drawer
- **THEN** the badge "Postponed 3 days" is shown

#### Scenario: No badge without postponing
- **GIVEN** a task that was never postponed
- **THEN** no postponed badge is shown

### Requirement: Tags in the drawer

The drawer SHALL show the task's tags as pills with a `×` to remove them and an input to add a tag:
Enter adds the typed tag (leading `#` and whitespace removed); an invalid tag (e.g. purely numeric or
with punctuation) SHALL show a notice and not be added; a tag the task already has, in any case, SHALL be ignored.

#### Scenario: Invalid tag
- **WHEN** the user enters `123` as a tag
- **THEN** a notice says the tag is invalid and no tag is added

#### Scenario: Add a tag
- **WHEN** the user types `#home office` in the tag input and presses Enter
- **THEN** the tag `#homeoffice` is added and shown as a pill

#### Scenario: Remove a tag
- **WHEN** the user clicks `×` on the pill `#work`
- **THEN** the tag `#work` is removed from the task

#### Scenario: Tag with punctuation
- **WHEN** the user enters `a,b` as a tag
- **THEN** the notice "A tag cannot consist of digits only or contain punctuation (such as , . : ; ! ? #)" is shown and no tag is added

#### Scenario: Existing tag ignored
- **GIVEN** the task has the tag `#work`
- **WHEN** the user enters `work` as a tag
- **THEN** the task still has `#work` once

#### Scenario: Existing tag in another case
- **GIVEN** the task has the tag `#Work`
- **WHEN** the user enters `work` as a tag
- **THEN** the task still has only `#Work`

### Requirement: Tag suggestions

While typing, existing tags SHALL be suggested (prefix matches first, then other matches, at most 20,
without the task's tags; a lone `#` lists all); picking a suggestion SHALL add it. After them, "Add tag"
SHALL be offered with a plus icon and the typed tag, if that is a valid tag that neither exists yet nor is
on the task (ignoring case); picking it SHALL add the typed tag. The tag inputs of the "New task" dialog, the
context dialog, the list dialog, "Modify tags" and the batch details SHALL offer it too; the tag fields of the
settings and the field that edits a tag in its chip SHALL NOT. While the suggestion list is open, Enter and Escape SHALL act on the list only.

#### Scenario: Suggest by prefix
- **GIVEN** the tags `work`, `homework` and `walk` exist
- **WHEN** the user types `w` in the tag input
- **THEN** `work` and `walk` are suggested before `homework`

#### Scenario: Own tags not suggested
- **GIVEN** the task has the tag `work` and the tag `walk` exists
- **WHEN** the user types `w`
- **THEN** only `walk` is suggested

#### Scenario: Lone hash
- **WHEN** the user types `#` in the tag input
- **THEN** all existing tags are suggested, at most 20

#### Scenario: Pick a suggestion
- **WHEN** the user clicks the suggestion `walk`
- **THEN** the tag `#walk` is added to the task

#### Scenario: Add a new tag
- **GIVEN** the tag `workshop` exists and `work` does not
- **WHEN** the user types `work` in the tag input
- **THEN** `#workshop` is suggested, followed by "Add tag" with `#work`, which adds `#work` to the task when picked

#### Scenario: Nothing new to add
- **GIVEN** the task has the tag `mine` and the tag `walk` exists
- **WHEN** the user types `Walk`, `mine`, `123` or a lone `#`
- **THEN** "Add tag" is not offered

#### Scenario: Escape closes the suggestions only
- **GIVEN** the tag suggestions are open
- **WHEN** the user presses Escape
- **THEN** the suggestions close and the drawer stays open

### Requirement: Keyboard saving

Enter in the title or in a single-line text, date or time input (except the subtask, tag and list
inputs)
SHALL save and close the drawer. Ctrl/Cmd+Enter anywhere in the drawer SHALL save and close it, and
Ctrl/Cmd+Shift+Enter SHALL save, complete the task and close it, also while the tag or list
suggestions are open and although Obsidian binds Ctrl/Cmd+Enter to a command.

#### Scenario: Save and complete
- **WHEN** the user edits the title and presses Ctrl+Shift+Enter
- **THEN** the title is saved, the task is completed and the drawer closes

#### Scenario: Enter in the title
- **WHEN** the user edits the title and presses Enter
- **THEN** the title is saved and the drawer closes

#### Scenario: Enter in a date input
- **WHEN** the user types a date and presses Enter
- **THEN** the date is saved and the drawer closes

#### Scenario: Enter in the subtask input
- **WHEN** the user types a subtask and presses Enter
- **THEN** the subtask is added and the drawer stays open

#### Scenario: Ctrl+Enter in the note
- **WHEN** the user types in the note and presses Ctrl+Enter (Cmd+Enter on macOS)
- **THEN** the note is saved and the drawer closes, and Obsidian's command for Ctrl+Enter does not run

#### Scenario: Ctrl+Shift+Enter with suggestions open
- **GIVEN** the tag suggestions are open
- **WHEN** the user presses Ctrl+Shift+Enter
- **THEN** pending edits are saved, the task is completed and the drawer closes

### Requirement: Tab stays in the details

While the detail drawer, the batch details or the details dialog is open, Tab SHALL move the focus only among its controls:
from the last one to the first, and with Shift from the first to the last. If the focus is on the board
behind the drawer or nowhere, Tab SHALL move it to the drawer's first control and Shift+Tab to its last. In
a popover opened from the details, such as "Complete with note", Tab SHALL go round inside the popover.
Suggestion lists and Escape SHALL work as before. A closed drawer SHALL NOT change what Tab does.

#### Scenario: Tab on the last control
- **GIVEN** the focus is on "Delete", the last button of the drawer
- **WHEN** the user presses Tab, then Shift+Tab
- **THEN** the focus moves to the drawer's first control, then back to "Delete"

#### Scenario: Tab after clicking a row
- **GIVEN** the user opened the drawer by clicking a row
- **WHEN** the user presses Tab
- **THEN** the focus is on the drawer's first control, not in the board or the sidebar

#### Scenario: Tab in the details dialog
- **GIVEN** the details dialog is open and the focus is on "Delete"
- **WHEN** the user presses Tab
- **THEN** the focus moves to the first control of the details

#### Scenario: Suggestions and Escape
- **GIVEN** the focus is in the tag input with its suggestions open
- **WHEN** the user presses Escape twice
- **THEN** the suggestions close, then the field loses the focus, and Tab moves to the drawer's first control

#### Scenario: Tab without the drawer
- **GIVEN** the drawer was closed
- **WHEN** the user presses Tab
- **THEN** the focus moves as if there were no drawer

### Requirement: Shortcuts in tooltips

As the main view requires ("Shortcuts in tooltips"), the drawer's close button SHALL have the
tooltip "Close (Esc)", and the footer's "Complete" button "Complete
(Ctrl+Shift+Enter)", the shortcut that saves, completes and closes. "Reopen" has no shortcut and no
such tooltip. Each priority pill SHALL name its number key, as in "New task".

#### Scenario: Close and Complete tooltips
- **GIVEN** an open task in the drawer
- **THEN** the close button's tooltip is "Close (Esc)" and the "Complete" button's tooltip is "Complete (Ctrl+Shift+Enter)"

#### Scenario: No shortcut for Reopen
- **GIVEN** a completed task in the drawer
- **THEN** the "Reopen" button names no shortcut

#### Scenario: Priority pill tooltips
- **THEN** the priority pills have the tooltips "Important & urgent (1)", "Important (2)", "Urgent (3)" and "Normal (0)"

### Requirement: Drawer footer

The drawer footer, always visible, SHALL have "Complete" (or "Reopen"), "Failed" (open tasks only),
"Open file" (saves, then opens the task's line in its list file) and "Delete" (removes the task
without confirmation and closes the drawer).

#### Scenario: Mark failed
- **WHEN** the user clicks "Failed"
- **THEN** the task is saved as `[-]` with today's date and the footer shows "Reopen"

#### Scenario: Complete and reopen
- **WHEN** the user clicks "Complete" in the footer
- **THEN** the task is completed and the button reads "Reopen"
- **WHEN** the user clicks "Reopen"
- **THEN** the task is open again

#### Scenario: No Failed for closed tasks
- **GIVEN** a completed task is open in the drawer
- **THEN** the footer has no "Failed" button

#### Scenario: Open file
- **GIVEN** the user typed in the note
- **WHEN** the user clicks "Open file"
- **THEN** the note is saved and the list file opens with the cursor on the task's line

#### Scenario: Delete
- **WHEN** the user clicks "Delete"
- **THEN** the task is removed without a confirmation and the drawer closes

#### Scenario: Footer stays visible
- **GIVEN** a task with a long note and many subtasks
- **WHEN** the user scrolls the drawer
- **THEN** the footer buttons stay visible

### Requirement: Completing on another day

Right-clicking "Complete" in the drawer footer of an open task SHALL open a menu with "Completed
yesterday", "Completed on planned date" and "Completed on…" and, after a separator, "Complete with note" (see
"Completing with a note").
"Completed yesterday" SHALL complete the task with yesterday's date as its completion date.
"Completed on planned date" SHALL complete it with the task's date, as the drawer shows it, as its completion
date (for a postponed task, the day it was postponed to); the entry SHALL be missing if the task has no
date or its date is after today. "Completed on…" SHALL open a popover above the button with a date field (yesterday by default, no later than today), "Complete" and "Cancel". Committing the popover
with "Complete" or Enter SHALL complete the task with the entered date; Escape, "Cancel" or a click
outside SHALL close it without changing the task. A repeating task SHALL get its next occurrence as
when it is completed today. "Reopen" SHALL have no such menu.

#### Scenario: Completed yesterday
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Complete" on `- [ ] a` and chooses "Completed yesterday"
- **THEN** the line becomes `- [x] a ✅ 2026-12-04` and the footer shows "Reopen"

#### Scenario: Completed on planned date
- **GIVEN** today is 2026-12-05 and "Move overdue tasks to today" is off
- **WHEN** the user right-clicks "Complete" on `- [ ] a 📅 2026-12-01` and chooses "Completed on planned date"
- **THEN** the line becomes `- [x] a 📅 2026-12-01 ✅ 2026-12-01`

#### Scenario: Planned date of a postponed task
- **GIVEN** `- [ ] a 📅 2026-12-01` was postponed automatically to today, 2026-12-05
- **WHEN** the user chooses "Completed on planned date"
- **THEN** the line becomes `- [x] a 📅 2026-12-05 [postponed::4] ✅ 2026-12-05`

#### Scenario: No planned date in the past
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Complete" on a task without a date, or dated 2026-12-06
- **THEN** the menu has no "Completed on planned date"

#### Scenario: Completed on a picked date
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Complete" on `- [ ] a`, chooses "Completed on…", enters 2026-11-28 and presses Enter
- **THEN** the line becomes `- [x] a ✅ 2026-11-28`

#### Scenario: Cancel the popover
- **WHEN** the user opens the "Completed on…" popover and presses Escape
- **THEN** the popover closes, the task stays open and the drawer stays open

#### Scenario: No future completion date
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters 2026-12-06 in the "Completed on…" popover
- **THEN** its "Complete" button is disabled

### Requirement: Completing with a note

"Complete with note" in the menu of the footer's "Complete" button SHALL open a popover above the
button with a focused text field, the pills "Today" (selected at first), "Yesterday" and "Date…", and
"Complete" and "Cancel". "Date…" SHALL open the system's date picker at once, with no date after
today; picking a date SHALL select the pill, which then shows that date, and closing the picker
without a choice SHALL keep the selected date. "Complete" SHALL save pending edits and complete the
task on the selected date with the entered note (see task-operations "Completing with a note");
without a note it SHALL just complete the task. Ctrl/Cmd+Enter SHALL do the same, and so SHALL Enter
in the text field, where Shift+Enter starts a new line; on mobile Enter SHALL start a new line.
Escape, "Cancel" or a click outside SHALL close the popover without changing the task.

#### Scenario: Complete with a one-line note
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Complete" on `- [ ] Call Anna`, chooses "Complete with note", types `no answer` and presses Enter
- **THEN** the line becomes `- [x] Call Anna -> no answer ✅ 2026-12-05` and the drawer stays open

#### Scenario: Completed yesterday with a note
- **GIVEN** today is 2026-12-05
- **WHEN** the user types `no answer` in the popover of `- [ ] Call Anna`, clicks "Yesterday" and then "Complete"
- **THEN** the line becomes `- [x] Call Anna -> no answer ✅ 2026-12-04`

#### Scenario: Picked date with a note
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks "Date…" in the popover, picks 2026-11-28 and clicks "Complete"
- **THEN** the date picker opened with the click, and the task is completed on 2026-11-28

#### Scenario: Pending edits are kept
- **GIVEN** the user has just typed `agenda` in the task's note
- **WHEN** they complete the task with a completion note of several lines
- **THEN** the task's note has `agenda` followed by the completion note

#### Scenario: Cancel the note popover
- **WHEN** the user types a note in the popover and presses Escape
- **THEN** the popover closes, the task stays open and unchanged, and the drawer stays open

### Requirement: Failing on another day or with a note

Right-clicking "Failed" in the drawer footer SHALL open a menu with "Failed yesterday",
"Failed on planned date" and "Failed on…" and, after a separator, "Fail with note". They SHALL work as the entries of the menu of
"Complete" do (see "Completing on another day" and "Completing with a note"), with the same popovers,
but mark the task as failed, with the chosen date as its failure date. "Failed on planned date" SHALL be
missing when "Completed on planned date" is. The popovers SHALL open above "Failed" and have "Mark
failed" instead of "Complete".

#### Scenario: Failed yesterday
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Failed" on `- [ ] a` and chooses "Failed yesterday"
- **THEN** the line becomes `- [-] a ❌ 2026-12-04` and the footer shows "Reopen"

#### Scenario: Failed on planned date
- **GIVEN** today is 2026-12-05 and "Move overdue tasks to today" is off
- **WHEN** the user right-clicks "Failed" on `- [ ] a 📅 2026-12-01 🔁 every week` and chooses "Failed on planned date"
- **THEN** the line becomes `- [-] a 📅 2026-12-01 🔁 every week ❌ 2026-12-01`, and no next occurrence is added

#### Scenario: Failed on a picked date
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Failed" on `- [ ] a`, chooses "Failed on…", enters 2026-11-28 and presses Enter
- **THEN** the line becomes `- [-] a ❌ 2026-11-28`

#### Scenario: Fail with a note
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Failed" on `- [ ] Call Anna`, chooses "Fail with note", types `no answer` and presses Enter
- **THEN** the line becomes `- [-] Call Anna -> no answer ❌ 2026-12-05`

### Requirement: Details dialog

Outside the Quiet Tasks view (from the Today panel) the plugin SHALL show a task's details in an Obsidian
dialog with the content of the detail drawer: the same fields, sections, footer
buttons, keys and saving rules as the detail drawer ("List selector" to "Failing on another day or
with a note"). The dialog SHALL close with its close button, a click outside it and Escape (when no
field of it handles Escape first), saving pending edits first; Ctrl/Cmd+Enter SHALL save and close it and
Ctrl/Cmd+Shift+Enter SHALL save, complete and close it, as in the drawer; the footer's "Complete" button
completes the task and leaves the dialog open, as in the drawer. "Delete" and a task that
no longer exists SHALL close it. "Open file" SHALL close it and open the task's list file at the
task. Opening the dialog SHALL NOT select the task in the Quiet Tasks view; edits made in it SHALL show in
an open Quiet Tasks view and its detail drawer at once. On phones the dialog SHALL be shown full screen
with a "‹ Back" button, as the drawer is.

#### Scenario: Same content as the drawer
- **WHEN** the details of a task open in the dialog
- **THEN** the dialog shows the list selector, title, note, subtasks, dates, time, repeat, priority, tags and the footer with "Complete", "Failed", "Open file" and "Delete"

#### Scenario: Close saves
- **GIVEN** the user typed in the note in the dialog
- **WHEN** the user clicks outside the dialog
- **THEN** the note is saved and the dialog closes

#### Scenario: Escape
- **GIVEN** no field in the dialog has focus
- **WHEN** the user presses Escape
- **THEN** the dialog closes and Obsidian does not switch tabs

#### Scenario: Save and close with the keyboard
- **GIVEN** the user typed in the title in the dialog
- **WHEN** the user presses Ctrl+Enter
- **THEN** the title is saved and the dialog closes

#### Scenario: Complete from the dialog
- **WHEN** the user clicks "Complete" in the dialog
- **THEN** the task is completed and the button reads "Reopen", as in the drawer

#### Scenario: Open file
- **WHEN** the user clicks "Open file" in the dialog
- **THEN** the dialog closes and the list file opens with the cursor on the task

#### Scenario: Task deleted elsewhere
- **GIVEN** a task is open in the dialog
- **WHEN** its line is removed from the list file in another editor
- **THEN** the dialog closes

#### Scenario: Same task in the drawer
- **GIVEN** the Quiet Tasks view shows the detail drawer of `a` and the dialog shows `a` as well
- **WHEN** the user adds the tag `#work` in the dialog
- **THEN** the drawer shows `#work` too

### Requirement: Batch details panel

The batch details SHALL open over the board in the place, size and look of the detail drawer, without narrowing the
board. They SHALL be titled "Edit 3 tasks" (with the number of selected tasks), name the tasks and offer the fields of the task details that several tasks can share: list, start
date, date, deadline, time, repeat, the date buttons chosen for the task details (see settings "Date
chip settings"; "Clear" is always offered when chosen), estimate, spent, priority, tags, goals and, when
an open task is selected, blockers, people waited for and, when someone is, since when. Title, note,
subtasks and links SHALL be left out. On phones they SHALL be shown full screen with a "‹ Back" button, as the drawer is. The batch bar
SHALL stay visible but dimmed while they are open, and neither clicks nor the keyboard SHALL reach its controls; on phones
it SHALL be hidden. When they close it SHALL be as before, with the same selection.

While they are open, the keys that act on the board SHALL do
nothing, also when nothing in the panel has the focus, so a stray key neither changes tasks nor loses what was entered.
The commands that change tasks SHALL NOT be available either (see commands "Task commands in batch mode").

#### Scenario: Open from the batch bar
- **GIVEN** batch mode with a and c selected
- **WHEN** the user clicks "Edit details" in the batch bar
- **THEN** the panel "Edit 2 tasks" opens in the place of the detail drawer and names a and c

#### Scenario: Batch bar while the panel is open
- **GIVEN** the batch details of a and b are open
- **THEN** the batch bar is shown dimmed, and its buttons can't be clicked or reached with Tab
- **WHEN** the user clicks "Cancel"
- **THEN** its buttons work again and a and b are still selected

#### Scenario: Open from the menu of the selection
- **GIVEN** batch mode with a and b selected
- **WHEN** the user right-clicks a and chooses "Edit details"
- **THEN** the panel "Edit 2 tasks" opens

#### Scenario: Date buttons of the details
- **GIVEN** only "Tomorrow" and "Clear" are chosen as date buttons of the task details
- **WHEN** the batch details open
- **THEN** they offer the buttons "Tomorrow" and "Clear"

#### Scenario: Selected task removed
- **GIVEN** the batch details of one task are open
- **WHEN** the task is deleted elsewhere
- **THEN** the panel closes

#### Scenario: Keys don't reach the board
- **GIVEN** the batch details are open and nothing in them has the focus
- **WHEN** the user presses Ctrl+X, W or Alt+↓
- **THEN** no task is cut or moved, "What now?" does not open and the batch details stay open

### Requirement: One details panel at a time

At most one of the detail drawer and the batch details SHALL be open. Opening a task SHALL close the batch details, and
opening the batch details SHALL save the pending edits of an open drawer and close it. The batch details SHALL also
close when none of their tasks exists any more, when batch mode ends, when "What now?" opens, and when the user switches to
a view with another batch selection or without batch mode; switching back SHALL not open them again.

#### Scenario: Open while the drawer is open
- **GIVEN** batch mode with a and b selected, and c open in the detail drawer with a note being typed
- **WHEN** the user clicks "Edit details" in the batch bar
- **THEN** the note of c is saved and the batch details of a and b take the place of the drawer

#### Scenario: Another task opened
- **GIVEN** the batch details are open
- **WHEN** a script opens a task
- **THEN** the detail drawer shows the task, and the batch details are closed

#### Scenario: Switch the view
- **GIVEN** the batch details are open and "Batch selection" is "Per view"
- **WHEN** the user switches to another section and back
- **THEN** the batch details are closed, and batch mode is on with the same tasks selected

#### Scenario: Batch mode ends
- **GIVEN** the batch details are open
- **WHEN** the user clicks "Exit batch"
- **THEN** the batch details are closed

#### Scenario: What now? opens
- **GIVEN** the batch details are open
- **WHEN** the user clicks "What now?"
- **THEN** the screen opens and the batch details are closed, also after the screen closes

### Requirement: Mixed fields in the batch details

A field SHALL show the value all tasks share, or "Mixed" when they differ. Only fields the user
changes SHALL be applied; a mixed field left alone SHALL keep each task's own value. A mixed date,
time or length SHALL have a button that removes it from every task, after which it reads "None". A
changed field SHALL be marked and have a button that leaves it as it is after all; in "Repeat",
choosing "Mixed" does the same. Setting a field to the value all tasks share SHALL be no change.

#### Scenario: Shared and mixed values
- **GIVEN** three tasks with the same date, two different estimates, priorities and lists
- **WHEN** the batch details open
- **THEN** the date is shown, estimate, priority and list read "Mixed", and "Apply" is disabled

#### Scenario: Untouched fields stay
- **GIVEN** two tasks with different dates, estimates and tags
- **WHEN** the user sets a deadline and applies
- **THEN** both have the deadline and their own date, estimate and tags

#### Scenario: Remove a mixed value
- **GIVEN** two tasks with different estimates
- **WHEN** the user clicks the button that removes the estimate
- **THEN** the field reads "None"
- **WHEN** the user clicks the button that leaves it as it is
- **THEN** it reads "Mixed" and "Apply" is disabled
- **WHEN** the user removes it again and applies
- **THEN** neither task has an estimate

#### Scenario: Mixed repeat
- **GIVEN** a task that repeats every day and one that does not repeat
- **THEN** "Repeat" reads "Mixed"
- **WHEN** the user picks every week, then "Mixed"
- **THEN** nothing is changed
- **WHEN** the user picks every week and applies
- **THEN** both tasks repeat every week

### Requirement: Tags, goals, blockers and people of several tasks

Tags, goals, blockers and people waited for SHALL each show one pill per entry any of the tasks has.
An entry only some tasks have SHALL have a dashed border and their number, such as "2/3", a `+` button that
adds it to every task and a `×` button that removes it from every task; an entry all of them have
SHALL have only the `×`. The input after the pills SHALL add an entry to every task. A pill to be added
or removed SHALL be marked and have a button that takes the change back. All other entries of a task
SHALL stay. Only tasks that can block every selected task SHALL be suggested as blockers. The numbers
of blockers and people SHALL count open tasks only. Tags that differ only in case SHALL be one pill (see sidebar "Tags in different cases").

#### Scenario: Tags some tasks have
- **GIVEN** a has `#both #one #gone` and b has `#both #two`
- **THEN** `#one` shows "1/2" and `#both` no number
- **WHEN** the user clicks `+` on `#one` and `×` on `#gone`, adds `new` and applies
- **THEN** a has `#both #one #new` and b has `#both #two #one #new`

#### Scenario: Tag in different cases on several tasks
- **GIVEN** the tasks `- [ ] a #Work`, `- [ ] b #work` and `- [ ] c #work`, with a and b selected
- **THEN** there is one pill `#work` without a number
- **WHEN** the user clicks `×` on it and applies
- **THEN** neither a nor b has the tag

#### Scenario: Take a change back
- **GIVEN** the user clicked `×` on a tag only one of two tasks has
- **WHEN** the user takes the change back
- **THEN** the pill shows "1/2" again and "Apply" is disabled

#### Scenario: Goals of several tasks
- **GIVEN** a names the goal `Read`, and b names `Read` and `Run`
- **WHEN** the user removes `Read`, adds `Swim` and applies
- **THEN** a names `Swim`, and b names `Run` and `Swim`

#### Scenario: Blockers of several tasks
- **GIVEN** a and b are selected and the task `after` is blocked by a
- **THEN** `after` is not suggested as a blocker
- **WHEN** the user adds the blocker `invoice` and applies
- **THEN** a and b are blocked by `invoice`

#### Scenario: People and closed tasks
- **GIVEN** a waits for Bob since 2026-12-01, b waits for nobody and c is completed
- **WHEN** the user adds Ann and applies on 2026-12-05
- **THEN** a waits for Bob and Ann since 2026-12-01, b waits for Ann since 2026-12-05 and c is unchanged

### Requirement: Applying the batch details

Unlike the details of one task, the batch details SHALL save nothing until "Apply", which SHALL be
disabled while nothing is changed. Ctrl/Cmd+Enter, and Enter in a date, time or length input, SHALL
apply; a tag or name typed but not entered yet SHALL count, and a length that cannot be read SHALL be
rejected with a notice. "Cancel", the close button, a click on the backdrop, the mobile "Back" button, a swipe
to the right on touch devices and Escape (in a field it first leaves the field) SHALL close them without a change (see "Returning to discarded batch changes"). Batch mode and the selection SHALL be kept, also after "Apply".

#### Scenario: Apply
- **GIVEN** the user changed the date, a tag and the priority of three tasks
- **WHEN** the user clicks "Apply"
- **THEN** the panel closes, all three tasks are changed and batch mode stays on with the three tasks selected

#### Scenario: Cancel
- **GIVEN** the user changed the date in the batch details
- **WHEN** the user clicks "Cancel"
- **THEN** no task is changed, and batch mode is on with the same tasks selected

#### Scenario: Close with the backdrop or Escape
- **GIVEN** the user changed the date in the batch details and no field has focus
- **WHEN** the user clicks next to the panel, or presses Escape
- **THEN** it closes, no task is changed, and batch mode is on with the same tasks selected

#### Scenario: Apply with the keyboard
- **GIVEN** the user typed `30m` in "Estimate" and is still in the input
- **WHEN** the user presses Ctrl+Enter
- **THEN** every task has the estimate 30 minutes

#### Scenario: Invalid length
- **GIVEN** both tasks have the estimate 1 hour
- **WHEN** the user types `soon` in "Estimate"
- **THEN** a notice is shown, the input shows 1 hour again and "Apply" is disabled

### Requirement: Returning to discarded batch changes

When the batch details close with changes that were not applied, whichever way they close, a notice SHALL read "Changes
discarded. Click to return to dialog" for 8 seconds. Text typed but not entered yet SHALL count as a change. Without
changes, after "Apply" and when none of the tasks exists any more there SHALL be no notice.

A click anywhere on the notice SHALL open the batch details again for the same tasks, with everything that was entered
still in place and not applied. It SHALL first return to the view they were opened in, close "What now?" and an open
drawer (saving its edits), and turn batch mode on with these tasks selected if it had ended. The notice SHALL go away
when batch details open or the view is closed.

#### Scenario: Return to the changes
- **GIVEN** the user set the date and priority of two tasks, added a tag and closed the batch details with "Cancel"
- **WHEN** the user clicks the notice "Changes discarded. Click to return to dialog"
- **THEN** the batch details of the two tasks are open with that date, priority and tag, and no task is changed yet
- **WHEN** the user clicks "Apply"
- **THEN** both tasks have the date, priority and tag, and no notice about discarded changes is shown

#### Scenario: Nothing entered
- **WHEN** the user opens the batch details and closes them without a change
- **THEN** no notice is shown

#### Scenario: Typed text comes back
- **GIVEN** the user typed `wor` in the tag input without entering it, and closed the batch details
- **WHEN** the user clicks the notice
- **THEN** the tag input contains `wor`

#### Scenario: Return after batch mode ended in another view
- **GIVEN** the user entered a date for two tasks of "All", clicked "Exit batch" and went to "My week"
- **WHEN** the user clicks the notice
- **THEN** "All" is shown in batch mode with the two tasks selected, and the batch details are open with the date

#### Scenario: Other batch details open
- **GIVEN** the notice is shown
- **WHEN** the user opens batch details again with "Edit details"
- **THEN** they open without the discarded changes and the notice goes away

### Requirement: Modify tags dialog

"Modify tags…" in the task menu SHALL open a small dialog that names the task and shows its tags as pills with a
`×`, and an input that adds a tag, with the suggestions of "Tag suggestions". In the menu of a batch selection the
dialog SHALL be titled "Modify tags of 3 tasks" (with the number of selected tasks), name the tasks and show the
tags as the batch details do (see "Tags, goals, blockers and people of several tasks"): a tag only some tasks have
shows their number and can be added to every task. Nothing SHALL change until "Apply", which SHALL be disabled
while there is no change and no typed text; a tag typed but not entered yet SHALL count, and an invalid one SHALL
show a notice and keep the dialog open. Enter SHALL add the typed tag, and apply when the input is empty;
Ctrl/Cmd+Enter SHALL apply. "Cancel" and Escape SHALL change nothing. All changes of one apply SHALL be one undo
step; for a selection, batch mode SHALL stay on with the same tasks selected and a notice SHALL report how many
tasks were changed. The dialog SHALL close when none of the tasks exists any more.

#### Scenario: Add and remove tags of a task
- **GIVEN** the task `a` with `#home #old`, and the tag `work` on another task
- **WHEN** the user chooses "Modify tags…" in the menu of `a`, clicks `×` on `#old`, types `wo` and picks `work`
- **THEN** the task still has `#home #old`
- **WHEN** the user clicks "Apply"
- **THEN** the dialog closes and the task has `#home #work`
- **WHEN** the user undoes once
- **THEN** the task has `#home #old` again

#### Scenario: Modify the tags of a selection
- **GIVEN** batch mode with a (`#both #one`) and b (`#both`) selected
- **WHEN** the user chooses "Modify tags…" in the menu of the selection
- **THEN** the dialog "Modify tags of 2 tasks" shows "1/2" at `#one` and no number at `#both`
- **WHEN** the user clicks `+` on `#one`, `×` on `#both`, adds `new` and applies
- **THEN** both tasks have `#one #new`, the notice reads "Changed 2 tasks", one undo takes all of it back, and batch mode stays on with both selected

#### Scenario: Modify tags with the keyboard
- **WHEN** the user types `trip` in the dialog and presses Enter twice
- **THEN** the first Enter shows `#trip` as a pill to be added, and the second one applies it and closes the dialog

#### Scenario: Typed tag counts
- **WHEN** the user types `trip` and clicks "Apply"
- **THEN** the task has the tag `#trip`

#### Scenario: Invalid typed tag
- **WHEN** the user types `123` and clicks "Apply"
- **THEN** a notice says the tag is invalid, the dialog stays open and no task is changed

#### Scenario: Cancel the dialog
- **GIVEN** the user clicked `×` on a tag in the dialog
- **WHEN** the user clicks "Cancel" or presses Escape
- **THEN** the task keeps the tag

### Requirement: Editing a tag in its chip

A double-click on the name of a tag in the tag field of the task details, the batch details, "Modify tags" and the context
dialog SHALL turn the name into a text field with the name selected; the tooltip of the name SHALL read "Double-click to
edit". Enter, leaving the field and picking a suggestion SHALL take the new name over (without a leading `#` and
whitespace), in the place of the old one. Escape SHALL keep the tag and close neither the details nor the dialog; an empty
name SHALL keep it too. Suggestions SHALL be those of "Tag suggestions", but none while the field holds the old name.
An invalid name SHALL stay in the field, marked as invalid, and Enter SHALL show a notice. If the field has a tag of
the new name already (in any case), the edited one SHALL go. Only the tags of these tasks or of this context SHALL
change, not other uses of the tag.

The task details SHALL save the new name at once. In the batch details and "Modify tags" it SHALL wait for "Apply",
marked as a change with a button that takes it back, and SHALL only be given to the tasks that have the tag; a name still
being typed SHALL count for "Apply". A tag marked to be removed SHALL NOT be editable.

#### Scenario: Rename a tag of a task
- **GIVEN** the tasks `- [ ] a #x #work #y` and `- [ ] b #work`
- **WHEN** the user double-clicks `#work` in the details of a, types `office` and presses Enter
- **THEN** a has `#x #office #y`, b still has `#work` and the details stay open

#### Scenario: Leave the field
- **WHEN** the user double-clicks `#work`, types `office` and clicks elsewhere
- **THEN** the task has `#office` instead of `#work`

#### Scenario: Give up editing
- **WHEN** the user double-clicks `#work`, types `office` and presses Escape, or empties the field and presses Enter
- **THEN** the task still has `#work` and the details stay open

#### Scenario: Pick a suggestion
- **GIVEN** the task has `#work #offer`, and the tag `office` exists
- **WHEN** the user double-clicks `#work` and types `off`
- **THEN** only `#office` is suggested, and Enter puts it in the place of `#work`

#### Scenario: Name of another tag
- **GIVEN** the task has `#x #work`
- **WHEN** the user changes `#x` to `Work`
- **THEN** the task has only `#work`

#### Scenario: Invalid name
- **WHEN** the user changes `#work` to `123` and presses Enter
- **THEN** a notice says the tag is invalid, `123` stays in the field and the task keeps `#work`

#### Scenario: Change only the case
- **WHEN** the user changes `#work` to `Work`
- **THEN** the task has `#Work`

#### Scenario: Rename a tag of several tasks
- **GIVEN** a has `#one #both` and b has `#both`, and "Modify tags" is open for both
- **WHEN** the user changes `#one` to `uno`
- **THEN** its pill reads `#uno`, marked as a change, with "1/2"
- **WHEN** the user clicks "Apply"
- **THEN** only a has `#uno`, in the place of `#one`, and one undo takes it back

#### Scenario: Take a new name back
- **GIVEN** the user changed `#one` to `uno` in "Modify tags"
- **WHEN** the user clicks the button that takes the change back, or changes `#uno` to `one`
- **THEN** the pill reads `#one` again and "Apply" is disabled

#### Scenario: Apply while editing
- **WHEN** the user double-clicks `#one` in "Modify tags", types `uno` and clicks "Apply" or presses Ctrl+Enter
- **THEN** the task has `#uno` instead of `#one`

### Requirement: Time in the drawer

The drawer SHALL have a "Time" row with the inputs "Estimate" and "Spent", showing the task's own
values (`2h`, `1h30m`), and a "Start focus" button for open tasks. Both inputs SHALL accept the
durations of task-file-format "Time fields" and a number of pomodoros (`3 pomodoros`, `3p`,
`3 个番茄`), which is converted to time with the focus length set at that moment. A value SHALL be
saved when its input is left; an empty input SHALL remove the field; a value that is not a duration
SHALL be rejected with the notice "Enter a time such as 45m, 1h30m or 3 pomodoros" and the previous
value restored. For a task with subtasks the row SHALL also show the total including subtasks.

#### Scenario: Set an estimate
- **GIVEN** `- [ ] Write report` is open in the drawer
- **WHEN** the user types `2h` into "Estimate" and leaves the input
- **THEN** the line is `- [ ] Write report [estimate::2h]`

#### Scenario: Pomodoros become time
- **GIVEN** the focus length is 25 minutes
- **WHEN** the user types `3 pomodoros` into "Estimate" and leaves the input
- **THEN** the line contains `[estimate::1h15m]` and the input shows `1h15m`

#### Scenario: Correct the spent time
- **GIVEN** `- [ ] a [spent::1h30m]` is open in the drawer
- **WHEN** the user changes "Spent" to `1h` and leaves the input
- **THEN** the line is `- [ ] a [spent::1h]`

#### Scenario: Clear a value
- **GIVEN** `- [ ] a [estimate::2h]` is open in the drawer
- **WHEN** the user empties "Estimate" and leaves the input
- **THEN** the line is `- [ ] a`

#### Scenario: Not a duration
- **GIVEN** `- [ ] a [estimate::2h]` is open in the drawer
- **WHEN** the user types `soon` into "Estimate" and leaves the input
- **THEN** the notice "Enter a time such as 45m, 1h30m or 3 pomodoros" is shown and the input shows `2h` again

#### Scenario: Total with subtasks
- **GIVEN** `- [ ] p [spent::10m]` with the subtask `- [ ] c [spent::20m]` is open in the drawer
- **THEN** "Spent" shows `10m` and the row shows a total of `30m` including subtasks

### Requirement: Focus controls in the drawer

"Start focus" in the "Time" row SHALL start a focus session on the shown task. While the shown task
is the focused one, the row SHALL show the running time with "Pause" or "Resume" and "Stop" in place
of "Start focus". The buttons SHALL name the key `F` in their tooltips where it applies. Closed tasks
SHALL have no "Start focus".

#### Scenario: Start from the drawer
- **GIVEN** the open task `Write report` is shown in the drawer
- **WHEN** the user clicks "Start focus"
- **THEN** a focus session runs for `Write report` and the row shows its time with "Pause" and "Stop"

#### Scenario: Another task is focused
- **GIVEN** a focus session runs for `Write report`
- **WHEN** the user opens `Call bank` in the drawer
- **THEN** its "Time" row shows "Start focus"

#### Scenario: Completed task
- **GIVEN** a completed task is shown in the drawer
- **THEN** the "Time" row shows its estimate and spent time and no "Start focus"

#### Scenario: Spent time after a session
- **GIVEN** `Write report` with 1h10m spent is shown in the drawer and its session of 25 minutes ends
- **THEN** "Spent" shows `1h35m`

### Requirement: Deadline input

The drawer SHALL have a date input "Deadline" below the date inputs. It SHALL be saved like the
other date inputs (see "Saving date and time inputs"); emptying it SHALL remove the deadline. It
SHALL change nothing else about the task: not its date, start date or postponed count. The quick
date buttons SHALL not change the deadline, and "Clear" SHALL remove the start date and the date
and keep the deadline. The labels of the date and the deadline SHALL differ in every interface
language. For a deadline-only task "Clear" SHALL not be offered, and a quick date
button SHALL give the task that day as its date.

#### Scenario: Set a deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08`
- **WHEN** the user enters 2026-12-11 in "Deadline" and leaves the input
- **THEN** the task is saved as `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`

#### Scenario: Labels in Chinese
- **GIVEN** the interface is Chinese
- **WHEN** the user opens a task
- **THEN** the date input is labelled "日期" and the deadline input "截止日期"

#### Scenario: Deadline on an undated task
- **GIVEN** the task `- [ ] Tax return`
- **WHEN** the user enters 2026-12-31 in "Deadline" and leaves the input
- **THEN** the task is saved as `- [ ] Tax return 🗓️ 2026-12-31`

#### Scenario: Remove the deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **WHEN** the user empties "Deadline" and leaves the input
- **THEN** the task is saved as `- [ ] Report 📅 2026-12-08`

#### Scenario: Clear keeps the deadline
- **GIVEN** the task `- [ ] Report 🛫 2026-12-07 📅 2026-12-08 🗓️ 2026-12-11`
- **WHEN** the user clicks "Clear"
- **THEN** the task is saved as `- [ ] Report 🗓️ 2026-12-11` and "Clear" is no longer offered

#### Scenario: Quick date button on a deadline-only task
- **GIVEN** today is 2026-12-05 and the task `- [ ] Tax return 🗓️ 2026-12-31`
- **WHEN** the user clicks "Tomorrow"
- **THEN** the task is saved as `- [ ] Tax return 📅 2026-12-06 🗓️ 2026-12-31`

### Requirement: Completion date in the drawer

For a completed or failed task the drawer SHALL have a date input with its completion date beside
"Deadline", labelled "Completed on" for a completed task and "Failed on" for a failed one; it SHALL be
empty for a task without a completion date and missing for open tasks. It SHALL be saved like the other
date inputs (see "Saving date and time inputs") and change nothing else about the task. A date after
today SHALL not be saved: a notice SHALL say so and the former date SHALL come back. Emptying the input
SHALL bring the former date back too.

#### Scenario: Completed task
- **GIVEN** the task `- [x] Report ✅ 2026-12-01`
- **WHEN** it is opened in the drawer
- **THEN** "Completed on" shows 2026-12-01

#### Scenario: Failed task
- **GIVEN** the task `- [-] Report ❌ 2026-12-01`
- **WHEN** the user enters 2026-12-03 in "Failed on" and leaves the input
- **THEN** the task is saved as `- [-] Report ❌ 2026-12-03`

#### Scenario: Change the completion date
- **GIVEN** the task `- [x] Report 📅 2026-12-01 ✅ 2026-12-04`
- **WHEN** the user enters 2026-12-02 in "Completed on" and leaves the input
- **THEN** the task is saved as `- [x] Report 📅 2026-12-01 ✅ 2026-12-02`
- **WHEN** the user undoes the change
- **THEN** the completion date is 2026-12-04 again

#### Scenario: Completing and reopening
- **GIVEN** an open task is shown in the drawer, without a completion date input
- **WHEN** the user clicks "Complete"
- **THEN** "Completed on" shows today's date
- **WHEN** the user clicks "Reopen"
- **THEN** "Completed on" is gone

#### Scenario: Task without a completion date
- **GIVEN** the task `- [x] Report`
- **WHEN** the user enters 2026-12-02 in the empty "Completed on" and leaves the input
- **THEN** the task is saved as `- [x] Report ✅ 2026-12-02`

#### Scenario: Date after today
- **GIVEN** today is 2026-12-05 and the task `- [x] Report ✅ 2026-12-04`
- **WHEN** the user enters 2026-12-06 in "Completed on" and leaves the input
- **THEN** a notice says that the completion date can't be after today, and the input shows 2026-12-04

#### Scenario: Emptied input
- **GIVEN** the task `- [x] Report ✅ 2026-12-04`
- **WHEN** the user empties "Completed on" and leaves the input
- **THEN** the input shows 2026-12-04 again and the file is unchanged
