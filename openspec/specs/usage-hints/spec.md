# usage-hints Specification

## Purpose

Short, dismissible tips that point users to faster ways of doing what they already do, shown when their recent actions suggest a feature would help and, except for the batch actions hint, retired once they use it.

## Requirements

### Requirement: Hint card

The plugin SHALL show a usage hint as a card that doesn't block the view or dialog it is in: a
lightbulb icon, the hint text after a bold "Tip:", a close button and the buttons "Got it" and "Don't show again", and
"Show me" when the hint is about a button. A hint MAY add a button that turns on what it is about; a click on it SHALL
leave the focus where it is and close the card, as the feature is known then, or replace the card with a confirmation in the
same place: a check mark, a text that says what was turned on and where to turn it off, a button "Revert" with the icon `undo-2`, "Got it" and the close button. "Got it" and the close button SHALL close the card.
"Don't show again" SHALL close it and keep the hint from ever showing again (until "Reset hints").
"Show me" SHALL briefly highlight the button the hint is about, each time it is clicked, and keep the card open. A card SHALL
stay until it is closed, until its view or dialog closes, or until the user uses the feature it is
about. Hints about the Quiet Tasks view SHALL show in the view, at its bottom right on desktop and along
its bottom on phones; the hint about the "New task" dialog SHALL show inside that dialog, at its
top.

#### Scenario: Got it
- **GIVEN** the batch actions hint is shown
- **WHEN** the user clicks "Got it"
- **THEN** the card closes and the hint is not shown again in this session

#### Scenario: Don't show again
- **GIVEN** the batch actions hint is shown
- **WHEN** the user clicks "Don't show again"
- **THEN** the card closes, and the hint is not shown again, also after Obsidian restarts and its pattern happens again

#### Scenario: Show me
- **GIVEN** the batch actions hint is shown on a desktop
- **WHEN** the user clicks "Show me"
- **THEN** the "Batch" button is highlighted for a moment and the card stays open

#### Scenario: Show me again
- **GIVEN** the keep-open hint is shown and "Show me" is highlighting the "Keep open" toggle
- **WHEN** the user clicks "Show me" again
- **THEN** the highlight starts over and lasts its full time from that click

#### Scenario: Using the feature closes the card
- **GIVEN** the favorites hint is shown about `Work` and `Home`
- **WHEN** the user pins `Work` to "My favorites"
- **THEN** the card closes and the hint is not shown again

#### Scenario: Card doesn't block the view
- **GIVEN** a hint is shown in the view
- **WHEN** the user clicks a task row
- **THEN** the task is opened as without the card, and the card stays

#### Scenario: Bold tip prefix
- **GIVEN** the interface is in English or Chinese
- **WHEN** a hint is shown
- **THEN** its text starts with "Tip:" or "提示：" in bold, followed by the hint

#### Scenario: Close button
- **GIVEN** the batch actions hint is shown
- **WHEN** the user clicks the card's close button
- **THEN** the card closes as with "Got it", and the hint stays enabled

#### Scenario: Card closes with its dialog
- **GIVEN** the keep-open hint is shown in the "New task" dialog
- **WHEN** the user cancels the dialog
- **THEN** the card is gone with the dialog, and the view shows no hint

### Requirement: Hint statuses

