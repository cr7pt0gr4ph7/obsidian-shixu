## 1. End custom rules at a tag

- [x] 1.1 In `parseTaskLine` (`src/store.ts`), end the custom-rule match before the first tag, using
      the tag pattern from `src/tags.ts` so that the same `#` counts as a tag as in "Tag
      recognition". Verify: new tests in `test/store.test.ts` for the scenarios "Tag at the end of
      the line", "Custom rule ends at a tag or priority" and "`#` that does not start a tag"; the
      existing test with `every other day ⏳ 2026-12-10` still passes.
- [x] 1.2 Add a round-trip test: `- [ ] a 🔁 每天 #work` is written as `- [ ] a #work 🔁 每天`, and
      that line reads back with the same rule and tag.
- [x] 1.3 Run `npx vitest run` and `npm run build`. Both pass.

## 2. Check in Obsidian

- [x] 2.1 In a test vault, type `- [ ] a 🔁 每天 #work` into a list file in the editor. Verify: the
      sidebar's "Tags" lists `work`, the task shows the repeat "每天" without the tag, and completing
      it creates the next occurrence with the tag. The same steps run in jsdom in
      `test/ui/task-file-format.test.ts` ("lists the tag, shows the rule without it ..."). Checked in
      Obsidian 1.15.1 for Linux: the sidebar listed `work`, the row showed "每天", and completing it
      wrote `- [ ] a #work 📅 2026-12-19 🔁 每天`.
