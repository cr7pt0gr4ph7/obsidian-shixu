# thunderbird-extension Specification

## Purpose

Defines the Thunderbird add-on: how a mail or the text selected in it becomes a task in Obsidian with
a link back to the mail, and how the popup shows and completes tasks.

## Requirements

### Requirement: Adding a task from a mail

The Thunderbird add-on of the plugin SHALL offer "Add to Quiet Tasks" as a button in the message
toolbar, in the context menu of a mail, and as the shortcut Ctrl+Shift+Y, which can be changed in
Thunderbird. Each SHALL open the "New task" dialog in Obsidian, filled from the mail that is shown.
Nothing SHALL be saved before the dialog is confirmed. If Obsidian could not come to the front by
itself, the add-on SHALL bring it there. While no mail or several mails are shown, the
add-on SHALL do nothing.

#### Scenario: Three ways to add
- **GIVEN** a mail is open and "Send the contract" is selected in it
- **WHEN** the button, the menu item or the shortcut is used
- **THEN** each time the "New task" dialog opens with the title "Send the contract"

#### Scenario: Obsidian stays behind
- **GIVEN** the system does not let Obsidian come to the front
- **WHEN** a task is added
- **THEN** the add-on opens the vault's `obsidian://` link, and leaves no extra tab in Thunderbird

#### Scenario: No single mail shown
- **GIVEN** no mail or two mails are selected in the message list
- **WHEN** the shortcut is used
- **THEN** no dialog opens

### Requirement: Title and note

The title SHALL be the first selected line that is not empty, or the subject when nothing is
selected. A title longer than 120 characters SHALL be cut at a word and end in "…". When the title
doesn't show the whole selection, the note SHALL hold all of it, up to 10,000 characters. Mail text
SHALL stay plain text: markup is not interpreted, and control and invisible formatting characters are
removed.

#### Scenario: One line selected
- **GIVEN** the selection "Send the contract"
- **THEN** the title is "Send the contract" and the note is empty

#### Scenario: Several lines selected
- **GIVEN** the selected lines "Please prepare the agenda.", an empty line and "Three points."
- **THEN** the title is "Please prepare the agenda." and the note holds all three lines

#### Scenario: Long line selected
- **GIVEN** a selected line of 199 characters
- **THEN** the title is its beginning, at most 120 characters with "…", and the note holds the whole line

#### Scenario: Nothing selected
- **GIVEN** the mail "Contract" without a selection
- **THEN** the title is "Contract" and the note is empty

#### Scenario: No subject
- **GIVEN** a mail without subject and without a selection
- **THEN** the title is "Mail without subject"

#### Scenario: Markup and hidden characters
- **GIVEN** the selected text `<img src=x onerror=alert(1)>` followed by a zero-width space
- **THEN** the title is `<img src=x onerror=alert(1)>`

### Requirement: Link back to the mail

A new task SHALL carry a link to its mail with the address `mid:` and the mail's Message-ID, and the
subject as its text. The Message-ID SHALL stay as it is unless it would break the link. A mail that
Thunderbird could not find again, because it has no Message-ID or was opened from a file, SHALL get no
link.

#### Scenario: Ordinary mail
- **GIVEN** the mail "Contract" with the Message-ID `<html.1@example.com>`
- **THEN** the task has the link `mid:html.1@example.com` with the text "Contract"

#### Scenario: Unusual message id
- **GIVEN** a mail with the Message-ID `<odd/3?x=y%25z&a#b@example.com>`
- **THEN** the link is `mid:odd/3?x=y%25z&a#b@example.com`

#### Scenario: Mail that can't be found again
- **GIVEN** a mail without Message-ID, or one opened from an `.eml` file
- **THEN** the task has no link

### Requirement: Obsidian is not running

