## 1. Reading feeds

- [ ] 1.1 Add `ical.js` as a dependency (lockfile entries on `registry.npmjs.org`) and check the
      bundle size after `npm run build`. Verify: the build passes and `main.js` grows by about
      80 KB.
- [ ] 1.2 Add `src/calendar/events.ts`: read a feed's text into events (title, start, end, all-day,
      location, description, status, identifier), skip unreadable events, cancelled events and
      identifiers ending in `@shixu-tasks`. Verify: unit tests for "Events on a day", "Events from
      the plugin's own export" and the scenario "Unreadable event".
- [ ] 1.3 Occurrences on a day: timed, all-day, multi-day and across midnight, recurring events with
      excluded and moved occurrences, expanded only for the days asked for. Verify: unit tests for
      "Events on a day" and "Recurring events" with fixture feeds.
- [ ] 1.4 Time zones: convert to the device's zone, Outlook zone names, floating times, daylight
      saving changes. Verify: unit tests for "Event times" with a fixed device time zone.

## 2. Feeds and settings

- [ ] 2.1 Settings `calendarFeeds`, `storeFeedUrlsAsSecrets` and `showEvents` in `src/settings.ts`,
      with loading of missing or invalid saved values. Verify: tests for settings "View
      preferences" (new scenario) and for loading.
- [ ] 2.2 The "Calendars" section as setting definitions and in `display()` for older Obsidian
      versions: feed rows, "Add calendar", source validation and `.ics` suggestions, the color
      picker, delete with confirmation, "Refresh". Verify: tests for "Calendar feeds" and "Feed
      sources".
- [ ] 2.3 Fetch with `requestUrl`, `webcal://` as `https://`, the result in the feed's row. Verify:
      tests for "Checking a new feed" with a stubbed `requestUrl`.
- [ ] 2.4 "Store feed URLs as secrets": secret storage, moving addresses when the toggle changes,
      the disabled state before Obsidian 1.11.4, the missing address on another device. Verify:
      tests for "Feed URLs as secrets" with a stubbed secret storage.
- [ ] 2.5 Show only the host of an address; keep addresses out of notices, error texts and console
      output. Verify: tests for "Feed URLs stay private", including a failing fetch.

## 3. Refresh, cache and errors

- [ ] 3.1 A calendar store in `src/calendar/` that holds the events per feed and notifies the view.
      Refresh at start, on the 30-minute timer while a view is open, on becoming visible, by the
      command "Refresh calendars" and on vault events for `.ics` sources. Verify: tests for
      "Refreshing feeds" with fake timers.
- [ ] 3.2 The cache file per feed in the plugin folder: write after a successful fetch, read at
      start, remove with the feed. Verify: tests for "Event cache" with a fake adapter.
- [ ] 3.3 Error states: keep the last events, the row's status, the warning mark on the events
      button, notices only for a refresh the user asked for. Verify: tests for "Feed errors".

## 4. Boards

- [ ] 4.1 An event row component (icon, time range, title, feed color, tooltip) that is neither
      draggable nor selectable. Verify: component tests for "Event appearance".
- [ ] 4.2 "Schedule": all-day events at the top of "All day / no time", timed events in their start
      row sorted with the tasks, the 07:00 and 23:00 rules. Verify: component tests for "Events in
      Schedule".
- [ ] 4.3 "My day" and "My week": the event line under the card header, expanding, the header number
      for tasks only. Verify: component tests for "Events in day cards".
- [ ] 4.4 "My month": the event line in stream cards, cards for days with events only, the card
      label, "Completed only". Verify: component tests for "Events in My month" and planning-boards
      "My month day stream".
- [ ] 4.5 The details panel and "Create task". Verify: component tests for "Event details" and "Task
      from an event".
- [ ] 4.6 The events button in the header, in the collapsing steps and in the `⋯` menu. Verify:
      tests for "Events button", main-view "Header search and toggles" and "Header stays on one
      line", and mobile "Mobile overflow menu".
- [ ] 4.7 Search over title and location; tag, list and quick filters and "Hide completed" leave
      events alone; no events under "Matches in other views". Verify: tests for "Searching events".
- [ ] 4.8 Phone layout: the details panel across the screen, no batch mode on long-press. Verify:
      component tests for "Events on phones".
- [ ] 4.9 Regression tests that events change no count: day progress, sidebar counts, the "My month"
      calendar, statistics and the three reports. Verify: tests for "Events are not tasks".

## 5. Texts and styles

- [ ] 5.1 English and Chinese texts for the settings section, the button, the details, notices and
      errors.
- [ ] 5.2 Styles for event rows, the event line and the details panel, in the light and the dark
      theme.

## 6. Check in Obsidian

- [ ] 6.1 In a real Obsidian instance, add a feed from a local test server and a vault `.ics` file,
      and check the four boards, offline start from the cache, and the secrets toggle.

## 7. Traceability and docs

- [ ] 7.1 Annotate the code that implements each requirement with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]` above the function, class or file,
      with `{confidence: partial}` where it applies.
- [ ] 7.2 Annotate the test that proves each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test
      call.
- [ ] 7.3 Record the decisions of `design.md` in `lat.md/decisions.md` as typed sections with typed
      edges, and amend "Plain Markdown as the only data store" for disposable caches. Add the
      constraints "Calendar feed format" and "Secret storage per device and version" to
      `lat.md/constraints.md` with `constrains` edges to the requirements they bind.
- [ ] 7.4 Add a "Calendar event" concept to `lat.md/data-model.md`, update `lat.md/view.md`
      (planning boards, view toggles, filters, phone layout), `lat.md/settings.md` and
      `lat.md/architecture.md`, and list `calendar-events` in the `openspec:` frontmatter of the
      file that explains it.
- [ ] 7.5 Run `tg check`, `tg ontology check` and `tg trace calendar-events --gaps` and close every
      gap they report.
