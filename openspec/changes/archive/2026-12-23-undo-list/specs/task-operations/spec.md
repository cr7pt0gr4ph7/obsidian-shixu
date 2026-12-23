## ADDED Requirements

### Requirement: List of recent actions at the Undo button

Resting a mouse or pen on the header's "Undo" button, long-pressing it on a touch device or pressing ↓ while it has the
focus SHALL open a list below it with the last actions that can be undone, newest first and at most five, each named
like the "Undone: …" notice names it. Choosing an action SHALL undo it and every action above it in the list, newest first,
because an action can only be undone after the ones made after it; the actions that would be undone SHALL be highlighted
and the list's heading SHALL state their number. One notice SHALL name the undone action, or the number of actions if
there were several. If one of them cannot be undone, the notice of "Undo" SHALL say so and it and the older ones SHALL stay
to be undone. Below the actions, "Undo other actions in Activity" SHALL open the section "Activity"
(see activity-log "Reverting a logged change"); in "Activity" itself it SHALL be left out.

A click on the button SHALL undo the last action as before, and the open list SHALL follow what can still be undone. A long
press SHALL NOT undo anything by itself. The list SHALL close after a choice, on Escape (which then does nothing else), on a
click or tap elsewhere, when nothing is left to undo and, unless it has the focus, shortly after the pointer left it and the
button. In the list, ↑ and ↓ SHALL move between its entries and Enter SHALL choose one.

#### Scenario: Hover
- **GIVEN** the user completed `a`, `b` and `c`, in this order
- **WHEN** the user rests the mouse on "Undo"
- **THEN** a list shows `Complete "c"`, `Complete "b"`, `Complete "a"` and "Undo other actions in Activity"

#### Scenario: At most five actions
- **GIVEN** the user made seven task changes
- **WHEN** the user rests the mouse on "Undo"
- **THEN** the list shows the last five

#### Scenario: Undo several actions
- **GIVEN** the user completed `a`, `b` and `c`, and the list is open
- **WHEN** the user points at `Complete "b"`
- **THEN** `Complete "c"` and `Complete "b"` are highlighted, and the heading reads "Undo the last 2 actions"
- **WHEN** the user clicks it
- **THEN** `b` and `c` are open again, `a` stays completed, the notice reads "Undid 2 actions" and the list is closed

#### Scenario: Long press
- **GIVEN** the user completed `a` on a tablet
- **WHEN** the user long-presses "Undo"
- **THEN** the list opens, and `a` stays completed

#### Scenario: Tap on a touch device
- **GIVEN** the user completed `a` on a tablet
- **WHEN** the user taps "Undo"
- **THEN** `a` is open again and no list opens

#### Scenario: Pointer leaves
- **GIVEN** the list was opened by hovering
- **WHEN** the pointer moves from the button into the list
- **THEN** the list stays open
- **WHEN** the pointer leaves the list
- **THEN** the list closes

#### Scenario: Keyboard
- **GIVEN** the user completed `a` and `b`, and "Undo" has the focus
- **WHEN** the user presses ↓
- **THEN** the list opens with the focus on `Complete "b"`
- **WHEN** the user presses Escape
- **THEN** the list closes, "Undo" has the focus and nothing else changes

#### Scenario: Open Activity
- **WHEN** the user clicks "Undo other actions in Activity" in the list
- **THEN** the section "Activity" is shown and nothing is undone

#### Scenario: One of the actions cannot be undone
- **GIVEN** the user completed `a` in `Home`, then `b` in `Work`, and `Home.md` cannot be written
- **WHEN** the user chooses `Complete "a"` in the list
- **THEN** `b` is open again, a notice says that `complete "a"` couldn't be undone, and it stays the next one to undo
