## MODIFIED Requirements

### Requirement: Copying tasks

While the view has focus, Ctrl/Cmd+C SHALL copy the selected task, or in batch mode the selected
tasks, to the system clipboard as text (see "Clipboard text of tasks"). No list file SHALL change.
A notice SHALL report the number, e.g. "Copied 2 tasks". A copy or cut in batch mode SHALL keep
batch mode and the selection. With no task selected nothing SHALL happen. A subtask SHALL be copied
without its parent.

#### Scenario: Copy the selected task
- **GIVEN** the task `- [ ] Call Ana 📅 2026-12-20` is selected
- **WHEN** the user presses Ctrl+C (Cmd+C on macOS)
- **THEN** the clipboard holds `- [ ] Call Ana 📅 2026-12-20`, the list file is unchanged and the notice "Copied 1 task" is shown

#### Scenario: Copy a batch selection
- **GIVEN** batch mode is on with the tasks a and b selected
- **WHEN** the user presses Ctrl+C
- **THEN** the clipboard holds two task lines, batch mode stays on with a and b selected and the notice reads "Copied 2 tasks"

#### Scenario: Nothing selected
- **GIVEN** no task is selected
- **WHEN** the user presses Ctrl+C
- **THEN** the clipboard is unchanged and no notice is shown

#### Scenario: Copy a subtask
- **GIVEN** the task p with the subtask c, and c selected
- **WHEN** the user presses Ctrl+C
- **THEN** the clipboard holds `- [ ] c` without indentation and without p

### Requirement: Cutting tasks

While the view has focus, Ctrl/Cmd+X SHALL put the selected task, or in batch mode the selected
tasks, on the clipboard as a copy does and mark them as cut: their rows SHALL be shown dimmed on
every board until the cut ends. No list file SHALL change. A notice SHALL name the paste key, e.g.
"Cut 2 tasks. Paste with Ctrl+V" (without the key on phones). A cut in batch mode SHALL end batch
mode. The cut SHALL end, with the tasks left where they are, when the tasks are pasted, when the
user presses Escape (see main-view "Escape key"), when the user cuts or copies again, when the
clipboard no longer holds the text the cut put there, or when one of the tasks can no longer be found
(deleted, or its file changed outside the plugin). Closing the view SHALL end the cut.

#### Scenario: Cut marks the row
- **GIVEN** the task a is selected in the list `Home`
- **WHEN** the user presses Ctrl+X
- **THEN** `Home.md` is unchanged, the row of a is dimmed and the notice "Cut 1 task. Paste with Ctrl+V" is shown

#### Scenario: Never pasted
- **GIVEN** the user cut the task a
- **WHEN** the user presses Escape
- **THEN** the row of a is shown as before and a is still in its list

#### Scenario: Copy ends the cut
- **GIVEN** the user cut the task a
- **WHEN** the user copies the task b
- **THEN** the row of a is no longer dimmed and a later paste adds a copy of b

#### Scenario: Clipboard changed elsewhere
- **GIVEN** the user cut the task a and then copied the text `hello` in a note
- **WHEN** the user returns to the view and pastes
- **THEN** a is not moved and is no longer dimmed

#### Scenario: Task changed outside
- **GIVEN** the user cut the task a of `Home`
- **WHEN** `Home.md` is edited in the Markdown editor so that the line of a is removed
- **THEN** no row is dimmed and a paste moves nothing

#### Scenario: Cut a batch selection
- **GIVEN** batch mode is on with a and b selected
- **WHEN** the user presses Ctrl+X
- **THEN** the rows of a and b are dimmed, and batch mode stays on with both selected

### Requirement: Pasting copied tasks

When no cut is pending and the clipboard holds task lines (see "Pasting task lines from outside"),
a paste SHALL create one new task per top-level line at the paste target, with the title, tags,
dates, time, repeat rule, priority, shelved marker, completion, estimate, spent time, note lines and
subtasks of the lines. Each new task SHALL get today as its created date when the setting "Set created date" is on
and its line has none. The paste SHALL be one undo step and SHALL show a notice with the number,
e.g. "Pasted 2 tasks". Outside batch mode the last pasted task SHALL become the selected task and
be scrolled into view; a paste in batch mode SHALL keep batch mode and the
selection as they are.

#### Scenario: Duplicate in place
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b and a is selected
- **WHEN** the user presses Ctrl+C and then Ctrl+V
- **THEN** `Home.md` lists a, a, b and the second a is selected

