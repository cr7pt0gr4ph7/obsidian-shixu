## 1. Layout switch and read-only timeline

- [x] 1.1 Add the settings `dayLayout` and `weekLayout` (`"list"` | `"board"`, default `"list"`)
      to `src/settings.ts`, with `ctx.planLayout()` for the shown board. Verify: a settings test
      loads data without them and gets `"list"`; a test for "Planning board layouts survive a
      restart".
- [x] 1.2 Show the layout switch in the header of "My day" and "My week" (same labels, icon and
      tooltip as in "All"), hide "Batch" and "Groups" in their board layout and end batch mode on
      switching. Build on pull request 36's header. Verify: tests in `test/view/Header.test.ts` for
      the scenarios of main-view "Header" and "Batch mode ends".
- [x] 1.3 Extract the placement of a day's tasks into untimed tasks and hours (clamped to 07:00 and
      23:00, sorted by time) into a helper in `src/view/boards/` and use it in
      `ScheduleBoard.svelte`. Verify: the existing Schedule tests pass unchanged, plus unit tests of
      the helper.
- [x] 1.4 Add `TimelineBoard.svelte`: the grid with hour labels, day headings (label, open count,
      `+`), the "All day" strip with chips, events in their hours, today's column marked, shelved
      tasks left out, filters applied; render it from `DayBoard.svelte` and `WeekBoard.svelte` in
      the board layout, followed by `ShelfCard` and "Matches in other views". Verify: component
      tests for "Timeline columns", "Timeline hours", "All-day strip" (without "+n more") and the
      first scenario of "Shelf in the board layout".
- [x] 1.5 Current-time line in today's column, kept current by the view's minute timer, and
      scrolling to today's column and the current hour on opening. Verify: tests for "Current time
      in the timeline".
- [x] 1.6 Clicks: empty hour, empty strip, chip and event (drawer), circle, `↑`/`↓` order through
      `reportBoardTasks`. Verify: tests for the scenarios of "Timeline clicks".
- [x] 1.7 Styles in `src/styles/`: sticky hour labels and headings, `minmax(120px, 1fr)` columns,
      sideways scrolling, light and dark theme. Verify: in Chromium at 1200 and 400 pixels, the
      scenarios of "Timeline in narrow panes".
- [x] 1.8 Add the English and Chinese texts ("All day", "+{n} more", "Show less", "Board layout",
      "List layout"). Verify: the locale tests pass.

## 2. Dragging

- [x] 2.1 Add a `TaskStore` operation for a drop on a day with an optional hour and the
      dragged-from day: date, time (minutes kept within the same hour, removed on the strip), range
      shift of multi-day tasks, postponed count, unshelving, one undo step, no write when nothing
      changes. Verify: store tests for every scenario of "Timeline drops" and "Dropping a multi-day
      task in the timeline", and for "Drop from the shelf".
- [x] 2.2 Make chips and events draggable with the dragged-from day in the drag data, and hours and
      strip cells drop targets with a highlight and the notices. Verify: component tests that a drop
      calls the operation with the right day, hour and source day; no drag attachment on a coarse
      pointer.

## 3. Bars, strip limit and phones

- [x] 3.1 Multi-day bars in the strip, with the continuation marks at the edges; draggable like
      chips. Verify: tests for "Multi-day bars" and "Multi-day task moves as a whole".
- [x] 3.2 Three chips per day with "+n more" and "Show less", all chips with one column. Verify:
      tests for "More than three" and "One column shows all".
- [x] 3.3 Task menu on chips, bars and events (right-click, long-press, `⋯` on hover or focus),
      with "Move to shelf". Verify: tests for "Task menu in the timeline" and "Shelve from a chip".
- [x] 3.4 "Board layout" / "List layout" in the `⋯` menu of "My day" and "My week", without batch
      and groups entries in the board layout. Verify: `test/ui/mobile.test.ts` for the scenarios of
      "Mobile overflow menu".

## 4. Traceability, docs and checks

- [x] 4.1 Annotate the implementing code with `@tg: implements:: [[openspec:planning-boards#…]]`
      for "Planning board layouts", "Timeline columns", "All-day strip", "Multi-day bars",
      "Timeline hours", "Current time in the timeline", "Timeline clicks", "Task menu in the
      timeline", "Timeline drops", "Dropping a multi-day task in the timeline", "Shelf in the board
      layout" and "Timeline in narrow panes", and keep the annotations of "My day", "My
      week", main-view "Header", settings "View preferences" and mobile "Mobile overflow menu" on
      the changed code.
- [x] 4.2 Annotate each test with `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`
      directly above its test call, for every scenario this change adds.
- [x] 4.3 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with typed
      edges from `tg ontology`: "Timeline as the board layout of My day and My week" (rejected
      options: toggle on "Schedule", new section; `motivated_by::` "One view with sections"),
      "Chips in the timeline" (`motivated_by::` "Cheap setup per task row"), "Hour rows grow with
      their events" and "Timeline drops move a multi-day task as a whole". Add `constrains::` edges
      from `constraints#Touch devices and small screens` to "Timeline drops" and "Timeline in narrow
      panes".
- [x] 4.4 Update `lat.md/view.md` ("Planning boards": the two layouts and `defines::` edges for the
      new requirements; "Header"; "Phone layout"), `lat.md/settings.md` ("View preferences"),
      `lat.md/task-lifecycle.md` ("Context defaults": hour and strip of a timeline day) and
      `lat.md/data-model.md` ("Shelf", "Multi-day task"). `planning-boards`, `main-view`,
      `settings` and `mobile` are already listed in those files' `openspec:` frontmatter; check.
- [x] 4.5 Check in a real Obsidian instance (see `docs/agents/testing-in-obsidian.md`): switch both
      boards, drag between days and hours, undo, narrow the pane to the phone header. Tell the user
      which checks ran there.
- [x] 4.6 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace planning-boards --gaps` (also for `main-view`, `settings`, `mobile`) and close every
      gap they report.