While Obsidian can't be reached, new tasks of a connected add-on SHALL wait in it, also across
restarts of Thunderbird. When a task has to wait, a notification SHALL name it, and a click on the
notification SHALL open the popup. The notification SHALL go away once no task waits. The number of
waiting tasks SHALL be shown on the add-on's buttons, and the popup SHALL list them, each with
"Delete". The add-on SHALL try again at least once a minute while tasks wait, and send them once
Obsidian can be reached. At most 100 tasks SHALL wait. The popup SHALL say that Quiet Tasks can't be
reached, what to check, and offer "Start Obsidian".

#### Scenario: New task while Obsidian is closed
- **GIVEN** Obsidian is not running
- **WHEN** a task is added from a mail
- **THEN** a notification says that the task waits, and the buttons show "1"
- **AND** a click on the notification opens the popup

#### Scenario: Obsidian is started later
- **GIVEN** one waiting task
- **WHEN** Obsidian is started
- **THEN** within about a minute the task is sent, and the number on the buttons and the notification disappear

#### Scenario: Popup while Obsidian is closed
- **GIVEN** Obsidian is not running and one task waits
- **WHEN** the popup is opened
- **THEN** it shows "1 new task is waiting for Obsidian." with the title of the task and "Delete", "Quiet Tasks can't be reached." and "Start Obsidian", and no other tasks

#### Scenario: Obsidian is closed and started again
- **GIVEN** the popup is open and shows tasks
- **WHEN** Obsidian is closed and started again
- **THEN** the popup says that Quiet Tasks can't be reached, and shows the tasks again afterwards

#### Scenario: Too many waiting tasks
- **GIVEN** 100 tasks wait
- **WHEN** another task is added
- **THEN** it is not kept, and the popup opens and says that no more tasks can wait

### Requirement: New tasks that Obsidian refuses

A new task that the plugin refuses SHALL stay in the add-on and SHALL NOT be sent again by itself. The
popup SHALL show its title and the reason, with "Try again" and "Delete".

#### Scenario: Refused task
- **GIVEN** a waiting task that the plugin has refused
- **WHEN** the add-on sends its waiting tasks again
- **THEN** the refused task is not sent, until "Try again" is chosen

#### Scenario: Refused task in the popup
- **GIVEN** a refused task
- **WHEN** the popup is opened
- **THEN** it shows the task and the reason, and "Delete" removes it

### Requirement: Task popup

The add-on's button in Thunderbird's toolbar SHALL be there on every tab, not only in the mail space. It SHALL show only its icon and the number of waiting tasks,
without a text or an arrow, and SHALL open a popup with the open tasks that are
overdue or due today, and with "All" every open task, under "Overdue", "Today", "Later" and "No
date". Which tasks belong to today, and their order, SHALL be as in Obsidian. Each task SHALL show its
title, its list, its time, a date that is not today, whether it is in progress, waiting or important, and its
open subtasks.
When a context chosen in Obsidian leaves out tasks, the popup SHALL name it. The popup SHALL follow changes in Obsidian while it is open.

#### Scenario: Button in the toolbar
- **GIVEN** the toolbar shows icons beside text, as Thunderbird does at first
- **THEN** the button shows its icon without a text or an arrow
- **AND** a click on it opens the popup

#### Scenario: Every tab
- **WHEN** the user switches to the calendar, the address book or the add-on's settings
- **THEN** the button is still in the toolbar

#### Scenario: Today's tasks
- **GIVEN** an overdue task, two tasks due today, one due in three days and one without a date
- **WHEN** the popup is opened
- **THEN** it shows the first three, under "Overdue" and "Today"

#### Scenario: Subtasks
- **GIVEN** a task due today with two open subtasks
- **THEN** the popup shows both below it, each with its own checkbox

#### Scenario: In progress, waiting and failed
- **GIVEN** the tasks `- [/] a`, `- [&] b` and `- [-] c`, due today
- **THEN** the popup shows `a` with "In progress" and `b` with "Waiting", and `c` not at all

#### Scenario: Context chosen in Obsidian
- **GIVEN** the context "Office" is chosen in Obsidian
- **THEN** the popup says that only tasks of the context "Office" are shown