#### Scenario: Paste in batch mode
- **GIVEN** the list `Home` is shown in batch mode with a selected, and the clipboard holds `- [ ] x`
- **WHEN** the user pastes
- **THEN** `Home.md` gets the task x, and batch mode stays on with only a selected

#### Scenario: What a copy drops
- **GIVEN** today is 2026-12-18, "Set created date" is on and the task `- [ ] Pay rent ➕ 2026-12-01 📅 2026-12-07 [postponed::2] ^rent`
- **WHEN** the user copies it and pastes it after itself
- **THEN** the new line is `- [ ] Pay rent ➕ 2026-12-18 📅 2026-12-07` and the original line is unchanged

#### Scenario: Copy keeps the time spent
- **GIVEN** the task `- [ ] Report [estimate::2h] [spent::1h]`
- **WHEN** the user copies it and pastes it after itself
- **THEN** the new line is `- [ ] Report [estimate::2h] [spent::1h]`

#### Scenario: Completed task stays completed
- **GIVEN** the user copied `- [x] Send invoice ✅ 2026-12-05`
- **WHEN** the user pastes it into the list `Home`
- **THEN** `Home.md` gets the line `- [x] Send invoice ✅ 2026-12-05`

#### Scenario: Undo a paste
- **GIVEN** the user pasted three copied tasks
- **WHEN** the user undoes once
- **THEN** all three are removed

#### Scenario: Paste several times
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, and the user copied the task x of another list and selected a
- **WHEN** the user presses Ctrl+V twice
- **THEN** `Home.md` lists a, x, x

### Requirement: Paste target

A paste SHALL go to the card of the selected task, or, with no task selected or shown, to the place
"New task" would add to (see main-view "Context defaults for new tasks"). In batch mode, unless a task is open in the
detail drawer, the row clicked last SHALL take the place of the selected task. "Paste" in the menu of a list, a day card, a day of
"My month" or a quadrant SHALL paste into that list, day or quadrant, after its last open task. The target SHALL
set on the pasted tasks what a drop there sets:

- a day card or a day of "My month": the date, with the postponed counter and the shelved marker
  treated as for a drop on that day (see task-operations "Postponed counter on rescheduling");
- a list section, a single list, a kanban list column or a list group of "Unscheduled": the list;
- a matrix quadrant: the important and urgent flags;
- "Schedule": the shown day, and, when the selected task is in an hour slot, that slot's full hour
  as the time, as a drop on the slot sets it (see planning-boards "Schedule interactions"); after a
  task of "All day / no time", or with no task selected, the time stays as it is.

Everything else SHALL stay as it is. A new task that the target gives no list SHALL go to the list
of the task it was copied from, while that is known, and otherwise to the list "New task" would
preset. In "Recurring", "Statistics", "Memos", "Goals", "Recently deleted" and "Activity" tasks SHALL NOT be pasted: the notice
"Tasks can't be pasted here" SHALL be shown.

#### Scenario: Paste into a day
- **GIVEN** today is 2026-12-18, "My day" shows a task b on 2026-12-19, and the user cut the task a of the list `Work` dated 2026-12-18
- **WHEN** the user selects b and pastes
- **THEN** a is dated 2026-12-19 with `[postponed::1]` and is still in `Work.md`

#### Scenario: Paste after the row clicked last in batch mode
- **GIVEN** batch mode in "All" with x and y of `Work` selected, and the user cut them
- **WHEN** the user clicks the row a of `Home` and pastes
- **THEN** `Home.md` lists a, x, y, and batch mode stays on

#### Scenario: Paste into a quadrant
- **GIVEN** the user copied the task `- [ ] a` of the list `Work`, and a task of quadrant Ⅰ is selected in "Matrix"
- **WHEN** the user pastes
- **THEN** `Work.md` gets the line `- [ ] a [important::yes] [urgent::yes]`

#### Scenario: Paste into a list
- **GIVEN** the user cut a task of `Work` dated 2026-12-20, and a task of the list `Home` is selected in "All"
- **WHEN** the user pastes
- **THEN** the task is in `Home.md` and still dated 2026-12-20

#### Scenario: Nothing selected
- **GIVEN** the list `Home` is shown, no task is selected and the user copied a task of `Work`
- **WHEN** the user presses Ctrl+V
- **THEN** the copy is added to `Home.md`

#### Scenario: Nothing selected in My day
- **GIVEN** today is 2026-12-18, "My day" is shown, no task is selected and the user copied the undated task a of `Work`
- **WHEN** the user presses Ctrl+V
- **THEN** `Work.md` gets a second a dated 2026-12-18

