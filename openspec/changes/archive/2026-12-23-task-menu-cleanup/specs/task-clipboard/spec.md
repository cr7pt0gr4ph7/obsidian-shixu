## MODIFIED Requirements

### Requirement: Paste target

A paste SHALL go to the card of the selected task, or, with no task selected or shown, to the place
"New task" would add to (see main-view "Context defaults for new tasks"). "Paste" in the menu of a list, a day card, a day of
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
- **THEN** batch mode ends, both rows are dimmed and the notice names 2 tasks

#### Scenario: Menu on a selected batch row
- **GIVEN** batch mode is on with a and b selected
- **WHEN** the user chooses "Copy" in the menu of a
- **THEN** the clipboard holds the lines of a and b and batch mode ends

#### Scenario: Paste from the phone menu
- **GIVEN** a phone showing the list `Home`, and the user copied a task
- **WHEN** the user chooses "Paste" in the `⋯` menu
- **THEN** the copy is added to `Home.md`

### Requirement: Clipboard failures

If the clipboard cannot be written, the plugin SHALL show the notice "Could not copy to the
clipboard", SHALL NOT show a "Copied" or "Cut" notice and SHALL NOT mark tasks as cut. If the
clipboard cannot be read for a paste from a menu, the plugin SHALL show the notice "Could not read
the clipboard" and change nothing.

#### Scenario: Write refused
- **GIVEN** the clipboard cannot be written
- **WHEN** the user cuts a task
- **THEN** the notice "Could not copy to the clipboard" is shown and the row is not dimmed

#### Scenario: Read refused
- **GIVEN** the clipboard cannot be read
- **WHEN** the user chooses "Paste" in a list's menu
- **THEN** the notice "Could not read the clipboard" is shown and no file changes
