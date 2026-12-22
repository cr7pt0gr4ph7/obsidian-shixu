The groups are steps that can be merged one by one. Groups 1 to 3 give a usable screen; group 4
adds the hints and settings.

## 1. Order of suggestions

- [ ] 1.1 Pure module for the candidates of a day: today's open top-level tasks, deadlines up to
      today, without shelved, day-off, blocked, waiting and out-of-context tasks. Verify: unit tests
      for what-now "Candidate tasks", with a fixed "now".
- [ ] 1.2 The order of suggestions as a comparator built from the eleven rules, with both values of
      the manual order setting. Verify: one test per scenario of what-now "Suggested task".
- [ ] 1.3 The reasons of a task and the why line, at most three, in both languages. Verify:
      what-now "Why line".
- [ ] 1.4 Annotate the module with `@tg: implements:: [[openspec:what-now#Candidate tasks]]`,
      `[[openspec:what-now#Suggested task]]` and `[[openspec:what-now#Why line]]`, and each test
      with `@tg: verifies::` for its scenario.

## 2. The screen

- [ ] 2.1 `WhatNow.svelte` as a layer of `ShixuApp.svelte` with its state in `ShixuViewContext`:
      title, why line, time, note, subtasks with "Next step", the buttons and "Close". Verify:
      component tests for what-now "What now screen" and "Subtasks on the screen".
- [ ] 2.2 "Done" with the "Done. Another?" step and "Undo". Verify: what-now "Done", with a
      repeating task and a focused task.
- [ ] 2.3 "Open" with the drawer above the screen, the `⋯` task menu, and re-picking when the task
      stops being a candidate. Verify: what-now "Opening the task from the screen".
- [ ] 2.4 Opening: header button with its collapse step, the key `W`, the command `open-what-now`.
      Measure the header's breakpoints again. Verify: what-now "Opening What now", the modified
      main-view "Header", "Header stays on one line" and "Keyboard shortcuts", commands "Commands
      and their ids".
- [ ] 2.5 Keys on the screen and the two new Escape levels in `src/view/keyboard.ts`, ignored
      during a composition; tooltips with the keys and the user's hotkey. Verify: what-now "Keys on
      the screen" and "Leaving the screen", main-view "Escape key" and "Shortcuts in tooltips".
- [ ] 2.6 "Start focus" and the running time on the screen, with only the time ticking. Verify:
      what-now "Focus from the screen".
- [ ] 2.7 Phone layout: "‹ Back", buttons above the mobile toolbar, long press for the task menu,
      "What now?" first in the `⋯` menu. Verify: what-now "What now on phones" and mobile "Mobile
      overflow menu" at 400 pixels width.
- [ ] 2.8 Annotate the components and handlers with `@tg: implements::` for each requirement of
      group 2, and the tests with `@tg: verifies::` for their scenarios.

## 3. Skips and empty states

- [ ] 3.1 "Not now" and "Later today": skips with day and end time in the settings, found by block
      id or content, dropped at day rollover, loaded again when `data.json` changes outside the
      plugin. Verify: what-now "Not now", "Later today" and "Skips are remembered", with a fake
      clock and a restart of the store.
- [ ] 3.2 Empty states in their order of precedence, with "Start over", "Any length" and "All
      contexts". Verify: what-now "Nothing to suggest".
- [ ] 3.3 "Pull something from Unscheduled" with "Do today". Verify: what-now "Suggestions from
      Unscheduled".
- [ ] 3.4 Annotate code and tests for the requirements and scenarios of group 3.

## 4. Hints and settings

- [ ] 4.1 Task length from the remaining estimate or the duration tags; the three time chips;
      "Fits …" in the why line. Verify: what-now "Time hint".
- [ ] 4.2 Context chips bound to the sidebar's choice. Verify: what-now "Context chips".
- [ ] 4.3 Settings group "What now?" as setting definitions: the manual order choice and the
      duration tags as a `list`, with initial values and validation. Verify: settings "What now
      settings" in Obsidian 1.13 and with the compatibility renderer.
- [ ] 4.4 Annotate code and tests for the requirements and scenarios of group 4.

## 5. Documentation and checks

- [ ] 5.1 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with their
      options and `motivated_by` edges: "What now as a layer of the view", "Suggestions ordered by
      rules, not scores", "Manual order as a setting", "Skips saved with the settings", "Skipped
      tasks found by content", "Skipping never changes the task", "Top-level tasks with a next
      step", "Length from the estimate, then from duration tags", "Context chips are the sidebar's
      choice", "A pause after Done". Name skips in "Plain Markdown as the only data store".
- [ ] 5.2 Add `constrains` edges from the existing constraints to the new requirements:
      "Obsidian keymap runs first" and "Input method editors" to
      `[[openspec:what-now#Keys on the screen]]`, "Touch devices and small screens" to
      `[[openspec:what-now#What now on phones]]`, "Plugin settings sync as one file" to
      `[[openspec:what-now#Skips are remembered]]`, each `{strength: must}`.
- [ ] 5.3 Add a "What now" section to `lat.md/view.md` with `defines` edges to the `what-now`
      requirements and list `what-now` in the file's `openspec:` frontmatter; add "Skip" and
      "Duration tag" to `data-model.md` and the settings group to `settings.md`; update "Header",
      "Keyboard", "Phone layout", "Commands" and "Sort mode".
- [ ] 5.4 Describe "What now?" in the README and both locale files; check it in real Obsidian
      (keys against Obsidian's keymap, the header at its breakpoints, the phone layout).
- [ ] 5.5 Run `tg check`, `tg ontology check` and `tg trace what-now --gaps` and close every gap
      they report.
