## 1. Task lines

- [ ] 1.1 Read time ranges after `⏰` and in the time field as time and estimate; the range wins over an estimate field
- [ ] 1.2 Write ranges with "Task length" set to "Time range", only for an own estimate under 24 hours on a timed task
- [ ] 1.3 Setting "Task length" in "Task lines", with its description and initial value

## 2. Quick add

- [ ] 2.1 Recognize ranges in English, German and Chinese, with a shared `am`/`pm` or period word
- [ ] 2.2 Show the range and the estimate in the preview; switch the range off with the time

## 3. Blocks layout

- [ ] 3.1 Layout switch "Blocks" / "Hours", saved, blocks by default
- [ ] 3.2 Blocks by start and length, default length with a faded edge, minimum height, tooltips
- [ ] 3.3 Overlap columns, at most 4 (2 under 500 pixels), "+N" chip and its list
- [ ] 3.4 Settings "Timeline hours" and "Timeline step"; edge markers and their lists; hours layout follows "Timeline hours"
- [ ] 3.5 Current-time line at the minute in the blocks layout
- [ ] 3.6 Planned time and overlaps in the date bar
- [ ] 3.7 Calendar events as one-line blocks in the overlap columns

## 4. Interactions

- [ ] 4.1 Drop from "All day / no time" at the time under the pointer, snapped to the step, Alt for 5 minutes
- [ ] 4.2 Move and resize blocks with pointer events, one undo step, proposed marker removed on a move
- [ ] 4.3 Touch: select a block, then drag its handles; scrolling over unselected blocks
- [ ] 4.4 Clicks on the empty day open "New task" at the snapped time
- [ ] 4.5 "Fit my day" preview blocks at their length, dragged to a time

## 5. Tests and docs

- [ ] 5.1 Tests for every new and changed scenario, with `@tg: verifies::` comments
- [ ] 5.2 Record the decisions of `design.md` in `lat.md/decisions.md`, mark the superseded options, update `lat.md/view.md`,
  `lat.md/data-model.md` and `docs/`
- [ ] 5.3 Screenshots of both layouts for the pull request, then merge the specs and archive the change