#### Scenario: All open tasks
- **GIVEN** the same tasks
- **WHEN** "All" is chosen
- **THEN** all five are shown, under "Overdue", "Today", "Later" and "No date"

#### Scenario: Nothing to do
- **GIVEN** no open tasks
- **THEN** the popup shows "No tasks"

#### Scenario: Change in Obsidian
- **GIVEN** the popup is open
- **WHEN** a task is deleted in Obsidian
- **THEN** it disappears from the popup

#### Scenario: Title with markup
- **GIVEN** the task `- [ ] <img src=x onerror=alert(1)>`
- **THEN** the popup shows this title as text

### Requirement: Completing and reopening

The checkbox of a task in the popup SHALL complete it in Obsidian. The completed task SHALL stay in
its place, struck through, until the popup is closed, and clearing its checkbox SHALL reopen it. For a
repeating task this SHALL also remove the next occurrence, as long as nothing else was changed since. If
the change fails, the popup SHALL say so and show the task as it was.

#### Scenario: Complete a task
- **WHEN** the checkbox of the second task is checked
- **THEN** the task is completed in Obsidian and stays the second one in the popup, checked

#### Scenario: Take it back
- **GIVEN** a task completed in the open popup
- **WHEN** its checkbox is cleared
- **THEN** the task is open again

#### Scenario: Repeating task
- **GIVEN** a repeating task that was just completed in the popup
- **WHEN** its checkbox is cleared
- **THEN** the task is open again, and its next occurrence is gone

#### Scenario: Change fails
- **GIVEN** a task that Obsidian can't complete
- **WHEN** its checkbox is checked
- **THEN** the popup shows "The task couldn't be changed. Please try again." and the task is not checked

### Requirement: Connecting to Quiet Tasks

Until the add-on is connected to the plugin, its settings and the popup SHALL say so, list the steps
to connect it, and offer "Connect". In the popup this opens the settings and starts connecting. The settings SHALL show the code that Obsidian shows, and
the vault once the user has allowed the add-on there. The add-on SHALL be connected to one vault. When
Obsidian no longer accepts it, the add-on SHALL forget the connection, but keep the
tasks that wait already.

#### Scenario: Not connected yet
- **GIVEN** the add-on was just installed
- **WHEN** the popup is opened
- **THEN** it shows "Thunderbird isn't connected to Quiet Tasks.", the steps to connect it and "Connect"

#### Scenario: Connect to a vault
- **GIVEN** the vault "Home" is open in Obsidian and allows external apps
- **WHEN** "Connect" is chosen, and allowed in Obsidian
- **THEN** the settings show the same code as Obsidian, and then "Connected to the vault “Home”."

#### Scenario: Connecting fails
- **WHEN** the user refuses the add-on in Obsidian, another app is waiting for an answer there, or no vault answers
- **THEN** the settings say which of these it was, and offer "Connect" again

#### Scenario: Cancel
- **GIVEN** Obsidian asks whether the add-on may connect
- **WHEN** "Cancel" is chosen in the settings
- **THEN** the question in Obsidian goes away, and the add-on is not connected

### Requirement: Reminder to connect

When Thunderbird starts or the add-on is installed or updated while it is not connected, one
notification SHALL say so. A click on it SHALL open the add-on's settings.

#### Scenario: Not connected at the start
- **GIVEN** the add-on is not connected
- **WHEN** Thunderbird starts
- **THEN** a notification says "Quiet Tasks isn't connected to Obsidian. Click to connect.", and a click on it opens the settings

#### Scenario: Connected
- **GIVEN** the add-on is connected
- **WHEN** Thunderbird starts
- **THEN** no notification is shown

### Requirement: New task while not connected

When a task is added while the add-on is not connected, a window SHALL name the task and offer
"Discard task", "Connect later" and "Connect". Until one of the last two is chosen, the task SHALL
NOT be among the waiting tasks. "Connect later" SHALL only keep the task, and "Connect" SHALL also
start connecting in the settings. A kept task SHALL be sent once the add-on is connected. Closing the
window in any other way SHALL discard the task.

