## Why

On touch devices, completing a task means hitting its small circle, and every other action needs a
500 ms long press and a menu. Phone task apps have taught users to swipe a row instead. After an
action there is also no quick way back on a phone: undo sits two taps away in the header's `⋯` menu.

## What Changes

- **Swipe right to complete.** On touch devices, swiping a task row to the right uncovers a green
  strip with "✓ Complete" ("Reopen" on a completed or failed task). Released past 72 pixels, the
  task is completed as if its circle was tapped; released earlier, the row snaps back.

  ```
  ┌──────────────────────────────┐
  │ ✓ Complete ┃ ○ Buy milk      │
  └──────────────────────────────┘
  ```

- **Swipe left for the menu button.** Swiping a row to the left reveals a tray with a `⋯` button
  that opens the task menu. Nothing happens to the task until the user taps. The tray closes on a
  tap elsewhere, when the board scrolls, or when another row is swiped.

  ```
  ┌──────────────────────────────┐
  │ ○ Buy milk             ┃  ⋯  │
  └──────────────────────────────┘
  ```

  More buttons in the tray ("Tomorrow", "Date…", "Delete") are recorded as the deferred change
  `swipe-tray-actions`.
- **Only clear sideways movement counts.** After 10 pixels the gesture is a swipe only if it moved
  1.5 times further sideways than vertically (the rule of the drawers); otherwise the board scrolls
  as today. Touches that start within 24 pixels of the left or right edge of the screen never
  start a swipe: they belong to Obsidian's sidebars and the system's back gesture.
- **Where swipes work.** With a coarse pointer (phones and tablets), in the Quiet Tasks view, on task
  rows and subtask rows; a swipe acts on the row under the finger. Not in batch mode, not on
  boards that scroll sideways (the columns of "All" and "My week" in the wide layout), not on
  calendar entries of "My month" or tasks on a timeline, not in the today panel.
- **Undo notice on touch devices.** After an undoable action on tasks made from a row, the task
  menu or the batch bar (complete, fail, reopen, reschedule, move, shelve, delete), a notice names
  the action and has an "Undo" button for 6 seconds.
- **Setting.** Settings → General → "Swipe actions on task rows", on by default.
- **Hint.** A usage hint teaches the swipe to users who keep tapping circles on a touch device.
- **Reduced motion.** The row still follows the finger; it snaps back or away without animation.

The long press keeps opening the task menu, and dragging stays off on touch devices.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile`: new requirements "Swipe to complete", "Swipe tray", "Where swipes apply" and "Swipe
  recognition".
- `task-operations`: new requirement "Undo notice on touch devices".
- `settings`: "General settings" gains the toggle.
- `usage-hints`: new requirement "Swipe hint".

## Impact

- Requirements: adds `mobile#Swipe to complete`, `mobile#Swipe tray`, `mobile#Where swipes apply`,
  `mobile#Swipe recognition`, `task-operations#Undo notice on touch devices` and
  `usage-hints#Swipe hint`; modifies [[openspec:settings#General settings]]. Unchanged but relied
  on: [[openspec:mobile#Touch gestures]] (drawer swipes, long press, no dragging),
  [[openspec:task-rows#Task menu]], [[openspec:task-rows#Row actions]],
  [[openspec:task-rows#Batch mode]], [[openspec:task-operations#Completing, failing and reopening]],
  [[openspec:task-operations#Undo]], [[openspec:usage-hints#Hint card]].
- lat.md: [[view#Phone layout]], [[view#Task row]], [[view#Menu button]].
- Constraints: [[constraints#Touch devices and small screens]] binds the whole change;
  [[constraints#Obsidian notices are short-lived]] binds the undo notice (a notice has no buttons
  of its own and disappears). A new constraint is needed for Obsidian Mobile's own sidebar swipe.
- Decisions: [[decisions#Menu button for every context menu]] (an invisible gesture needs a visible
  way in: the tray's `⋯` and the hint), [[decisions#Cheap setup per task row]] (no listeners or
  tray elements per row), [[decisions#Two-row task rows by row width]] (the strip and tray must
  fit two-row rows), [[decisions#Saving indicator as an Obsidian notice]] (precedent for notices).
- Code: `src/view/mobile.ts` (gesture), `src/view/task/TaskRow.svelte` and `src/view/task/row.ts`
  (long press, menu), the boards' containers, `src/styles/_tasks.scss`, `src/settings.ts`,
  `src/settings-view.ts`, the hint definitions, translations.
- Verification: the gesture can be driven with synthetic touch events in the UI tests and in
  Obsidian for Linux with a coarse pointer emulated. Whether a row swipe fights Obsidian Mobile's
  sidebar swipe, haptics and the feel of the gesture need a device: the tasks start with a test
  build for Android. iOS stays unverified.