#### Scenario: Paste from a list menu
- **GIVEN** the user copied a task
- **WHEN** the user chooses "Paste" in the menu of the list `Home` in the sidebar
- **THEN** the copy is added to `Home.md`

#### Scenario: Paste into an hour slot
- **GIVEN** "Schedule" shows 2026-12-19 with the task b at `⏰ 14:30` selected, and the user cut the task a dated 2026-12-18 with `⏰ 09:20`
- **WHEN** the user pastes
- **THEN** a is dated 2026-12-19 with `⏰ 14:00`

#### Scenario: Paste into the all-day area
- **GIVEN** "Schedule" shows 2026-12-19 with an untimed task selected, and the user copied the task `- [ ] a ⏰ 09:20` of `Work`
- **WHEN** the user pastes
- **THEN** `Work.md` gets a second a dated 2026-12-19 with `⏰ 09:20`

#### Scenario: Paste from a day card's menu
- **GIVEN** "My week" shows an empty Saturday, 2026-12-26, and the user cut a task dated 2026-12-21
- **WHEN** the user chooses "Paste" in the `⋯` menu of Saturday's card
- **THEN** the task is dated 2026-12-26

#### Scenario: Paste from a day heading of the timeline
- **GIVEN** "My week" is shown in the board layout and the user cut a task dated 2026-12-21
- **WHEN** the user chooses "Paste" in the `⋯` menu of the heading of 2026-12-26
- **THEN** the task is dated 2026-12-26

#### Scenario: Paste from a quadrant's menu
- **GIVEN** the user copied the task `- [ ] a` of `Work`
- **WHEN** the user chooses "Paste" in the `⋯` menu of quadrant Ⅲ
- **THEN** `Work.md` gets the line `- [ ] a [urgent::yes]`

#### Scenario: Goals and the history sections
- **GIVEN** "Goals", "Recently deleted" or "Activity" is shown and the user copied a task
- **WHEN** the user presses Ctrl+V
- **THEN** nothing changes and the notice "Tasks can't be pasted here" is shown

#### Scenario: Board without a target
- **GIVEN** "Recurring" is shown and the user copied a task
- **WHEN** the user presses Ctrl+V
- **THEN** nothing changes and the notice "Tasks can't be pasted here" is shown

### Requirement: Clipboard controls

The task menu of a batch selection SHALL offer "Cut" and "Copy", which act on the whole selection (see
task-rows "Task menu of a batch selection"); the menu of a single task offers no clipboard entries. In batch mode
the batch bar SHALL show "Cut" and "Copy" buttons, enabled while tasks are selected, whose tooltips
name the keys: "Cut (Ctrl+X)" and "Copy (Ctrl+C)". The menus of lists (sidebar, list sections of
"All" and "Unscheduled", kanban column headers), of day cards, of the day headings of the timeline, of the days of "My month" and of
matrix quadrants SHALL offer "Paste" (for their `⋯` buttons see main-view "Menu buttons for context
menus"), and so SHALL the phone layout's `⋯` menu on boards where tasks can be pasted. In the desktop app the menu entries SHALL name their
keys after the text, e.g. "Copy (Ctrl+C)", with Cmd for Ctrl on macOS; on phones and tablets they
SHALL NOT.

#### Scenario: Keys in the menu
- **GIVEN** the desktop app on Windows
- **THEN** the task menu of a batch selection shows "Cut (Ctrl+X)" and "Copy (Ctrl+C)", and the menu of a list "Paste (Ctrl+V)"

#### Scenario: Cmd on macOS
- **GIVEN** Obsidian runs on macOS
- **THEN** the task menu of a batch selection shows "Copy (Cmd+C)" and the batch bar's button has the tooltip "Copy (Cmd+C)"

#### Scenario: Phone menu
- **GIVEN** a phone in batch mode with two tasks selected
- **WHEN** the user long-presses one of them
- **THEN** the menu offers "Cut" and "Copy" without key names

#### Scenario: Batch bar buttons
- **GIVEN** batch mode is on with two tasks selected
- **WHEN** the user clicks "Cut" in the batch bar
- **THEN** batch mode stays on, both rows are dimmed and the notice names 2 tasks

#### Scenario: Menu on a selected batch row
- **GIVEN** batch mode is on with a and b selected
- **WHEN** the user chooses "Copy" in the menu of a
- **THEN** the clipboard holds the lines of a and b and batch mode stays on

#### Scenario: Paste from the phone menu
- **GIVEN** a phone showing the list `Home`, and the user copied a task
- **WHEN** the user chooses "Paste" in the `⋯` menu
- **THEN** the copy is added to `Home.md`
