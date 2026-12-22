## Context

On touch devices rows are not draggable ([[openspec:task-rows#Dragging tasks]]), a 500 ms long
press opens the task menu and cancels when the finger moves 10 pixels
(`src/view/task/TaskRow.svelte`), and the plugin's two drawers close on a swipe of 65 pixels
(`bindDrawerSwipeClose` in `src/view/mobile.ts`). A horizontal swipe on a row is free.

Constraints the design must respect:

- [[constraints#Touch devices and small screens]]: no hover, windows under 400 pixels wide, HTML
  drag and drop does not work with touch.
- [[constraints#Obsidian notices are short-lived]]: a `Notice` has no buttons of its own, sits at
  a fixed place and disappears after a timeout.
- New, to be recorded as a `Constraint` once confirmed on a device: **Obsidian Mobile's sidebar
  swipe.** Obsidian Mobile opens its left and right sidebars on a horizontal swipe, and the system
  uses swipes from the screen edges to go back. The comments in `src/styles/_sidebar.scss` and
  `_toolbar.scss` suggest Obsidian leaves swipes inside sideways-scrolling elements alone; nothing
  in the repository says what it does with other swipes. It constrains `mobile#Swipe recognition`
  and `mobile#Where swipes apply`.
- Reduced motion: users who ask the system for less motion get no sliding animations.

## Goals / Non-Goals

**Goals:**

- Complete a task with one swipe; reach its menu without a long press.
- A swipe never competes with vertical scrolling, the long press, the plugin's drawers, sideways
  scrolling boards or Obsidian's sidebars.
- A quick way back after an action on a touch device.

**Non-Goals:**

- Action buttons in the tray: the deferred change `swipe-tray-actions`.
- A bottom bar on phones: the deferred change `phone-bottom-bar`.
- A long swipe with a second action (in progress, completion note).
- Choosing the swipe actions in the settings; dragging rows on touch devices.

## Decisions

### Swipes follow the pointer, not the width

Swipes are on when the primary pointer is coarse, whatever the window's width.

It is the test that already turns dragging off (`isCoarsePointer()` in `src/view/mobile.ts`, used
by `src/view/task/dragDrop.ts`), so a row is either draggable or swipeable, never both. Tablets
in the wide layout get swipes; a narrow desktop window does not.

- Rejected: by width (the phone layout below 760 pixels). A narrow desktop window would get a
  gesture a mouse cannot make comfortably and that fights dragging; tablets would get nothing.
- motivated_by: [[constraints#Touch devices and small screens]].

### One gesture recognizer per board

The view listens for touches once on the board, finds the row under the finger, and builds the
strip or tray only when a swipe starts.

Rows are mounted by the hundred, and per-row listeners were a measurable part of rendering
(see the comment on `listeners` in `src/view/task/dragDrop.ts`). Rows get `touch-action: pan-y`
in CSS so the browser keeps vertical scrolling and hands sideways movement to the view. The long
press keeps its per-row timer; it already cancels at 10 pixels, the distance at which a swipe is
recognized, so the two cannot both fire.

- Rejected: listeners and a hidden tray in every row. Simple, but paid for by every row on every
  board, on desktop too.
- motivated_by: [[decisions#Cheap setup per task row]].

### A swipe is decided at 10 pixels by its direction

After 10 pixels of movement the gesture becomes a swipe if the horizontal distance is more than
1.5 times the vertical; otherwise it is left to scrolling for good.

The ratio is the one of the drawers' swipe ([[openspec:mobile#Touch gestures]]), so "clearly
sideways" means the same everywhere. Deciding once keeps a scroll from turning into a swipe
halfway.

### Right completes at once, left only reveals

A right swipe past 72 pixels completes or reopens the task; a left swipe reveals a tray and
changes nothing.

Completing is the most frequent action, is shown under the finger before it happens, and is
undone with one tap. Everything else stays behind a tap, so a stray swipe cannot reschedule or
delete.

- Rejected: a left swipe that reschedules to tomorrow at once. Faster, but one action only, and
  safe only as long as the undo notice is seen.
- Rejected: complete by a long swipe only. Safer, but slow for the most common action.

### The tray holds the menu button

The tray's only button is `⋯`, which opens the task menu.

Phones hide the row's `⋯` button because a tap would leave a sticky hover, which made the long
press the only way to the menu. The tray gives the menu a visible button again. Action buttons
come with `swipe-tray-actions`; every one of them will also be in the menu.

- motivated_by: [[decisions#Menu button for every context menu]].

### Edge guard and keeping swipes from Obsidian

A touch that starts within 24 pixels of the left or right edge of the screen never starts a row
swipe. Once a row swipe is recognized, the view keeps the touch events from reaching Obsidian.

The edges belong to the system's back gesture and, as far as known, to Obsidian's sidebars. This
decision rests on an unconfirmed constraint: the first task is a test build for Android. If
Obsidian opens a sidebar despite the guard, the fallback is to let a right swipe complete only
when it starts in the left half of the row, or to drop the right swipe and keep the tray.

- motivated_by: the new constraint "Obsidian Mobile's sidebar swipe".

### Swipes are off where the board scrolls sideways

Rows inside a container that scrolls horizontally, calendar entries, tasks on a timeline and the
today panel get no swipe.

A sideways drag there scrolls the board or moves a block, and in the today panel it closes
Obsidian's sidebar drawer on phones. The long press works everywhere.

- Rejected: swipe when the board is at its scroll end. Unpredictable: the same movement does two
  things depending on the scroll position.

### Undo notice is an Obsidian notice with a button

On touch devices the notice after an action is an Obsidian `Notice` to which the plugin adds an
"Undo" button, shown for 6 seconds.

A notice has no buttons of its own, but its element can take one; it is where users already look
for the plugin's messages ([[decisions#Saving indicator as an Obsidian notice]]). One helper is
called by the row's circle, the swipe, the task menu and the batch bar. Tapping "Undo" calls the
view's undo, which already names the undone step. The button undoes the latest step, so a newer
notice replaces an older one.

- Rejected: a bar of the plugin's own at the bottom of the view. Under the thumb, but the hint
  card and the batch bar already use that place on phones, and Obsidian's bar sits below.
- Rejected: the notice on desktop too. Ctrl/Cmd+Z and the header's "Undo" button are at hand
  there; the user chose touch devices only.
- motivated_by: [[constraints#Obsidian notices are short-lived]],
  [[constraints#Touch devices and small screens]].

### The hint follows taps on circles

The swipe is taught by a usage hint shown after the user completed three tasks with the circle on
a touch device, and retired by the first swipe.

A swipe is invisible, and a first-run tour is a separate change. The hint machinery exists
([[decisions#Features report events, hints interpret them]]): the row reports "completed by
circle" and "swiped".

## Risks / Trade-offs

- Obsidian Mobile may still open a sidebar on a row swipe → test build first; fallbacks above.
- iOS cannot be tested here or by the user → the setting turns swipes off; say so in the release
  notes.
- A swipe that starts on a tag chip, link or the circle → it is a swipe once recognized, and the
  tap that would have followed is swallowed.
- Six seconds may be short for the undo notice → undo stays in the header's `⋯` menu.
- With only `⋯` in the tray, a left swipe is a second way to the same menu as the long press →
  accepted by the user as a first step.

## Open Questions

- What exactly Obsidian Mobile does with horizontal swipes outside sideways-scrolling elements
  (answered by the Android test build).
- Whether the today panel can get swipes once the conflict with Obsidian's drawer is understood.
