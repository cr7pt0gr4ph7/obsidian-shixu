## 1. Value in the note

- [ ] 1.1 Read the current-value property into the goal index and use it for the bar when a target
      is set. Verify: unit tests for the reading scenarios of "Target counted by hand".
- [ ] 1.2 Add the property name setting with its initial value. Verify: unit tests for "Current value
      property name".
- [ ] 1.3 Annotate with `@tg: implements::` for [[openspec:goals#Target counted by hand]] and
      [[openspec:settings#Current value property name]], and each test with `@tg: verifies::` for its scenario.

## 2. Interface

- [ ] 2.1 Add `−`, `+` and the editable number to the goal card, writing the property in place as
      undo steps. Verify: component tests and file change fixtures for the writing scenarios of
      "Target counted by hand".
- [ ] 2.2 Add "Count" to the goal dialog. Verify: component tests for "Count choice in the goal dialog".
- [ ] 2.3 Add the English and Chinese texts to `packages/plugin/src/locales/`.
- [ ] 2.4 Annotate with `@tg: implements::` for [[openspec:goals#Count choice in the goal dialog]],
      and each test with `@tg: verifies::`.

## 3. Documentation and checks

- [ ] 3.1 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections, with
      `- supersedes::` to the decision "The target counts completed tasks", and update the goal sections.
- [ ] 3.2 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 3.3 In Obsidian: create a goal counted by hand, click `+` three times, type a value, undo.
      Verify the card and the note's frontmatter, also at a phone width.
- [ ] 3.4 Run `tg check`, `tg ontology check` and `tg trace goals --gaps`, and close every gap.
