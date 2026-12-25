# gnome-extension Specification

## Purpose

Defines the GNOME Shell extension: the icon and menu in the top bar that show today's tasks, complete
them and add new ones, also while Obsidian is closed.

## Requirements

### Requirement: Today's tasks in the top bar

The extension SHALL show an icon in GNOME's top bar and, while Obsidian is connected and tasks are open,
the number of open tasks that are overdue or planned for today next to it. The setting "Number of open tasks"
(on by default) SHALL hide the number. A click SHALL open a menu that lists these tasks with time and list
under "Overdue" and "Today", in the plugin's order, scrolling when they do not fit. A task in progress or a
waiting one SHALL be named so. Changes made in Obsidian
SHALL appear without reopening the menu. If a context is active in Obsidian, the menu SHALL name it, as only its
tasks are listed. If Obsidian does not send all tasks, the menu SHALL say so and the number SHALL end in "+".

#### Scenario: In progress and waiting
- **GIVEN** today's tasks `- [/] a`, `- [&] b` and `- [-] c`
- **THEN** the menu shows `a` with "In progress" and `b` with "Waiting", but not `c`

#### Scenario: Overdue and today
- **GIVEN** today is 2026-12-24 and the tasks "Old" planned for 2026-12-20 and "New" planned for 2026-12-24 are open
- **WHEN** the user clicks the icon
- **THEN** the menu shows "Old" under "Overdue" and "New" under "Today", and the number is 2

#### Scenario: A new day
- **GIVEN** today is 2026-12-24 and "New" is planned for 2026-12-24
- **WHEN** midnight passes and Obsidian reports the new day
- **THEN** "New" is under "Overdue"

#### Scenario: Many tasks
- **GIVEN** 60 tasks are planned for today
- **WHEN** the user opens the menu and moves down with the arrow keys
- **THEN** the menu fits on the screen and the list scrolls to the focused task

### Requirement: Completing tasks

A click on a task, or Space or Enter on the focused one, SHALL complete it in Obsidian and leave the menu
open. The task SHALL stay in its place, checked and struck through, until the menu closes; activating it
again SHALL reopen it, undoing the completion where Obsidian still can, so that no second occurrence of a
repeating task remains. If Obsidian refuses, the extension SHALL show the task as before and a notification.

#### Scenario: Complete and reopen
- **GIVEN** the menu shows "Old" and "New"
- **WHEN** the user clicks "Old" twice
- **THEN** "Old" is first completed and checked in its place, then open again

#### Scenario: Refused
- **WHEN** the user clicks "New" and Obsidian refuses the change
- **THEN** "New" is shown as open and a notification says that it could not be completed

### Requirement: Adding tasks

The menu SHALL open with the cursor in the field "New task". Enter SHALL add the text as a task, read by the
plugin's quick add. The extension SHALL store every new task before sending it and remove it only once
Obsidian has confirmed it, sending tasks in the order they were typed, each with the day it was typed. Tasks
that are not confirmed SHALL be listed under "Waiting to be sent"; a click on one SHALL put its text back into
the empty field and take it out of the list. They SHALL survive a logout. After adding, the menu SHALL name the
list that the task was added to until it closes. The field SHALL take up to 500 characters. When Obsidian is
too busy, the extension SHALL keep the task and send it again after the time
Obsidian names, up to 10 minutes, or else after 30 seconds.

#### Scenario: Obsidian is running
- **WHEN** the user types "Buy milk" and presses Enter
- **THEN** the task is added in Obsidian and the field is empty

#### Scenario: Obsidian is not running
- **GIVEN** Obsidian is not running
- **WHEN** the user adds "First tomorrow" and "Second" and starts Obsidian later
- **THEN** both are listed as waiting, then added in this order, "tomorrow" counted from the day it was typed

#### Scenario: Refused by Obsidian
- **WHEN** Obsidian refuses the task "Bad" and accepts "Good" typed after it
- **THEN** "Good" is added, "Bad" stays in the menu with a warning icon, and a notification says so

### Requirement: Notification about a waiting task

When a new task has to wait because Obsidian can't be reached or the extension is not connected, a
notification SHALL name the task and the reason. A click on it SHALL open the menu
while Obsidian can't be reached, and the settings while the extension is not connected. Later attempts
to send a task SHALL show no further notification, and the notification SHALL go away once no task waits.

#### Scenario: Obsidian is not running
- **GIVEN** the extension is connected and Obsidian is not running
- **WHEN** the user adds a task
- **THEN** a notification says that the task will be sent once Obsidian is open
- **AND** a click on it opens the menu with the waiting tasks

#### Scenario: Not connected yet
- **GIVEN** the extension is not connected
- **WHEN** the user adds a task
- **THEN** a notification says so, and a click on it opens the settings

### Requirement: Quick-add shortcut

A keyboard shortcut, Super+Alt+N by default, SHALL open the menu with the cursor in the field from any
window and from the overview; after Enter the menu SHALL close. The settings SHALL change it or turn it off.

