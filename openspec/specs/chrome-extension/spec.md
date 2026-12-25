# chrome-extension Specification

## Purpose

Defines the Chrome extension: how a page or the text selected on it becomes a task in Obsidian, and
how the side panel shows and completes tasks.

## Requirements

### Requirement: Ways to capture

The extension SHALL create a task from the page the user is on with the context menu of the page, with a keyboard shortcut and with a button in the side panel. The context menu SHALL have one item for selected text and one for the page. The toolbar button SHALL open the side panel.

#### Scenario: Context menu

- **GIVEN** text is selected on a page
- **WHEN** the user chooses "New task from selection" in the context menu
- **THEN** a task is created from the selected text

#### Scenario: Shortcut

- **WHEN** the user presses the shortcut on a page
- **THEN** a task is created from the selected text, or from the page if nothing is selected

#### Scenario: No access to the page

- **GIVEN** the user has not used the extension on this page yet
- **WHEN** the user presses the button in the side panel
- **THEN** no task is created
- **AND** the panel tells the user to click the toolbar button first

### Requirement: Selected text

The extension SHALL use the text the user has selected, with its line breaks where Chrome gives access to them. It SHALL also read text selected in form fields, but never in password fields.

#### Scenario: Selections in several frames

- **GIVEN** a page with a frame, both with selected text
- **WHEN** the user captures with the shortcut
- **THEN** the text comes from the one the user was last active in

#### Scenario: Page that can't be read

- **GIVEN** text is selected in a PDF or in a frame of another site
- **WHEN** the user captures it with the context menu
- **THEN** the task has this text, without its line breaks

### Requirement: Task from a page

The first line of the selected text SHALL become the title of the task. If the text has more than the title shows, the whole text SHALL become the note. The task SHALL link to the page if its address starts with `http:` or `https:`, and to the selected passage if the text was read from the page itself.

#### Scenario: One line selected

- **WHEN** the user captures one short line
- **THEN** it is the title, the note stays empty
- **AND** the link leads to the passage

#### Scenario: Several lines selected

- **WHEN** the user captures several lines
- **THEN** the first line is the title, and the note has all lines

#### Scenario: Nothing selected

- **WHEN** the user captures without a selection
- **THEN** the title of the page is the title of the task

#### Scenario: Hidden characters

- **WHEN** the selected text or the title of the page has control characters, zero-width characters or marks that change the direction of the text
- **THEN** the task is created without them

#### Scenario: Selection cuts through words

- **WHEN** the selection starts or ends within a word
- **THEN** the title has the text as selected
- **AND** the link to the passage has the whole words, because browsers find no parts of words

#### Scenario: Address that must not leave the browser

- **WHEN** the address of the page has a user name and password, or is a file or a page of the browser
- **THEN** the link leaves out the user name and password, or the task has no link

#### Scenario: Very long address

- **WHEN** the link would be longer than Quiet Tasks accepts
- **THEN** it leads to the page instead of the passage, and an address that is still too long goes into the note

### Requirement: Tasks wait for Obsidian

New tasks SHALL be saved in the extension before they are sent, and SHALL stay there until Obsidian has taken them. While tasks wait, the toolbar button SHALL show their number, and the extension SHALL try again every minute, also after a restart of Chrome. The panel SHALL list them.

#### Scenario: Obsidian is not running

- **WHEN** the user creates a task while Obsidian is not running
- **THEN** the task waits and the toolbar button shows "1"
- **AND** it is sent once Obsidian runs, also with the side panel closed

#### Scenario: Chrome was restarted

- **GIVEN** tasks wait
- **WHEN** Chrome is closed and started again
- **THEN** the tasks still wait and are sent once Obsidian runs

#### Scenario: Discard a waiting task

- **WHEN** the user discards a waiting task in the panel
- **THEN** it is never sent

#### Scenario: Obsidian stays in the background

- **GIVEN** Obsidian has taken a new task but could not bring its window to the front
- **WHEN** the user has just created this task
- **THEN** the extension opens Obsidian through its link, and the tab stays on its page
- **BUT** not for tasks sent later without an action of the user

### Requirement: Notification about a waiting task

When a new task has to wait because Obsidian can't be reached or the extension is not connected, a
notification SHALL name the task and the reason. A click on it SHALL open the side panel
while Obsidian can't be reached, and the settings while the extension is not connected. Later attempts
to send a task SHALL show no further notification, and the notification SHALL go away once no task waits.

#### Scenario: Obsidian is not running
- **GIVEN** the extension is connected and Obsidian is not running
- **WHEN** the user adds a task
- **THEN** a notification says that the task will be sent once Obsidian is open
- **AND** a click on it opens the side panel with the waiting tasks

#### Scenario: Not connected yet
- **GIVEN** the extension is not connected
- **WHEN** the user adds a task
- **THEN** a notification says so, and a click on it opens the settings

