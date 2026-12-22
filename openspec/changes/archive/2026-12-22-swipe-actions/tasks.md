## 1. Test build for Android

The full build was implemented instead of a minimal one; 1.2, 1.3 and 8.4 wait for a check on an Android device. The constraint is recorded as unconfirmed.

- [x] 1.1 Build a minimal version: a right swipe on a task row moves the row and completes at 72
      pixels, with the 24 pixel edge guard and the touch events kept from Obsidian; no tray, no
      notice, no setting.
- [ ] 1.2 Give the user the build (`main.js`, `manifest.json`, `styles.css`) and what to try on an
      Android phone: swipe a row right and left from the middle and from near both edges, with
      Obsidian's sidebars closed and open, in "My day" and "All"; scroll vertically over rows;
      long-press a row; swipe the plugin's two drawers closed; the system's back gesture.
- [ ] 1.3 Stop and report. Record what Obsidian Mobile does with horizontal swipes as the
      `Constraint` "Obsidian Mobile's sidebar swipe" in `lat.md/constraints.md`, with
      `constrains` edges to `mobile#Swipe recognition` and `mobile#Where swipes apply`; change the
      design's edge guard decision if the result calls for it.

## 2. Gesture and swipe to complete

- [x] 2.1 Add the swipe recognizer to `src/view/mobile.ts`: one set of touch listeners per board,
      the row found from the touch target, the 10 pixel and 1.5 ratio rule, the edge guard, one
      decision per touch. Keep the thresholds as named constants next to the drawers' 65 pixels.
- [x] 2.2 Attach it to the boards' containers only while `isCoarsePointer()` and the setting are
      true; skip batch mode, in-place title editing, rows inside a container that scrolls
      sideways, month entries, timeline tasks and the today panel.
- [x] 2.3 Rows: `touch-action: pan-y` on touch devices; the strip with "Complete" / "Reopen" built
      when a swipe starts and removed after it; solid green and a brief vibration at 72 pixels;
      release acts through the same function as the circle.
- [x] 2.4 Cancel the long press of `src/view/task/TaskRow.svelte` when a swipe is recognized and
      swallow the click that follows a swipe.
- [x] 2.5 Reduced motion: no transition for moving back or away.

## 3. Swipe tray

- [x] 3.1 Left swipe: tray with `⋯` at the row's right end, built on reveal; open past 40 pixels;
      fits one-row and two-row rows and subtask rows.
- [x] 3.2 `⋯` opens the task menu with `openTaskMenu` (`src/view/task/row.ts`) and closes the tray.
- [x] 3.3 Close the tray on a tap elsewhere or on the row, on scroll, on a swipe on another row, on
      a swipe back, when batch mode starts and when the row is removed.

## 4. Undo notice

- [x] 4.1 Add a helper that shows an Obsidian `Notice` with the step's label and an "Undo" button
      for 6 seconds on touch devices, replaces the previous one, and calls the view's `doUndo`
      (`src/view/context.svelte.ts`).
- [x] 4.2 Call it after complete, fail, reopen, reschedule, move to list, shelve, unshelve and
      delete from the circle, the swipe, the task menu and the batch bar, only when an undo step
      was made.

## 5. Setting, hint and translations

- [x] 5.1 Add the setting (on by default, also for saved settings without it) to `src/settings.ts`
      and the toggle with its description to "General" in `src/settings-view.ts`, before "Show
      usage hints"; an open view follows the change.
- [x] 5.2 Add the events "completed by circle" and "swiped" to `src/hints/events.ts`, and the
      swipe hint with its detector and retiring actions to `src/hints/definitions.ts` and
      `src/hints/detectors.ts`.
- [x] 5.3 Add the English and Chinese texts: "Complete", "Reopen", the notice and "Undo", the
      setting's name and description, the hint.

## 6. Annotations

- [x] 6.1 Annotate the code with `@tg: implements::` for
      `[[openspec:mobile#Swipe to complete]]`, `[[openspec:mobile#Swipe tray]]`,
      `[[openspec:mobile#Swipe recognition]]`, `[[openspec:mobile#Where swipes apply]]`,
      `[[openspec:task-operations#Undo notice on touch devices]]`,
      `[[openspec:settings#General settings]]` and `[[openspec:usage-hints#Swipe hint]]`, with
      `{confidence: partial}` where a requirement is spread over several places.
- [x] 6.2 Annotate each test with `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`
      directly above the test call, one test per scenario.

## 7. lat.md

- [x] 7.1 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with their
      rejected options and typed edges: "Swipes follow the pointer, not the width", "One gesture
      recognizer per board", "Right completes at once, left only reveals", "The tray holds the menu
      button", "Edge guard and keeping swipes from Obsidian", "Swipes are off where the board
      scrolls sideways", "Undo notice is an Obsidian notice with a button", "The hint follows taps
      on circles" (`motivated_by` the constraints and decisions the design names).
- [x] 7.2 Add `constrains` edges from [[constraints#Touch devices and small screens]] to the four
      new `mobile` requirements and from [[constraints#Obsidian notices are short-lived]] to
      `task-operations#Undo notice on touch devices`.
- [x] 7.3 Update [[view#Phone layout]] (swipes, the tray, the undo notice; `defines` edges to the
      new requirements), [[view#Task row]], [[view#Menu button]] (the tray's `⋯` on touch
      devices), [[view#Usage hints]] and the undo section of `lat.md/task-lifecycle.md`. The files'
      `openspec:` frontmatter already lists `mobile`, `task-operations`, `settings` and
      `usage-hints`; add any that is missing.

## 8. Tests

- [x] 8.1 Add a touch helper to `test/ui/harness.ts` (touchstart, a series of touchmove, touchend
      at given points, with a coarse pointer) and tests per scenario in `test/ui/mobile.test.ts`,
      `test/ui/task-operations.test.ts`, `test/ui/settings.test.ts` and
      `test/ui/usage-hints.test.ts`.
- [x] 8.2 Unit tests for the recognizer's decisions (direction, edge guard, thresholds).
- [x] 8.3 Check in Obsidian for Linux (`docs/agents/testing-in-obsidian.md`) with touch emulated
      over the debugging protocol: a phone-width and a tablet-width window, both layouts of "All",
      "My day", "My month", batch mode, the tray over one-row and two-row rows, the notice.
- [ ] 8.4 Give the user the full build for a second check on Android. iOS stays unverified; say so
      in the report.

## 9. Checks

- [x] 9.1 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace mobile --gaps`, `tg trace task-operations --gaps`, `tg trace settings --gaps` and
      `tg trace usage-hints --gaps`, and close every gap they report.
