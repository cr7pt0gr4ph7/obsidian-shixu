## 1. Dates

- [ ] 1.1 Extend `src/lunar.ts`: return the lunar year from `solarToLunar`, and add the conversion
      from a lunar year, month and day to a calendar date, with the length of a lunar month. Verify:
      new cases in `test/lunar.test.ts` (round trips, leap months, 29- and 30-day months).
- [ ] 1.2 Add `src/countdowns.ts`: the entry type, occurrences on a day and the next occurrence
      (solar, lunar, leap day, 30th lunar day, leap month, outside 1901–2099), day counts, ages and
      ordinals. Verify: unit tests for "Entry types", "Yearly occurrences", "Lunar occurrences",
      "Counting days" and "Ages and ordinals", with a fixed today.

## 2. File

- [ ] 2.1 Parse and write countdown lines in `src/countdowns.ts`: entries, dates without a year,
      canonical order, unknown repeat rules, colors and icons kept. Verify: unit tests for
      "Countdown lines", "Dates without a year" and "Writing countdown lines".
- [ ] 2.2 A countdown store: read the file, keep the other lines in place, add, change and delete an
      entry, create the file with the first entry. Verify: tests with a fake vault for "Countdown
      file".
- [ ] 2.3 Settings `countdownFile` and `countdownStrip`, the initial value at the first start, and
      the "Countdowns" heading in the settings tab with path cleaning; offer "Countdowns" in
      "Default view". Verify: tests for "Countdown settings" and "Initial countdown file".
- [ ] 2.4 Leave the countdown file out of list and memo discovery. Verify: tests for the new
      scenarios of task-lists "List discovery" and memos "Memo files and categories".
- [ ] 2.5 Forward vault events for the countdown file in `src/main.ts` and ignore the plugin's own
      writes. Verify: tests for "Countdown file changed outside the plugin".

## 3. Section

- [ ] 3.1 Add the section "Countdowns" to the section list, the sidebar (Planning, no badge) and the
      header (title, own search box, `+`). Verify: tests for main-view "Sections" and "Header search
      and toggles", sidebar "Section entries and counts" and "Section counts", and "Countdowns
      section".
- [ ] 3.2 The board with its cards: order, day count, age or ordinal, date line with the lunar date,
      pin mark, empty state, update on day change. Verify: component tests for "Countdowns section"
      and "Countdown cards".
- [ ] 3.3 The "New countdown" / "Edit countdown" dialog: type choices, date input, "No year" with
      month and day selectors, "Lunar calendar" with its preview, validation, delete. Verify:
      component tests for "Countdown dialog" and "Lunar dates in the dialog".
- [ ] 3.4 Color and icon: use the shared picker with the icons `cake`, `gift` and `hourglass` added
      for countdowns, defaults by type, unknown values kept. Verify: tests for "Countdown color and
      icon".
- [ ] 3.5 The card menu (right-click and `⋯`): edit, pin and unpin, delete with confirmation.
      Verify: tests for "Countdown menu".
- [ ] 3.6 "Create reminder task…" opening "New task" prefilled. Verify: tests for "Reminder task".

## 4. Planning boards

- [ ] 4.1 The countdown strip above the first card of "My day", with its setting. Verify: component
      tests for "Countdown strip in My day".
- [ ] 4.2 Chips on the day cards of "My day", "My week" and the "My month" day stream, and days with
      an entry in the stream. Verify: tests for "Countdowns on day cards".
- [ ] 4.3 Marks and tooltips in the "My month" calendar. Verify: tests for "Countdown marks in My
      month".
- [ ] 4.4 Tests that entries stay out of counts, progress, statistics, reports, search, contexts,
      automatic postponing and undo. Verify: tests for "Countdowns are not tasks".

## 5. Texts, styles and phones

- [ ] 5.1 English and Chinese texts (types, day counts, ages and ordinals, lunar dates, dialog, menu,
      settings, notices). Verify: `test/i18n.test.ts` passes.
- [ ] 5.2 Styles for the cards, chips, strip and marks, light and dark; one column and a strip that
      scrolls sideways at widths up to 760 pixels; `⋯` always shown on touch devices. Verify: tests
      for "Countdowns on phones" and a check in real Obsidian at 400 pixels.

## 6. Traceability and docs

- [ ] 6.1 Annotate the code implementing each requirement of `countdowns` and each modified
      requirement with `@tg: implements:: [[openspec:<capability>#<Requirement>]]` on the line above
      the function, class or file, with `{confidence: partial}` where code covers only part of it.
- [ ] 6.2 Annotate the test proving each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test
      call.
- [ ] 6.3 Record the design's decisions in `lat.md/decisions.md` (`type: Decision`) with typed edges
      such as `- motivated_by:: [[decisions#Plain Markdown as the only data store]]`, and the limit
      of the lunar tables in `lat.md/constraints.md` (`type: Constraint`) with
      `- constrains:: [[openspec:countdowns#Lunar occurrences]] {strength: must}`, using only edge
      names `tg ontology` lists. Mark the difference to [[decisions#Configurable field names]] with
      a `-contradicts::` edge.
- [ ] 6.4 Add a "Countdown" concept to `lat.md/data-model.md`, the section and its chips to
      `lat.md/view.md`, the settings to `lat.md/settings.md` and the vault events to
      `lat.md/architecture.md`, and list `countdowns` in the `openspec:` frontmatter of the files
      that explain it.
- [ ] 6.5 Run `tg check`, `tg ontology check` and `tg trace countdowns --gaps` and close every gap
      they report.
