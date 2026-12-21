## 1. Goal figures

- [x] 1.1 Add a module that computes, for a goal and a date: its work items, done and open counts,
      the repeating items, the target figures, the time left and the neglected state. Verify: unit
      tests for every scenario of "Work items of a goal", "Goal progress", "Goal target", "Time left"
      and "Neglected goals", with a fixed "now".
- [x] 1.2 Add the setting "Mark goals as neglected after" under "General". Verify: unit tests for
      "Neglected goals setting".
- [x] 1.3 Annotate with `@tg: implements::` for [[openspec:goals#Work items of a goal]],
      [[openspec:goals#Goal progress]], [[openspec:goals#Goal target]], [[openspec:goals#Time left]],
      [[openspec:goals#Neglected goals]] and [[openspec:settings#Neglected goals setting]], and each
      test with `@tg: verifies::` for its scenario.

## 2. Writing goals

- [x] 2.1 Write goal properties in place with `setFrontmatterProps`, through the store's own-write
      tracking, and include goal notes in undo snapshots. Verify: file change fixtures for a note
      with and without frontmatter, and unit tests for "Writing goal properties" and "Undo of goal changes".
- [x] 2.2 Rename a goal (with the fallback that rewrites goal fields) and delete a goal. Verify: unit
      tests for "Renaming a goal" and "Deleting a goal" with a fake vault, with and without link updates.
- [x] 2.3 Annotate with `@tg: implements::` for [[openspec:goals#Writing goal properties]],
      [[openspec:goals#Renaming a goal]], [[openspec:goals#Deleting a goal]] and
      [[openspec:task-operations#Undo of goal changes]], and each test with `@tg: verifies::`.

## 3. Section

- [x] 3.1 Add the section "Goals" to `src/view/sections.ts` and the sidebar, and the board with its
      cards. Verify: component tests for "Goals section", "Goal card", "Next tasks of a goal" and the
      modified scenarios of main-view "Sections" and sidebar "Section entries and counts".
- [x] 3.2 Add the period-end actions and "Past goals". Verify: component tests for "End of a goal's
      period" and "Past goals".
- [x] 3.3 Add the "New goal" / "Edit goal" dialog and the goal menu. Verify: component tests for
      "New goal dialog" and "Goal menu".
- [x] 3.4 Lay the section out for phones. Verify: a component test at 400 pixels for "Goals section on phones".
- [x] 3.5 Add the English and Chinese texts to `src/locales/`.
- [x] 3.6 Annotate with `@tg: implements::` for [[openspec:goals#Goals section]],
      [[openspec:goals#Goal card]], [[openspec:goals#Next tasks of a goal]],
      [[openspec:goals#End of a goal's period]], [[openspec:goals#Past goals]],
      [[openspec:goals#New goal dialog]], [[openspec:goals#Goal menu]] and
      [[openspec:goals#Goals section on phones]], and each test with `@tg: verifies::`.

## 4. Documentation and checks

- [x] 4.1 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their edges, including `- -contradicts:: [[decisions#Count top-level tasks in statistics]]` on
      "Linked subtasks count toward goals".
- [x] 4.2 Add the Goals section to `lat.md/view.md` and update the sections named in the proposal.
- [x] 4.3 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 4.4 In Obsidian: create a goal for the current quarter with a target, link tasks from two
      lists, complete some, mark the goal reached and undo. Verify the card, the note's frontmatter
      and the layout at a phone width. Not run: the cloud session had no Obsidian; covered by UI tests in jsdom.
- [x] 4.5 Run `tg check`, `tg ontology check` and `tg trace goals --gaps`, and close every gap.
