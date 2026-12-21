# usage-hints Specification

## Purpose

Short, dismissible tips that point users to faster ways of doing what they already do, shown when their recent actions suggest a feature would help and retired once they use it.

## Requirements

### Requirement: Hint card

The plugin SHALL show a usage hint as a card that doesn't block the view or dialog it is in: a
lightbulb icon, the hint text after a bold "Tip:", a close button and the buttons "Got it" and "Don't show again", and
"Show me" when the hint is about a button. "Got it" and the close button SHALL close the card.
"Don't show again" SHALL close it and keep the hint from ever showing again (until "Reset hints").
"Show me" SHALL briefly highlight the button the hint is about and keep the card open. A card SHALL
stay until it is closed, until its view or dialog closes, or until the user uses the feature it is
about. Hints about the Shixu view SHALL show in the view, at its bottom right on desktop and along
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

#### Scenario: Using the feature closes the card
- **GIVEN** the batch actions hint is shown
- **WHEN** the user turns batch mode on and moves two tasks to tomorrow at once
- **THEN** the card closes

#### Scenario: Card doesn't block the view
- **GIVEN** a hint is shown in the view
- **WHEN** the user clicks a task row
- **THEN** the task is opened as without the card, and the card stays

#### Scenario: Bold tip prefix
- **GIVEN** the interface is in English or Chinese
- **WHEN** a hint is shown
- **THEN** its text starts with "Tip:" or "提示：" in bold, followed by the hint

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
SHALL be forgotten when the session ends. While "Show usage hints" is off, no hint SHALL be shown.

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
- **GIVEN** "Show usage hints" is off
- **WHEN** the user changes three tasks to "Tomorrow" one after the other
- **THEN** no hint is shown

### Requirement: Known features retire hints

Each hint SHALL name the actions that show its feature is known. When the user does one of them,
the hint SHALL be disabled by the system for good (until "Reset hints"), whether it was shown or not,
also while "Show usage hints" is off, and an open card of that hint SHALL close.

#### Scenario: Batch user never sees the batch hint
- **GIVEN** the user once completed two tasks at once in batch mode
- **WHEN** the user later changes three tasks to "Tomorrow" one after the other
- **THEN** the batch actions hint is not shown

#### Scenario: Known while hints are off
- **GIVEN** "Show usage hints" is off and the user turns on "Keep open" in the "New task" dialog
- **WHEN** the user turns "Show usage hints" on and creates tasks in the dialog, reopening it each time
- **THEN** the keep-open hint is not shown

### Requirement: Batch actions hint

The plugin SHALL show a hint about batch mode when the user makes the same change to three different
tasks one after the other, one task at a time, with at most one minute between two of them. A change
counts when batch mode offers it: completing or failing a task other than with its circle,
rescheduling to "Today" or "Tomorrow", moving to a list (from the menu or by dragging), deleting,
shelving and unshelving; it is the same change when the action and its target (the list, the day)
are equal. Other actions in between, such as opening tasks or switching lists, SHALL NOT interrupt
the series; a different change, or entering batch mode, SHALL. The hint SHALL name the change and say how to apply
it to several tasks at once ("Batch" in the header; on phones "Batch edit" in the `⋯` menu). Using a
batch action on two or more tasks SHALL count as knowing the feature.

#### Scenario: Three reschedules in a row
- **GIVEN** the user never used a batch action
- **WHEN** the user chooses "Tomorrow" in the menus of three different tasks, one after the other
- **THEN** a hint says that "Tomorrow" can be applied to several tasks at once with "Batch"

#### Scenario: Moves by dragging
- **WHEN** the user drags three tasks onto the list `Work` in the sidebar, one after the other
- **THEN** the batch actions hint is shown, naming "Move to Work"

#### Scenario: Different changes don't count
- **WHEN** the user moves one task to `Work`, one to `Home` and one to `Work`
- **THEN** no hint is shown

#### Scenario: Checking circles doesn't count
- **WHEN** the user completes three tasks by clicking their circles
- **THEN** no hint is shown

#### Scenario: Same task three times
- **WHEN** the user changes the same task to "Today", undoes it, and does so three times
- **THEN** no hint is shown

#### Scenario: Pause breaks the series
- **WHEN** the user changes two tasks to "Tomorrow", waits two minutes and changes a third
- **THEN** no hint is shown

#### Scenario: Unrelated actions in between
- **WHEN** the user changes a task to "Tomorrow", opens another list, changes a second task to "Tomorrow", opens a task in the drawer and closes it, and changes a third task to "Tomorrow"
- **THEN** the batch actions hint is shown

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
