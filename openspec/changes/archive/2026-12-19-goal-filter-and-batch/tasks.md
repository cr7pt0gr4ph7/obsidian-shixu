## 1. Filter

- [x] 1.1 Add goal filters (positive and negative) to `src/view/filters.ts` and the view context,
      with chip clicks, pills, tooltips and "Remove all filters". Verify: unit tests for the filter
      predicate and component tests for every scenario of "Goal filter".
- [x] 1.2 Preset the filtered goals in "New task". Verify: a component test for each scenario of
      "Goal filter presets new tasks".
- [x] 1.3 Make the count on a goal card open "All" with the goal filter. Verify: a component test for
      "Open a goal's tasks".
- [x] 1.4 Annotate with `@tg: implements::` for [[openspec:main-view#Goal filter]],
      [[openspec:main-view#Goal filter presets new tasks]] and [[openspec:goals#Open a goal's tasks]],
      and each test with `@tg: verifies::` for its scenario.

## 2. Menu, batch and badge

- [x] 2.1 Add the "Goals" submenu to the task menu, for tasks and subtasks. Verify: unit tests for
      the menu items and store tests for the written lines of "Goals in the task menu".
- [x] 2.2 Add "Goal" to the batch bar as one undo step. Verify: store and component tests for
      "Batch goal action".
- [x] 2.3 Show the number of active goals on the sidebar entry "Goals". Verify: unit tests for the
      new scenarios of "Section counts".
- [x] 2.4 Add the English and Chinese texts to `src/locales/`.
- [x] 2.5 Annotate with `@tg: implements::` for [[openspec:task-rows#Goals in the task menu]],
      [[openspec:task-operations#Batch goal action]] and [[openspec:sidebar#Section counts]], and
      each test with `@tg: verifies::`.

## 3. Documentation and checks

- [x] 3.1 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their edges, and update the sections named in the proposal.
- [x] 3.2 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 3.3 In Obsidian: filter "My week" by a goal chip, exclude it with Ctrl+click, link three tasks
      in batch mode and undo. Verify the pills, the rows and the list files. Not run: the cloud session had no Obsidian; covered by UI tests in jsdom.
- [x] 3.4 Run `tg check`, `tg ontology check` and `tg trace main-view --gaps`, and close every gap.
