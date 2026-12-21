## 1. Calendar text

- [ ] 1.1 Add `src/calendar/export.ts`: choose the tasks by the toggles and ranges with a given
      today. Verify: unit tests for "Exported tasks".
- [ ] 1.2 Turn a task into an event: all-day, multi-day, timed with 30 minutes in floating time,
      past midnight, repeating tasks once. Verify: unit tests for "Events for tasks".
- [ ] 1.3 Title, description and categories. Verify: unit tests for "Event text".
- [ ] 1.4 Identifiers from the block id or from the content, with a counter for equal tasks. Verify:
      unit tests for "Event identifiers".
- [ ] 1.5 Write the calendar text: fixed order, timestamps from the task, CRLF, folding by bytes,
      escaping, the calendar name and the plugin's product identifier. Verify: unit tests for "Same
      tasks give the same file" and "Calendar file format", and a round trip through a calendar
      parser in the tests (development dependency only).

## 2. Settings and command

- [ ] 2.1 The setting `calendarExport` in `src/settings.ts` with its defaults, the initial path by
      interface language, and loading of missing or invalid saved values. Verify: tests for "Export
      settings" (defaults) and for loading.
- [ ] 2.2 The group "Export tasks" in the "Calendars" section (created here if `calendar-events`
      has not added it): toggles, ranges disabled while their toggle is off, the path with cleaning
      and `.ics` added, the help text, the error under the path. Verify: tests for "Export
      settings" and "Export help".
- [ ] 2.3 The command "Export tasks as calendar file" with its notice. Verify: tests for "Export
      command".

## 3. Writing the file

- [ ] 3.1 A writer that checks the target (free, or written by the plugin), creates folders and
      writes only changed content. Verify: tests with a fake vault for "Other files are not
      overwritten".
- [ ] 3.2 Write at start, 5 seconds after task changes, on day change and on setting changes, while
      the export is on. Verify: tests with fake timers for "Keeping the file up to date".
- [ ] 3.3 Keep the calendar file out of list and memo discovery and out of undo, and ignore its
      vault events. Verify: tests for "Other files are not overwritten" (inside the task folder) and
      that writing causes no re-read of the lists.

## 4. Texts

- [ ] 4.1 English and Chinese texts for the settings, the help, the command, notices and errors.

## 5. Check with calendar apps

- [ ] 5.1 Validate an exported file with a calendar validator and open it in at least one desktop
      calendar app; check all-day, multi-day and timed tasks and a Chinese title.
- [ ] 5.2 In a real Obsidian instance, check that the file is written after a change, not written
      without one, and created again after it was deleted.

## 6. Traceability and docs

- [ ] 6.1 Annotate the code that implements each requirement with
      `@tg: implements:: [[openspec:calendar-export#<Requirement>]]` above the function, class or
      file, with `{confidence: partial}` where it applies.
- [ ] 6.2 Annotate the test that proves each scenario with
      `@tg: verifies:: [[openspec:calendar-export#<Requirement>#<Scenario>]]` directly above the
      test call.
- [ ] 6.3 Record the decisions of `design.md` in `lat.md/decisions.md` as typed sections with typed
      edges (`motivated_by` [[decisions#Task identity from content]] and
      [[decisions#Plain Markdown as the only data store]]), and add the constraints "Calendar file
      format" and "Calendar apps subscribe to addresses" to `lat.md/constraints.md` with
      `constrains` edges to the requirements they bind.
- [ ] 6.4 Add a "Calendar file" concept to `lat.md/data-model.md`, update `lat.md/settings.md` and
      `lat.md/architecture.md`, and list `calendar-export` in the `openspec:` frontmatter of the
      file that explains it.
- [ ] 6.5 Run `tg check`, `tg ontology check` and `tg trace calendar-export --gaps` and close every
      gap they report.
