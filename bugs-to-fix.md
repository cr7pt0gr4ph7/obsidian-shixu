# Bugs to fix

Known bugs in the current implementation, found by the UI tests in `packages/plugin/test/ui/` the file change fixtures in `packages/plugin/test/file-changes/` and the task syntax fixtures in `packages/plugin/test/task-syntax/`. Each bug has failing tests that stay in place, with a comment that explains the bug. Remove an entry once its tests pass.

## Overdue repeating tasks get their next date counted from today

With auto-postpone on (the default), the view moves every overdue open task to today when it opens or the day changes (`applyAutoPostpone` in `packages/plugin/src/store.ts`). When such a repeating task is completed, `spawnNextRepeatIfNeeded` computes the next occurrence from that new date, not from the task's old date. So `📅 2026-12-03 🔁 every 2 weeks`, completed on 2026-12-05, gets 2026-12-19 instead of 2026-12-17, and `📅 2024-02-29 🔁 every year` gets 2027-12-05 instead of 2027-02-28.

The two specs conflict: the recurrence spec computes from the task's date, while auto-postpone changes that date first. This conflict is recorded as a `-contradicts` edge in [[lat.md/task-lifecycle#Task lifecycle#Rescheduling#Auto-postpone]].

- Specs: `openspec/specs/recurrence/spec.md`, requirement "Next occurrence date" (scenarios "Overdue monthly task rolls into the future", "Interval", "Leap day" and "Custom rule"; the weekday scenarios give the same date either way, because today is a Saturday); `openspec/specs/task-operations/spec.md`, requirement "Automatic postponing of overdue tasks".
- Tests: the next-date tests in `packages/plugin/test/ui/recurrence.test.ts` turn auto-postpone off, so they pass. With the default settings, the tests for these four scenarios fail.

Possible fixes: remember the original date when auto-postpone moves a task (for example in a field) and count the next occurrence from it, or leave repeating tasks out of auto-postpone. Or, if the current behavior is intended, state in the recurrence spec that its scenarios assume auto-postpone is off and add a scenario for an auto-postponed task.

## Attributes are read from inside links on a task line

`parseTaskLine` in `packages/plugin/src/store.ts` hides placeholders and unknown fields before it looks for attributes, but not links. Only tags skip them. So `- [ ] Read [[Plan 📅 2026-12-03]]` gets the date 2026-12-03 and the title `Read [[Plan ]]`, and the next save writes a link to another note. The same happens to every other emoji with a value, the flags `⏫`, `🔺` and `📑`, and in Markdown links also to fields such as `[important::yes]`, in the text, the address and the title. Blockers and people waited for (`⛔[[Plan ⏰ 09:30]]`, `[waiting::[[Plan ⏰ 09:30]]]`) lose the text too, because they are read after the dates.

- Specs: `openspec/specs/task-file-format/spec.md`, requirement "Tag recognition", scenario "`#` inside a link", covers tags only. No requirement says so for the other attributes yet.
- Tests: the cases with `known_failure` in `inside-wikilinks.yaml` and `inside-markdown-links.yaml` in `packages/plugin/test/task-syntax/fixtures/`.

Possible fix: hide the links that stay in the title as well (`maskLinks` in `packages/plugin/src/links.ts`, which quick add already uses), and read blockers and people before the dates.

## The note field's growth is faked

jsdom computes no layout, so a textarea's `scrollHeight` is always 0. The test makes `scrollHeight` follow the number of lines, then checks the height that `resizeTextarea` (`packages/plugin/src/view/controls/autoSize.ts`) sets in `--qx-ta-h`. It does not check that the field really grows on screen, for example that the CSS uses `--qx-ta-h` or that long text scrolls once the field reaches its maximum height.

- Spec: `openspec/specs/new-task-dialog/spec.md`, requirement "Dialog fields", scenario "Growing note field".
- Test in `packages/plugin/test/ui/new-task-dialog.test.ts`, under "fields": "grows the note field with its content".

## Tab moving on from a group of pills is not checked

jsdom does not move the focus when Tab is pressed. The test checks the roving tabindex that `packages/plugin/src/view/controls/PillGroup.svelte` sets: only the selected pill has `tabIndex` 0, so Tab should leave the group from it. It does not check that Tab really moves the focus to the next group of the dialog.

- Spec: `openspec/specs/new-task-dialog/spec.md`, requirement "Date presets and inputs", scenario "Keyboard navigation of pills".
- Test in `packages/plugin/test/ui/new-task-dialog.test.ts`, under "date presets and inputs": "moves the selection and the focus with → and keeps only the selected pill in the Tab order".

## Sidebar layout is checked through styles only

jsdom has no layout and no `:hover`. The sidebar tests load the plugin's stylesheet (`width: 1200`) and check computed styles instead:

- "List entry": the pin and `⋯` buttons are hidden until the entry has the focus (`:focus-within`, which shares its CSS rules with `:hover`). The test doesn't hover.
- "No matching tags": the placeholder row has the same padding, font size and line height as a tag entry. The test doesn't measure the height.
- "Always visible": the footer with the gear is the sidebar's last child and `position: sticky` at the bottom. The test doesn't check that it stays on screen while scrolling.
- "Pin from far down the list" and "Unpin from far down the list": every row of the sidebar gets a fake height of 30 px. The tests check the scroll correction, not the real row heights.

- Spec: `openspec/specs/sidebar/spec.md`, requirements "My lists", "Sidebar search results", "Settings button" and "Stable position when favorites change".
- Tests in `packages/plugin/test/ui/sidebar.test.ts`.

## The detail drawer's growing fields are faked

As for the note field of the new task dialog, the test makes the title's and note's `scrollHeight` follow their content and checks the height that `resizeTextarea` sets in `--qx-ta-h`.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Title and note", scenario "Growing fields".
- Test in `packages/plugin/test/ui/task-detail.test.ts`, under "title and note": "grows the title and note fields with their content".

## A date picked in the drawer's date picker is a change without focus

jsdom has no date picker. The test changes the due date while the input has no focus, as a touch picker does, and checks that it is saved at once. On the desktop, the input has focus while its picker is open. The drawer then saves the date only when the input is left (see `saveOnLeave` in `packages/plugin/src/view/task/TaskDetail.svelte`), like a typed date. Check in real Obsidian whether a date picked there is saved without leaving the input.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Saving date and time inputs", scenario "Picker saves immediately".
- Test in `packages/plugin/test/ui/task-detail.test.ts`, under "saving date and time inputs": "saves a due date picked in the date picker right away".

## The drawer's footer staying visible is checked through the stylesheet

jsdom does not scroll. The test checks that the footer sits outside the drawer's body, that the body scrolls (`overflow-y: auto`) and that the footer does not shrink, not that it stays on screen while scrolling.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Drawer footer", scenario "Footer stays visible".
- Test in `packages/plugin/test/ui/task-detail.test.ts`, under "drawer footer": "keeps the footer outside the drawer's scrolling body".

## Tab leaving the drawer's quick date buttons is not checked

As for the pills of the new task dialog, the test checks the roving tabindex (only one quick date button has `tabIndex` 0), not that Tab really moves the focus out of the group.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Quick date buttons", scenario "One Tab stop".
- Test in `packages/plugin/test/ui/task-detail.test.ts`, under "quick date buttons": "moves the focus with →, End and Home and keeps only one quick date button in the Tab order".

## Clicks on a row's frame are checked without layout

jsdom has no layout and no hit testing. The tests click the row's own element, which is what a click on its border, on the space around its subtasks or on the glow's `::after` ring targets, and read the ring's rule from the stylesheet. They do not check where on screen the ring is, or that it leaves the row's content and neighbouring rows clickable. This was checked once in headless Chromium with the compiled stylesheet.

- Spec: `openspec/specs/task-rows/spec.md`, requirement "Row frame", scenario "Glow is clickable".
- Test in `packages/plugin/test/ui/task-rows.test.ts`, under "row frame": "gives a selected row a hit ring over its border and glow".

## The list dashboard is checked without Bases

jsdom cannot run Obsidian's Bases. The tests parse the created `.base` file and check its filters, columns, views and the "overdue" formula (`note["tasks-next-due"]` before `today()`), and that no list file is written when the day changes. They do not check that Bases shows the table and the cards, that the properties show as numbers and dates, that "Overdue" is ticked for a list with a past date, or that the cards are sorted by next due date. Check this in real Obsidian 1.9 or later with Bases enabled.

- Spec: `openspec/specs/list-figures/spec.md`, requirement "List dashboard", scenarios "Create the dashboard" and "Overdue without a file change".
- Tests in `packages/plugin/test/ui/list-figures.test.ts`, under "list dashboard".

## Blockers in other notes are checked against a fake metadata cache

jsdom has no Obsidian, so `packages/plugin/test/ui/app.ts` fakes the metadata cache: it reports every list item with its task character and every block id with a lowercase key, nested items included. `packages/plugin/src/dependencies.ts` relies on that shape for blockers outside the lists (it also accepts block ids in their written case). Check in real Obsidian that `getFileCache()` reports the task character and the block id of a nested task line, and how it spells block ids, with the scenario "Blocker in an ordinary note".

- Spec: `openspec/specs/task-dependencies/spec.md`, requirement "Blockers and blocked tasks", scenario "Blocker in an ordinary note".
- Test in `packages/plugin/test/ui/task-dependencies.test.ts`, under "blockers and blocked tasks": "follows a blocker in a note outside the task folder through the metadata cache, without reloading".

## The "Waiting for" board on phones is checked through styles only

The test loads the stylesheet for a view 400 pixels wide and checks that the cards' container is a full-width column. Check in real Obsidian, below 760 pixels, that the cards stack over the full width.

- Spec: `openspec/specs/waiting-for/spec.md`, requirement "Waiting for board on phones", scenario "One column".
- Test in `packages/plugin/test/ui/waiting-for.test.ts`, under "waiting for board on phones": "stacks the cards in one column, opened from the sidebar drawer".
