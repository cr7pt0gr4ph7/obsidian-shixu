## 1. Hint core

- [x] 1.1 Add `src/hints/events.ts`: `HintEventMap`, `HintEvents.trigger` (stamps the time, never
      throws into the caller). Verify: unit test that a failing listener doesn't reach the caller.
- [x] 1.2 Add `src/hints/detectors.ts` with `once`, `streak`, `sequence` and `frequentSet`.
      Verify: unit tests with a fake clock for each detector's matching, breaking and timing rules.
- [x] 1.3 Add `src/hints/manager.ts`: definitions, per-session detector instances, saved state
      (`disabled`, `shownCount`, `lastShown`), derived statuses, due hints, hosts and pacing.
      Verify: unit tests for "Hint statuses", "Hint pacing" and "Known features retire hints".
- [x] 1.4 Add `hints: { enabled, state }` to the settings with defaults and normalizing of saved
      values; create `plugin.hints` in `src/main.ts` and send `favorites.loaded` after loading.

## 2. Events at the call sites

- [x] 2.1 `task.changed` from the task menu, the drawer, drag and drop, swipe gestures, keys and the
      circle, with the right `via`. Verify: a test per call site.
- [x] 2.2 `batch.entered` and `batch.action` from the batch bar, the batch menu and Shift+click.
- [x] 2.3 `newTask.opened`, `newTask.created`, `newTask.closed` and `newTask.keepOpenToggled` from
      `AddTask.svelte`.
- [x] 2.4 `nav.selected` from the sidebar lists and tags, "My favorites", the sidebar search and the
      filter bar of "All", with `available`; `favorites.pinned` from the pin button and menus.

## 3. Hints and display

- [x] 3.1 `HintCard.svelte`, the view host (bottom right, full width on phones) and the dialog host
      in `AddTask.svelte`; "Show me" pulses `data-hint-target` elements. Verify: component tests for
      "Hint card".
- [x] 3.2 Definitions of `batch-actions`, `new-task-keep-open` and `pin-favorites`, with
      `data-hint-target` on the "Batch" button, the `⋯` menu button and the "Keep open" toggle.
      Verify: tests for "Batch actions hint", "Keep open hint" and "Pin to favorites hint".
- [x] 3.3 "Show usage hints" with "Reset hints" and its confirmation at the end of "General".
      Verify: tests for "Usage hint settings".
- [x] 3.4 English and Chinese texts and styles. Verify: `test/i18n.test.ts` passes.
- [x] 3.5 Try the three hints in real Obsidian (`docs/agents/testing-in-obsidian.md`) and tune the
      thresholds if they feel too eager or too shy.

## 4. Traceability and docs

- [x] 4.1 Annotate the code implementing each requirement of `usage-hints` and
      [[openspec:settings#Usage hint settings]] with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`, and the tests proving each
      scenario with `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`.
- [x] 4.2 Record the design's decisions in `lat.md/decisions.md` and its constraints as
      `Constraint` sections, with typed edges (`motivated_by`, `constrains`); add a section on usage
      hints with the event catalog to `lat.md/view.md` and list `usage-hints` in its `openspec:`
      frontmatter; mention the new setting in `lat.md/settings.md` and the module in
      `lat.md/architecture.md`.
- [x] 4.3 Run `tg check`, `tg ontology check` and `tg trace usage-hints --gaps` and close every gap.