#### Scenario: Add from another window
- **WHEN** the user presses Super+Alt+N, types "Buy milk" and presses Enter
- **THEN** the task is added and the menu is closed

### Requirement: Connecting to a vault

The settings SHALL have an entry "Vault" that names the connected vault or connects one. Connecting SHALL show
a six-digit code and ask every open vault that allows external apps; the vault whose user allows it SHALL be
connected. The dialog SHALL give the reason when it does not work and offer to try again; closing it SHALL
withdraw the question. "Disconnect" SHALL forget the vault and disconnect the extension in Obsidian if it runs.
The extension SHALL send its token only to a server that has proved that it knows the token.

#### Scenario: Allowed in Obsidian
- **GIVEN** the vaults "Home" and "Work" are open and allow external apps
- **WHEN** the user clicks "Connect…" and allows it in "Work", where the same code is shown
- **THEN** the extension is connected to "Work" and the question in "Home" is gone

#### Scenario: Not allowed
- **WHEN** the user clicks "Connect…" and refuses in Obsidian
- **THEN** the dialog says that it was not allowed and offers to try again

#### Scenario: Another program on the port
- **GIVEN** Obsidian is closed and another program answers on its port with the vault's identifier but no valid proof
- **WHEN** the extension connects
- **THEN** it does not send its token and says that Obsidian is not running

### Requirement: Connection to Obsidian

The extension SHALL show whether Obsidian is running or not connected yet. When the connection is lost it
SHALL try again after 2 seconds, then after longer pauses of up to a minute, and at once when the menu is
opened. Without a valid pairing it SHALL only try when the menu is opened. While the screen is locked, and
when it is turned off, it SHALL have no connection, timer or shortcut.

#### Scenario: Obsidian is closed and started again
- **GIVEN** the user closes Obsidian and the menu says "Obsidian is not running"
- **WHEN** Obsidian runs again
- **THEN** the tasks are back within a minute

#### Scenario: Opening the menu
- **GIVEN** Obsidian was started a moment ago and the extension waits for its next attempt
- **WHEN** the user opens the menu
- **THEN** the extension connects at once

#### Scenario: Screen lock
- **WHEN** the screen is locked while a task is being completed
- **THEN** the extension ends its connection and timers, and connects again after unlocking

### Requirement: Opening a task in Obsidian

Every task in the menu SHALL have a button "Show in Obsidian" that shows the task there, brings Obsidian to the
front and closes the menu without completing the task. Tab or the right arrow key SHALL move from a task to its
button, Shift+Tab or the left arrow key back; in languages written from right to left the arrow keys are swapped.

#### Scenario: Open a task
- **WHEN** the user clicks the button of "New"
- **THEN** the menu closes, Obsidian shows "New", and "New" is still open

#### Scenario: Obsidian is minimized
- **GIVEN** Obsidian's window with the connected vault is minimized
- **WHEN** the user clicks the button of a task
- **THEN** that window is in front and has the keyboard focus

### Requirement: Starting Obsidian

If Obsidian is installed as a Flatpak, a Snap or with a desktop file, or is registered for `obsidian://` links,
the menu SHALL have an entry "Start Obsidian" that starts it with the connected vault. While Obsidian is
connected the entry SHALL be "Show Obsidian" and show its window. Otherwise the entry SHALL be hidden. After
starting Obsidian, the extension SHALL try to connect every second for a minute.

#### Scenario: Start from the menu
- **GIVEN** a desktop file `obsidian.desktop` is installed
- **WHEN** the user clicks "Start Obsidian"
- **THEN** the menu closes and Obsidian starts

#### Scenario: Obsidian starts slowly
- **WHEN** the user clicks "Start Obsidian" and the vault is open after 20 seconds
- **THEN** the tasks are shown a second later

### Requirement: Task text is plain text

The extension SHALL show titles as plain text on one line: links by their text, any markup as typed.

#### Scenario: Links and markup
- **GIVEN** the tasks "Ask [[People/Alice|Alice]]" and "Fix <b>bold</b>"
- **THEN** the menu shows "Ask Alice" and "Fix <b>bold</b>"

### Requirement: Choice of the icon

The extension's settings SHALL offer three icons for the top bar under "Icon", each with its picture, and mark the chosen
one: "Square", "Circle" and "Calendar", the icon of the plugin's tab in Obsidian. The circle SHALL be the default. A
choice SHALL apply at once and SHALL be kept when the extension is turned off or the user logs out.

#### Scenario: Default icon
- **GIVEN** the user never chose an icon
- **THEN** the top bar shows the circle, and the settings mark it

#### Scenario: Choose an icon
- **WHEN** the user chooses "Calendar" in the settings
- **THEN** the icon in the top bar changes at once
- **AND** after a restart the same icon is shown and marked

### Requirement: Language of the extension

The extension SHALL be in Chinese when GNOME runs in Chinese and in English otherwise.

#### Scenario: Chinese desktop
- **GIVEN** the desktop's language is Chinese
- **THEN** the groups are "已过期" and "今天"