The window SHALL offer "Ask again on next task", which is on. If it is off when one of the three is
chosen, later tasks SHALL be kept without asking until Thunderbird is closed. A notification SHALL
name each of them, and a click on it SHALL open the settings. If no more tasks can wait, the popup
SHALL open instead of the window.

#### Scenario: Connect
- **GIVEN** the add-on is not connected
- **WHEN** a task is added from a mail and "Connect" is chosen
- **THEN** the settings open and connecting starts
- **AND** the task is sent once the add-on is connected

#### Scenario: Discard
- **GIVEN** the window about a new task is open
- **WHEN** "Discard task" is chosen, Escape is pressed or the window is closed
- **THEN** the task is gone, and no task waits

#### Scenario: Connect later
- **GIVEN** the window about a new task is open
- **WHEN** "Connect later" is chosen
- **THEN** the task waits, the buttons show "1", and the settings do not open
- **AND** the window asks again about the next task

#### Scenario: Not asked again
- **GIVEN** "Ask again on next task" was turned off and "Discard task" or "Connect later" was chosen
- **WHEN** another task is added from a mail
- **THEN** it waits without a question, and a notification says so
- **AND** after a restart of Thunderbird, the window asks about the next task again

#### Scenario: Disconnected in Obsidian
- **GIVEN** the add-on was removed in the plugin's settings, and one task waits
- **WHEN** another task is added from a mail
- **THEN** the window asks about the new task, and the older one still waits

### Requirement: Disconnecting

The settings SHALL offer "Disconnect", which ends the add-on's access in Obsidian and forgets the
connection. If Obsidian can't be reached, the settings SHALL say that the add-on has to be removed
there too.

#### Scenario: Disconnect in the add-on
- **WHEN** "Disconnect" is chosen while Obsidian is running
- **THEN** the plugin no longer lists the add-on, and the settings offer "Connect"

#### Scenario: Disconnect while Obsidian is closed
- **WHEN** "Disconnect" is chosen while Obsidian is closed
- **THEN** the settings offer "Connect" and say that Thunderbird must be removed in Obsidian too

### Requirement: Choice of the toolbar icon

Below the connection, under the heading "Settings", the add-on's settings SHALL offer three icons for its buttons, in the toolbar and above a mail, under "Icon":
"Square", "Circle" and "Calendar", the icon of the plugin's tab in Obsidian. The circle SHALL be the default. A
choice SHALL apply at once and SHALL be kept when Thunderbird is closed. The context menu of both buttons SHALL
offer "Settings for Quiet Tasks…", which opens the settings.

#### Scenario: Default icon
- **GIVEN** the user never chose an icon
- **THEN** the buttons show the circle, and it is chosen in the settings

#### Scenario: Choose an icon
- **WHEN** the user chooses "Calendar" in the settings
- **THEN** both buttons show the calendar at once
- **AND** after a restart they still show it, and it is chosen in the settings

#### Scenario: Settings from the menu
- **WHEN** the user right-clicks a button of the add-on and chooses "Settings for Quiet Tasks…"
- **THEN** the add-on's settings open and no task is created

### Requirement: Language and look

The add-on SHALL be in Chinese when Thunderbird is, and in English otherwise. Its pages SHALL follow
Thunderbird's light and dark themes.

#### Scenario: Chinese Thunderbird
- **GIVEN** Thunderbird's language is Chinese
- **THEN** every text of the add-on is in Chinese

### Requirement: Permissions

The add-on SHALL ask only for access to read mails, to run in the shown mail, to its own storage,
menus, alarms and notifications, and to servers on `127.0.0.1`. It SHALL send mail text only to the plugin, and only
when a task is added.

#### Scenario: Access asked for
- **WHEN** the add-on is installed
- **THEN** it asks for no access to other sites and none to change, send or delete mails
