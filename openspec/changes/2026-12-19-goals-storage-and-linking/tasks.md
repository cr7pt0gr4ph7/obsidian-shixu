## 1. Settings

- [ ] 1.1 Add the settings "Goal folder", the goal field name, the six goal property names and the
      three state words to `src/settings.ts`, with English and Chinese built-ins, and their initial
      values to `src/settings-compat.ts`. Verify: unit tests for a new English vault, a new Chinese
      vault, an older installation and saved Chinese field names.
- [ ] 1.2 Add "Goal folder" under "General" and the name inputs under "Markdown fields" (state words
      directly under the state property), with validation and "Reset to defaults". Verify: component
      or unit tests for each rejection rule.
- [ ] 1.3 Annotate the code with `@tg: implements:: [[openspec:settings#Goal folder setting]]`,
      `[[openspec:settings#Goal field and property name settings]]` and
      `[[openspec:settings#Initial goal settings]]`, and each test with `@tg: verifies::` for its scenario.

## 2. Goal notes

- [ ] 2.1 Read the goal folder into a goal index in the store (name, path, period, start, end, state,
      target, unit), re-read on vault events like the memos. Verify: unit tests for every scenario of
      "Goal notes", "Goal properties", "Goal period" and "Goal state".
- [ ] 2.2 Exclude goal notes from memos and lists when the folders are nested. Verify: unit tests
      for "Goal notes are not memos" and "Goal notes are not lists".
- [ ] 2.3 Create a goal note from a name, with the name rules. Verify: unit tests for "Goal names".
- [ ] 2.4 Annotate the code with `@tg: implements::` for [[openspec:goals#Goal notes]],
      [[openspec:goals#Goal properties]], [[openspec:goals#Goal period]], [[openspec:goals#Goal state]],
      [[openspec:goals#Goal names]], [[openspec:goals#Goal notes change outside the plugin]],
      [[openspec:memos#Goal notes are not memos]] and [[openspec:task-lists#Goal notes are not lists]],
      and each test with `@tg: verifies::` for its scenario.

## 3. Goal field in task lines

- [ ] 3.1 Read the goal field in `parseTaskLine` (before tags are extracted) and write it in
      `serializeTask` after the order field. Verify: unit tests for every scenario of "Goal field"
      and new file change fixtures in `test/` for a line with two goals and a subtask with a goal.
- [ ] 3.2 Resolve links to goals through Obsidian's link resolution and keep unknown links. Verify:
      unit tests for "Goal links of a task" with a fake vault.
- [ ] 3.3 Keep goals on the next occurrence of a repeating task. Verify: a unit test for each
      scenario of "Next occurrence keeps goals".
- [ ] 3.4 Read `🏁[[Name]]` and write it when "Use emoji shorthands" is on; stop a custom repeat rule
      at `🏁`. Verify: unit tests for every scenario of "Goal emoji shorthand" and a file change
      fixture with shorthands on. In Obsidian with the Tasks plugin enabled, check that a line with
      `🏁[[Name]]` keeps its dates and status in Tasks queries, and report the result.
- [ ] 3.5 Annotate with `@tg: implements::` for [[openspec:task-file-format#Goal field]],
      [[openspec:task-file-format#Goal emoji shorthand]],
      [[openspec:goals#Goal links of a task]] and [[openspec:task-operations#Next occurrence keeps goals]],
      and each test with `@tg: verifies::`.

## 4. Interface

- [ ] 4.1 Show goal chips on task and subtask rows. Verify: component tests for "Goal chips on task rows".
- [ ] 4.2 Add the "Goals" pills and input to the drawer, with a goal suggester and "New goal".
      Verify: component tests for "Goals in the drawer" and "Goal suggestions".
- [ ] 4.3 Add the same input to the "New task" dialog. Verify: component tests for "Goals in the new task dialog".
- [ ] 4.4 Add the English and Chinese texts to `src/locales/`.
- [ ] 4.5 Annotate with `@tg: implements::` for [[openspec:goals#Goal chips on task rows]],
      [[openspec:goals#Goals in the drawer]], [[openspec:goals#Goal suggestions]] and
      [[openspec:goals#Goals in the new task dialog]], and each test with `@tg: verifies::`.

## 5. Documentation and checks

- [ ] 5.1 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their `motivated_by` edges, and the constraint "Wikilink target syntax" in `lat.md/constraints.md`
      with `- constrains:: [[openspec:goals#Goal names]] {strength: must}`.
- [ ] 5.2 Add the goal and the goal link to `lat.md/data-model.md`, update the sections named in the
      proposal, and list `goals` in the `openspec:` frontmatter of the file that explains it.
- [ ] 5.3 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 5.4 In Obsidian: create a goal from the drawer, link two tasks from different lists, rename
      the goal note in the file explorer. Verify: the chips show the new name and the goal note's
      backlinks list both tasks.
- [ ] 5.5 Run `tg check`, `tg ontology check` and `tg trace goals --gaps`, and close every gap.
