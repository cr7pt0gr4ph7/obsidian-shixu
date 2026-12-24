## ADDED Requirements

### Requirement: Adding a task from a mail

The Thunderbird add-on of the plugin SHALL offer "Add to Quiet Tasks" as a button in the message
toolbar, in the context menu of a mail, and as the shortcut Ctrl+Shift+Y, which can be changed in
Thunderbird. Each SHALL open the "New task" dialog in Obsidian, filled from the mail that is shown.
Nothing SHALL be saved before the dialog is confirmed. While no mail or several mails are shown, the
add-on SHALL do nothing.

#### Scenario: Three ways to add
- **GIVEN** a mail is open and "Send the contract" is selected in it
- **WHEN** the button, the menu item or the shortcut is used
- **THEN** each time the "New task" dialog opens with the title "Send the contract"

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
subject as its text. Only characters that can't stand in a link SHALL be escaped. A mail that
Thunderbird could not find again, because it has no Message-ID or was opened from a file, SHALL get no
link.

#### Scenario: Ordinary mail
- **GIVEN** the mail "Contract" with the Message-ID `<html.1@example.com>`
- **THEN** the task has the link `mid:html.1@example.com` with the text "Contract"

#### Scenario: Unusual message id
- **GIVEN** a mail with the Message-ID `<odd/3+x=y%25z&a#b@example.com>`
- **THEN** the link is `mid:odd/3+x=y%25z&a#b@example.com`

#### Scenario: Mail that can't be found again
- **GIVEN** a mail without Message-ID, or one opened from an `.eml` file
- **THEN** the task has no link

### Requirement: Obsidian is not running

While Obsidian can't be reached, new tasks SHALL wait in the add-on, also across restarts of
Thunderbird. The number of waiting tasks SHALL be shown on the add-on's buttons and in the popup,
which opens when a task has to wait. The add-on SHALL try again at least once a minute while tasks
wait, and send them once Obsidian can be reached. The popup SHALL say that Obsidian isn't running and
offer "Start Obsidian".

#### Scenario: New task while Obsidian is closed
- **GIVEN** Obsidian is not running
- **WHEN** a task is added from a mail
- **THEN** the popup opens, and the buttons show "1"

#### Scenario: Obsidian is started later
- **GIVEN** one waiting task
- **WHEN** Obsidian is started
- **THEN** within about a minute the task is sent, and the number on the buttons disappears

#### Scenario: Popup while Obsidian is closed
- **GIVEN** Obsidian is not running and one task waits
- **WHEN** the popup is opened
- **THEN** it shows "1 new task is waiting for Obsidian.", "Obsidian isn't running." and "Start Obsidian", and no tasks

### Requirement: Task popup

The button "Quiet Tasks" in Thunderbird's toolbar SHALL open a popup with the open tasks that are
overdue or due today, and with "All" every open task, under "Overdue", "Today", "Later" and "No
date". Each task SHALL show its title, its list, its time, a date that is not today and whether it is
important. The popup SHALL follow changes in Obsidian while it is open.

#### Scenario: Today's tasks
- **GIVEN** an overdue task, two tasks due today, one due in three days and one without a date
- **WHEN** the popup is opened
- **THEN** it shows the first three, under "Overdue" and "Today"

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
its place, struck through, until the popup is closed, and clearing its checkbox SHALL reopen it. If
the change fails, the popup SHALL say so and show the task as it was.

#### Scenario: Complete a task
- **WHEN** the checkbox of the second task is checked
- **THEN** the task is completed in Obsidian and stays the second one in the popup, checked

#### Scenario: Take it back
- **GIVEN** a task completed in the open popup
- **WHEN** its checkbox is cleared
- **THEN** the task is open again

#### Scenario: Change fails
- **GIVEN** a task that Obsidian can't complete
- **WHEN** its checkbox is checked
- **THEN** the popup shows "The task couldn't be changed. Please try again." and the task is not checked

### Requirement: Connecting to Quiet Tasks

Until the add-on is connected to the plugin, the popup SHALL say so and offer "Connect".

#### Scenario: Not connected yet
- **GIVEN** the add-on was just installed
- **WHEN** the popup is opened
- **THEN** it shows "Thunderbird isn't connected to Quiet Tasks yet." and "Connect"

### Requirement: Language and look

The add-on SHALL be in Chinese when Thunderbird is, and in English otherwise. The popup SHALL follow
Thunderbird's light and dark themes.

#### Scenario: Chinese Thunderbird
- **GIVEN** Thunderbird's language is Chinese
- **THEN** every text of the add-on is in Chinese

### Requirement: Permissions

The add-on SHALL ask only for access to read mails, to run in the shown mail, to its own storage,
menus and alarms, and to servers on `127.0.0.1`. It SHALL send mail text only to the plugin, and only
when a task is added.

#### Scenario: Access asked for
- **WHEN** the add-on is installed
- **THEN** it asks for no access to other sites and none to change, send or delete mails