### Requirement: Tasks in the side panel

The side panel SHALL show the open and completed tasks of today or of one list, as Quiet Tasks groups and sorts them, with date, list, tags and marks. A task in progress, a waiting one and a failed one SHALL be named so. For today it SHALL show the progress. If a context is chosen in Obsidian, which hides tasks, the panel SHALL name it. It SHALL remember the chosen view.

#### Scenario: Today

- **WHEN** the user opens the side panel
- **THEN** it shows today's and overdue tasks, and how many of them are done

#### Scenario: In progress, waiting and failed

- **GIVEN** today's tasks `- [/] a`, `- [&] b` and `- [-] c`
- **THEN** the panel shows `a` with "In progress" and `b` with "Waiting" among the open tasks, and `c` with a cross and "Failed" among the completed ones
- **WHEN** the user clicks the circle of `a`
- **THEN** `a` is completed

#### Scenario: One list

- **WHEN** the user chooses a list
- **THEN** the panel shows its tasks, and again when it is opened the next time

#### Scenario: Context chosen in Obsidian

- **GIVEN** a context is chosen in Obsidian
- **WHEN** the panel shows tasks
- **THEN** it names the context above them

#### Scenario: Changed in Obsidian

- **GIVEN** the side panel is open
- **WHEN** a task changes in Obsidian
- **THEN** the panel shows the change without an action of the user

### Requirement: Complete and reopen

Tasks SHALL be completed and reopened with the button in front of them, with mouse and keyboard. After completing a task, the panel SHALL offer to undo that, also if the task is no longer shown.

#### Scenario: Complete a task

- **WHEN** the user completes a task with the keyboard
- **THEN** it moves to "Completed"
- **AND** the focus goes to the task that took its place

#### Scenario: Reopen a task

- **WHEN** the user presses the button of a completed task
- **THEN** the task is open again

#### Scenario: Reopen a repeating task

- **GIVEN** the user has just completed a repeating task in the panel
- **WHEN** they reopen it
- **THEN** its next occurrence, which completing has added, is gone again

#### Scenario: Undo for an overdue task

- **GIVEN** the user has completed an overdue task, which is no longer among today's open tasks
- **WHEN** they press "Undo"
- **THEN** the task is open again and one of today's tasks

#### Scenario: Obsidian refuses

- **WHEN** Obsidian cannot change the task
- **THEN** the panel says so and shows the task as it is

### Requirement: Starting Obsidian

If Obsidian cannot be reached, the side panel SHALL offer a button that starts it with the connected vault. No empty tab SHALL be left behind.

#### Scenario: Obsidian is closed

- **GIVEN** the panel shows that Obsidian is not running
- **WHEN** the user starts Obsidian
- **THEN** the panel shows the tasks as soon as Obsidian can be reached

### Requirement: Connecting to Obsidian

The extension SHALL be connected by the user's consent in Obsidian. While it waits for the consent, it SHALL show the code that Obsidian shows too. The settings SHALL name the connected vault, disconnect it and show the shortcut that Chrome really has assigned.

#### Scenario: Pair

- **WHEN** the user presses "Connect" and allows the connection in Obsidian
- **THEN** the panel shows the tasks

#### Scenario: Refused in Obsidian

- **WHEN** the user refuses the connection in Obsidian
- **THEN** the panel says so, and the user can try again

#### Scenario: Disconnect

- **WHEN** the user disconnects in the settings
- **THEN** the panel shows no tasks and offers to connect again

### Requirement: Choice of the toolbar icon

The extension's settings SHALL offer three icons for its toolbar button under "Icon": "Square",
"Circle" and "Calendar", the icon of the plugin's tab in Obsidian. The square SHALL be the default. A
choice SHALL apply at once and SHALL be kept when Chrome is closed. It SHALL not need a connection to Obsidian.

#### Scenario: Default icon
- **GIVEN** the user never chose an icon
- **THEN** the toolbar button shows the square, and it is chosen in the settings

#### Scenario: Choose an icon
- **WHEN** the user chooses "Calendar" in the settings
- **THEN** the toolbar button shows the calendar at once
- **AND** after a restart it still shows it, and it is chosen in the settings

### Requirement: Page text is only text

Text from web pages and tasks SHALL be shown as text and never as HTML.

#### Scenario: Markup in a title

- **WHEN** a task is called `<img src=x onerror=alert(1)>`
- **THEN** the panel shows exactly this text, and nothing in it runs

### Requirement: Languages and appearance

The extension SHALL be Chinese in a Chinese browser and English in any other, and SHALL follow the light or dark appearance of the browser.

#### Scenario: Chinese browser

- **WHEN** Chrome's language is Chinese
- **THEN** menus, panel and messages are Chinese