Each hint SHALL be either enabled, disabled by the system or disabled by the user, and either never
shown, shown in a past session or shown in the current session, where a session lasts from the
plugin's start until Obsidian closes or the plugin is disabled. A hint is disabled by the user after
"Don't show again", and by the system when the user already uses its feature (see "Known features
retire hints"), when it was shown three times, or when it doesn't apply to this device or version. Whether a hint is
disabled and how often it was shown SHALL be kept in the plugin's settings; what the user did SHALL
only be watched while Obsidian runs and SHALL NOT be saved or sent anywhere.

#### Scenario: Shown in a past session
- **GIVEN** the batch actions hint was shown and closed with "Got it"
- **WHEN** Obsidian restarts and the user changes three tasks to "Tomorrow" one after the other
- **THEN** the batch actions hint is shown again

#### Scenario: Retired after three showings
- **GIVEN** the batch actions hint was shown in three sessions and closed with "Got it" each time
- **WHEN** its pattern happens in a fourth session
- **THEN** no hint is shown

#### Scenario: Nothing of what the user did is saved
- **GIVEN** the user changed two tasks to "Tomorrow" one after the other
- **WHEN** Obsidian restarts and the user changes one more task to "Tomorrow"
- **THEN** no hint is shown, and the settings file holds no record of the changes

### Requirement: Hint pacing

The plugin SHALL show at most one hint at a time, each hint at most once per session, and no hint
within three minutes after another hint's card was closed. A hint whose pattern happened while it
couldn't be shown SHALL be shown when it can, in the same session, if it can be shown where it belongs; it
SHALL be forgotten when the session ends. While "Usage hints" is off, no hint SHALL be shown.

#### Scenario: One hint at a time
- **GIVEN** the batch actions hint is shown
- **WHEN** the pattern of the favorites hint happens
- **THEN** only the batch actions hint is shown
- **WHEN** the user closes it and keeps switching between the same lists for more than three minutes
- **THEN** the favorites hint is shown

#### Scenario: Once per session
- **GIVEN** the batch actions hint was shown and closed in this session
- **WHEN** its pattern happens again
- **THEN** no hint is shown

#### Scenario: Hints turned off
- **GIVEN** "Usage hints" is off
- **WHEN** the user changes three tasks to "Tomorrow" one after the other
- **THEN** no hint is shown

#### Scenario: Waiting hint forgotten at the end of the session
- **GIVEN** the batch actions hint is shown, and the pattern of the favorites hint happened while it was shown
- **WHEN** the user closes the card, Obsidian restarts and three minutes pass
- **THEN** no hint is shown

### Requirement: Known features retire hints

Each hint except the batch actions hint SHALL name the actions that show its feature is known. When the user does one of them,
the hint SHALL be disabled by the system for good (until "Reset hints"), whether it was shown or not,
also while "Usage hints" is off, and an open card of that hint SHALL close.

#### Scenario: Keep open user never sees the keep-open hint
- **GIVEN** the user once turned on "Keep open" in the "New task" dialog
- **WHEN** Obsidian restarts and the user creates tasks in the dialog, reopening it each time
- **THEN** the keep-open hint is not shown

#### Scenario: Known while hints are off
- **GIVEN** "Usage hints" is off and the user turns on "Keep open" in the "New task" dialog
- **WHEN** the user turns "Usage hints" on and creates tasks in the dialog, reopening it each time
- **THEN** the keep-open hint is not shown

### Requirement: Batch actions hint

The plugin SHALL show a hint about batch mode when the user makes the same change to three different
tasks one after the other, one task at a time, with at most one minute between two of them. A change
counts when batch mode offers it: completing or failing a task other than with its circle,
rescheduling to "Today" or "Tomorrow", moving to a list (both from the menu or by dragging, also in the
timeline), deleting,
shelving and unshelving; it is the same change when the action and its target (the list, the day)
are equal. Other actions in between, such as opening tasks or switching lists, SHALL NOT interrupt
the series; a different change, entering batch mode, or an undo, SHALL. Tasks SHALL count as
different even when they have the same title. The hint SHALL name the change and say how to apply
it to several tasks at once ("Batch" in the header; on phones "Batch edit" in the `⋯` menu). The hint
SHALL also be shown to users who used batch mode before, since they may not think of it for the change
at hand; only "Don't show again", the pacing and the limit of three showings keep it away.

#### Scenario: Three reschedules in a row
- **GIVEN** the user never used a batch action
- **WHEN** the user chooses "Tomorrow" in the menus of three different tasks, one after the other
- **THEN** a hint says that "Tomorrow" can be applied to several tasks at once with "Batch"

#### Scenario: Batch users see it too
- **GIVEN** the user once completed two tasks at once in batch mode
- **WHEN** the user later changes three tasks to "Tomorrow" one after the other
- **THEN** the batch actions hint is shown

#### Scenario: Deletes from the context menu
- **WHEN** the user chooses "Delete" in the context menus of three different tasks, one after the other
- **THEN** the batch actions hint is shown, naming "Delete"

#### Scenario: Moves by dragging
- **WHEN** the user drags three tasks onto the list `Work` in the sidebar, one after the other
- **THEN** the batch actions hint is shown, naming "Move to Work"

#### Scenario: Reschedules in the timeline
- **WHEN** the user drags three tasks onto tomorrow's column of the timeline, one after the other
- **THEN** the batch actions hint is shown, naming "Tomorrow"

#### Scenario: Different changes don't count
- **WHEN** the user moves one task to `Work`, one to `Home` and one to `Work`
- **THEN** no hint is shown

#### Scenario: Checking circles doesn't count
- **WHEN** the user completes three tasks by clicking their circles
- **THEN** no hint is shown

#### Scenario: Same task three times
- **WHEN** the user changes the same task to "Today", undoes it, and does so three times
- **THEN** no hint is shown

#### Scenario: Tasks with the same title
- **GIVEN** three tasks titled `test` in one list
- **WHEN** the user chooses "Delete" in the context menu of each, one after the other
- **THEN** the batch actions hint is shown, naming "Delete"

#### Scenario: Undo breaks the series
- **WHEN** the user changes two tasks to "Tomorrow", undoes the second change and changes a third task to "Tomorrow"
- **THEN** no hint is shown

#### Scenario: Pause breaks the series
- **WHEN** the user changes two tasks to "Tomorrow", waits two minutes and changes a third
- **THEN** no hint is shown

#### Scenario: Unrelated actions in between
- **WHEN** the user changes a task to "Tomorrow", opens another list, changes a second task to "Tomorrow", opens a task in the drawer and closes it, and changes a third task to "Tomorrow"
- **THEN** the batch actions hint is shown

#### Scenario: Other batch changes
- **WHEN** the user chooses "Mark failed" in the menus of three different tasks, one after the other
- **THEN** the batch actions hint is shown, naming "Mark failed"

#### Scenario: Changes batch mode doesn't offer
- **WHEN** the user chooses "Postpone one week" in the menus of three different tasks, one after the other
- **THEN** no hint is shown

#### Scenario: Entering batch mode breaks the series
- **WHEN** the user changes two tasks to "Tomorrow", turns batch mode on and off again, and changes a third task to "Tomorrow"
- **THEN** no hint is shown

#### Scenario: Batch in the ⋯ menu
- **GIVEN** the header is too narrow for "Batch" and shows it in the `⋯` menu
- **WHEN** the user changes three tasks to "Tomorrow" one after the other
- **THEN** the hint says to choose "Batch edit" in the `⋯` menu

### Requirement: Keep open hint

The plugin SHALL show a hint about "Keep open" inside the "New task" dialog when the user opens it for
the third time in a row after creating a task in each of the two openings before, with "Keep open"
off and at most one minute between a task's creation, the dialog closing and the next opening. The dialog may
be opened in any way (a `+` button, the key `N`, a command). Changing a task outside the dialog in between
SHALL interrupt the series. "Show me" SHALL highlight the "Keep open" toggle. Turning "Keep open" on,
or creating two tasks in one opening of the dialog, SHALL count as knowing the feature.

#### Scenario: Third opening in a row
- **GIVEN** the user never turned on "Keep open"
- **WHEN** the user creates a task in the "New task" dialog, opens it again and creates another, and opens it a third time, each within a minute
- **THEN** the dialog shows a hint about "Keep open" at its top

#### Scenario: Show me in the dialog
- **GIVEN** the keep-open hint is shown in the "New task" dialog
- **WHEN** the user clicks "Show me"
- **THEN** the "Keep open" toggle is highlighted for a moment

#### Scenario: Turning Keep open on closes the hint
- **GIVEN** the keep-open hint is shown in the "New task" dialog
- **WHEN** the user turns "Keep open" on
- **THEN** the card closes and the hint is not shown again

#### Scenario: Slow series
- **WHEN** the user creates a task in the dialog, and opens it again only five minutes later
- **THEN** no hint is shown in that opening

#### Scenario: Dialog closed without a task
- **WHEN** the user creates a task in the dialog, opens it again and closes it without creating one, and opens it a third time
- **THEN** no hint is shown

#### Scenario: Changing a task in between
- **WHEN** the user creates two tasks in the dialog, reopening it in between, then changes a task to "Tomorrow" from its menu and opens the dialog a third time
- **THEN** no hint is shown

#### Scenario: Opened with the key N
- **WHEN** the user creates two tasks in the dialog, reopening it in between, and opens it a third time with the key `N`
- **THEN** the dialog shows the keep-open hint

### Requirement: Pin to favorites hint

The plugin SHALL show a hint about "My favorites" when, among the user's last 12 choices of a list or tag
within 20 minutes, made from the sidebar, the sidebar search or the filter bar of "All", two or three lists or
tags that aren't pinned were each chosen at least three times, together make up at least 60 % of those choices,
and the user switched between them at least four times, while the sidebar offers at least eight lists and tags in
all and at least three times as many as the set. Choices of other lists and tags in between
SHALL be allowed; choices of pinned entries SHALL be left out. The hint SHALL name the lists and tags
(tags with `#`) and say how to pin them. Pinning any list or tag, or having pinned one before, SHALL
count as knowing the feature.

#### Scenario: Switching between a few lists
- **GIVEN** 6 lists and 10 tags, none pinned
- **WHEN** the user chooses `Work`, `Home`, `#errands`, `Work`, `Home`, `Reading`, `#errands`, `Work`, `Home`, `#errands` in the sidebar
- **THEN** a hint says the user often switches between `Work`, `Home` and `#errands` and can pin them to "My favorites"

#### Scenario: Short sidebar
- **GIVEN** 3 lists and 2 tags
- **WHEN** the user switches between `Work` and `Home` ten times
- **THEN** no hint is shown

#### Scenario: Choices spread over many lists
- **GIVEN** 20 lists
- **WHEN** the user chooses 12 different lists one after the other
- **THEN** no hint is shown

#### Scenario: Already pinned
- **GIVEN** the list `Archive` is pinned
- **WHEN** the user switches between `Work` and `Home` many times
- **THEN** no hint is shown

#### Scenario: Tags in the hint
- **GIVEN** a long sidebar
- **WHEN** the user switches between the tags `#work` and `#home` in the sidebar three times
- **THEN** the hint names “#work” and “#home”

#### Scenario: Old choices expire
- **GIVEN** a long sidebar
- **WHEN** the user chooses `Work`, `Home`, `Work`, `Home`, waits 21 minutes, and chooses `Work`, `Home`, `Work`, `Home` again
- **THEN** no hint is shown

### Requirement: Swipe hint

On touch devices, while "Swipe actions" is on, the plugin SHALL show a hint about
swiping when the user has completed three tasks within 10 minutes by tapping their circles on
rows where swipes apply (see mobile "Where swipes apply"). The hint SHALL read "Swipe a task to
the right to complete it, or to the left for its menu." and have no "Show me" button. Completing
or reopening a task by a swipe, or opening a swipe tray, SHALL count as knowing the feature. On
devices with a fine pointer the hint SHALL never be shown.

#### Scenario: Three taps on circles
- **GIVEN** a touch device showing "My day"
- **WHEN** the user completes three tasks by tapping their circles within two minutes
- **THEN** a hint says to swipe a task to the right to complete it, or to the left for its menu

#### Scenario: Taps spread over time
- **GIVEN** a touch device
- **WHEN** the user completes three tasks by tapping their circles, 15 minutes apart each
- **THEN** no hint is shown

#### Scenario: Swiping retires the hint
- **GIVEN** a touch device where the user completed one task by swiping
- **WHEN** the user completes three tasks by tapping their circles within two minutes
- **THEN** no hint is shown

#### Scenario: Swiping closes the shown hint
- **GIVEN** the swipe hint is shown
- **WHEN** the user opens the swipe tray of a row
- **THEN** the hint's card closes

#### Scenario: No swipe hint with a mouse
- **GIVEN** a device with a fine pointer
- **WHEN** the user completes five tasks by clicking their circles
- **THEN** no swipe hint is shown

#### Scenario: Swipes turned off
- **GIVEN** a touch device and "Swipe actions" is off
- **WHEN** the user completes three tasks by tapping their circles within two minutes
- **THEN** no swipe hint is shown

### Requirement: Keys while typing hint

When the user adds a subtask in an "Add subtask" field (see inline-add-row) while "Tab and Shift+Tab indent tasks" is
off on the device, the plugin SHALL show a hint in the Quiet Tasks view that names Alt+→ and Alt+← (one level down or up) and Alt+↑ and Alt+↓ (to
the previous or next task) and says that Tab and Shift+Tab can change the level too, but then no longer move the focus. Its
button "Use Tab and Shift+Tab" SHALL set it to "On", with a notice that says where to change it. Turning the
setting on for the device, here or in the settings, SHALL count as knowing the feature. On touch devices the hint SHALL never be shown.

#### Scenario: Turning Tab on from the hint
- **GIVEN** the user added a subtask in an "Add subtask" field and the hint is shown
- **WHEN** the user clicks "Use Tab and Shift+Tab"
- **THEN** the card closes, the field keeps the focus, the setting is on and a notice names the page "Accessibility"
- **AND** the hint is not shown again, also after a restart

#### Scenario: Tab turned on already
- **GIVEN** "Tab and Shift+Tab indent tasks" is on
- **WHEN** the user adds a subtask in an "Add subtask" field
- **THEN** the hint is not shown

### Requirement: Auto-postpone hint

When the user moves three different overdue tasks to today within ten minutes while "Move overdue tasks to today" is off,
the plugin SHALL show a hint in the Quiet Tasks view that offers to turn the setting on. Moves from the task menu, the detail
drawer, by dragging and with a batch action SHALL count, each task of a batch on its own; only tasks that automatic postponing would move SHALL count
(see "Automatic postponing of overdue tasks" in task-operations), and an undo SHALL start the count over. When the batch
actions hint is due at the same time, this hint SHALL show first.

Its button "Turn on" SHALL turn the setting on and replace the card with its confirmation, which names the setting and the
settings group it is in. As with the toggle in the settings, tasks that are still overdue SHALL move the next time automatic
postponing runs. "Revert" SHALL turn the setting off again and go back to the hint with its buttons, as it was before "Turn on".
Turning the setting off elsewhere SHALL close the confirmation;
"Got it" SHALL only close it. Turning the setting on, here or in the settings, SHALL count as knowing the feature, unless
it is taken back with "Revert"; the setting being on by default SHALL NOT.

#### Scenario: Three overdue tasks moved one by one
- **GIVEN** "Move overdue tasks to today" is off and three tasks are overdue
- **WHEN** the user chooses "Move to today" in the menu of each of them
- **THEN** the hint is shown with the buttons "Turn on", "Don't show again" and "Got it"

#### Scenario: Overdue tasks moved as a batch
- **GIVEN** "Move overdue tasks to today" is off and three overdue tasks are selected in batch mode
- **WHEN** the user clicks "Today" in the batch bar
- **THEN** the hint is shown

#### Scenario: Overdue tasks dragged to today
- **GIVEN** "Move overdue tasks to today" is off
- **WHEN** the user drags three overdue tasks onto today in the timeline
- **THEN** the hint is shown

#### Scenario: Turning it on from the hint
- **GIVEN** the hint is shown
- **WHEN** the user clicks "Turn on"
- **THEN** the setting is on, and the card says in the same place that overdue tasks now move to today and where to turn it off, with the buttons "Revert" and "Got it"
- **WHEN** the user clicks "Got it"
- **THEN** the card closes, the setting stays on and the hint is not shown again, also after a restart

#### Scenario: Reverting it
- **GIVEN** the user clicked "Turn on" in the hint
- **WHEN** the user clicks "Revert"
- **THEN** the setting is off, and the card shows the hint again with "Turn on", "Don't show again" and "Got it"
- **WHEN** the user clicks "Got it"
- **THEN** the card closes, and the hint can be shown again in a later session

#### Scenario: Turned off in the settings while the confirmation is shown
- **GIVEN** the user clicked "Turn on" in the hint
- **WHEN** the user turns off "Move overdue tasks to today" in the settings
- **THEN** the confirmation closes

#### Scenario: Tasks that aren't overdue don't count
- **GIVEN** "Move overdue tasks to today" is off
- **WHEN** the user moves two overdue tasks and one task of tomorrow to today
- **THEN** the hint is not shown

#### Scenario: Moved, undone and moved again
- **GIVEN** "Move overdue tasks to today" is off
- **WHEN** the user moves an overdue task to today and undoes it, three times
- **THEN** the hint is not shown

### Requirement: Card header hint

On devices with a fine pointer, the plugin SHALL show a hint in the Quiet Tasks view about selecting all tasks of a card with
Shift+click or Ctrl+click on its header (see "Enter batch mode from a card header" in task-rows) when the user has selected all tasks of
a card the longer way three times in a session, however far apart. Two ways count, together: "Select all" in a card's menu,
each time; and the checkbox in a card's header after batch mode was turned on, once each time batch mode is turned on.
Deselecting a card, and "Select all" in the menu of a list page's title, which has no such click, SHALL NOT count. The hint
SHALL name Ctrl, or Cmd on macOS, and have no "Show me" button. Selecting a card with a click on its header SHALL count as
knowing the feature. On touch devices the hint SHALL never be shown.

#### Scenario: Batch mode and the header checkbox
- **WHEN** the user turns batch mode on, clicks the checkbox in a card's header and turns batch mode off, three times
- **THEN** a hint says to click the card's header while holding Ctrl or Shift

#### Scenario: Select all from the menu
- **WHEN** the user chooses "Select all" in the menus of three cards
- **THEN** the hint is shown

#### Scenario: Both ways count together
- **GIVEN** the user chose "Select all" in the menus of two cards and turned batch mode off
- **WHEN** the user turns batch mode on and clicks the checkbox in a card's header
- **THEN** the hint is shown

#### Scenario: Several cards in one go
- **WHEN** the user turns batch mode on once and clicks the checkboxes in the headers of three cards
- **THEN** the hint is not shown

#### Scenario: Deselecting doesn't count
- **WHEN** the user chooses "Select all", "Deselect all" and "Select all" in a card's menu
- **THEN** the hint is not shown

#### Scenario: Title of a list's page
- **WHEN** the user chooses "Select all" in the menu of a list page's title three times, deselecting the tasks in between
- **THEN** the hint is not shown

#### Scenario: Clicking a header retires the hint
- **GIVEN** the user once Ctrl+clicked a card's header outside batch mode
- **WHEN** the user chooses "Select all" in the menus of three cards
- **THEN** the hint is not shown

#### Scenario: Touch devices
- **GIVEN** a touch device
- **WHEN** the user chooses "Select all" in the menus of three cards
- **THEN** the hint is not shown
