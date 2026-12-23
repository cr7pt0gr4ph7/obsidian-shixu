# status-bar Specification

## Purpose

Defines the status bar item that shows today's progress, the next timed task and overdue tasks on the
desktop, how it stays up to date and what a click on it opens.

## Requirements

### Requirement: Today's progress in the status bar

On the desktop the plugin SHALL show an item in Obsidian's status bar with today's progress as
`done/total today`, counted as the progress bar of "My day" counts (planning-boards "Day progress
bar": top-level tasks on today, overdue open tasks included, shelved tasks and day-off tasks not;
failed tasks, blocked and waiting tasks and open multi-day tasks that continue after today are left out of the total), and
only the tasks of the chosen context while one is chosen. When every task of today is
closed and at least one is completed, the item SHALL read `done/total ✓`. While there is nothing to count (`0/0`)
the count SHALL be left out and the item SHALL show only the next timed task and the overdue tasks; with neither
it SHALL be hidden. The item SHALL be shown whether or not the Quiet Tasks view or the Today panel
is open, from the moment the lists are loaded after Obsidian starts. Its tooltip SHALL be the
tooltip of the progress bar. The setting "Show today's progress in the status bar" (on by default)
SHALL remove the item at once when turned off. Phones have no status bar and get no item.

#### Scenario: Count
- **GIVEN** today is 2026-12-21 and today has 8 tasks of which 3 are completed
- **THEN** the status bar item reads `3/8 today`

#### Scenario: Without any Quiet Tasks view
- **GIVEN** today has 8 tasks of which 3 are completed
- **WHEN** Obsidian starts with neither the Quiet Tasks view nor the Today panel open
- **THEN** the status bar item reads `3/8 today` once the lists are loaded

#### Scenario: Failed tasks are left out of the total
- **GIVEN** today has 4 tasks, of which 1 is completed and 1 is failed
- **THEN** the item reads `1/3 today`

#### Scenario: All done
- **GIVEN** today has 8 tasks and all are completed
- **THEN** the item reads `8/8 ✓`

#### Scenario: No tasks today
- **GIVEN** no task is on today
- **THEN** the status bar shows no item of the plugin

#### Scenario: No count without anything to count
- **GIVEN** automatic postponing is off, it is 10:00, and the only tasks are the waiting tasks `Call Anna ⏰ 14:30` on today and one dated before today
- **THEN** the item reads `14:30 Call Anna · 1 overdue`

#### Scenario: Chosen context
- **GIVEN** the context "Work" is chosen and today has 5 tasks in "Work", 2 of them completed, and 3 other tasks
- **THEN** the item reads `2/5 today`

#### Scenario: Turned off
- **WHEN** the user turns "Show today's progress in the status bar" off
- **THEN** the item disappears without a restart

### Requirement: Next timed task in the status bar

After the count, separated by ` · `, the item SHALL name the next timed task: the open task on today with the earliest
time that has not passed yet, as `HH:MM title`, with the title cut to 24 characters and an
ellipsis. With several tasks at that time the first in the order of "My day" SHALL be named. Without
such a task this part SHALL be left out. Links in the title SHALL be shown as their text.

#### Scenario: Next timed task
- **GIVEN** it is 10:00 and today has the open tasks `Standup ⏰ 09:30`, `Call Anna ⏰ 14:30` and `Gym ⏰ 18:00`
- **THEN** the item reads `… today · 14:30 Call Anna`

#### Scenario: Time passes
- **GIVEN** the item names `14:30 Call Anna` and `Gym ⏰ 18:00` is open
- **WHEN** the time becomes 14:31
- **THEN** within a minute the item names `18:00 Gym`

#### Scenario: Timed task completed
- **GIVEN** the item names `14:30 Call Anna`
- **WHEN** the user completes `Call Anna`
- **THEN** the item names the next open timed task, or only the count if there is none

#### Scenario: No timed task left
- **GIVEN** it is 19:00 and no open task of today has a later time
- **THEN** the item shows only the count

#### Scenario: Long title
- **GIVEN** the next timed task is `Prepare the quarterly report for the board ⏰ 15:00`
- **THEN** the item names `15:00 Prepare the quarterly re…`

### Requirement: Overdue tasks in the status bar

While open tasks with a date before today exist (automatic postponing is off, or has not run yet),
the item SHALL end with `n overdue`, after a ` · ` when another part is before it.

#### Scenario: Overdue tasks
- **GIVEN** automatic postponing is off, today is 2026-12-21 and two open tasks are dated 2026-12-18
- **THEN** the item ends with `· 2 overdue`

#### Scenario: Nothing overdue
- **GIVEN** no open task has a date before today
- **THEN** the item shows no overdue part

### Requirement: Status bar item stays up to date

The item SHALL follow every change to the tasks at once (made in the Quiet Tasks view, the Today panel, a
dialog or a list file changed outside the plugin), a change of the chosen context and of the
interface language, the passing of the next timed task's time within a minute, and a new day within
a minute (main-view "Day rollover").

#### Scenario: Task completed in the panel
- **GIVEN** the item reads `3/8 today`
- **WHEN** the user completes a task of today in the Today panel
- **THEN** the item reads `4/8 today`

#### Scenario: New day
- **GIVEN** the item reads `8/8 ✓` on 2026-12-21 and 2026-12-22 has 2 open tasks
- **WHEN** the date changes
- **THEN** within a minute the item reads `0/2 today`

### Requirement: Clicking the status bar item

A click on the item SHALL do what the setting "Click on the status bar item" chooses: "Today panel"
(the default) opens or reveals the Today panel as the command "Open Today panel" does; "My day"
opens the Quiet Tasks view on "My day" as the command "Open My day" does. The item SHALL be reachable with
the keyboard and act on Enter and Space.

#### Scenario: Click opens the panel
- **GIVEN** a new installation and no Today panel is open
- **WHEN** the user clicks the status bar item
- **THEN** the Today panel opens in the right sidebar

#### Scenario: Click opens My day
- **GIVEN** "Click on the status bar item" is set to "My day"
- **WHEN** the user clicks the status bar item
- **THEN** the Quiet Tasks view comes to the front on "My day" and no Today panel is opened
