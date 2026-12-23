## 1. Rename the keys

- [x] 1.1 In `src/view/sections.ts`, change the `Section` type and `SECTIONS` to `all`, `matrix`,
      `unscheduled`, `recurring` and `memos` (the other keys stay) and export the list of section
      names for `plugin-api` and the links work.
- [x] 1.2 Replace every use of the five old keys in `src/` (`.ts` and `.svelte`), including
      `hideKey()` and the context defaults for new tasks, the `activate()` calls in `src/main.ts` and
      the "Default view" choices in `src/settings-view.ts`. Keep the command ids and translation
      keys. Verify: `grep -rnE '"(list|quadrant|undated|repeat|memo)"' src` shows only the mapping
      table of 2.1 and unrelated strings (the board layout `"list"`, the field name `repeat`).
- [x] 1.3 Check `src/styles/` for class names built from a section key; keep the class names as they
      are (map in the component if needed) so user snippets keep working.

## 2. Saved settings

- [x] 2.1 Map old `defaultSection` values to the new names when the settings are loaded, without a
      save of its own; treat unknown names as unset. Annotate the function with
      `@tg: implements:: [[openspec:settings#Section names in saved settings]]`.
- [x] 2.2 Add tests for the five scenarios, each annotated with
      `@tg: verifies:: [[openspec:settings#Section names in saved settings#<Scenario>]]` directly
      above the test call.
- [x] 2.3 Update tests that set or expect an old section key.

## 3. Documentation

- [x] 3.1 Record the decision "Readable section names" in `lat.md/decisions.md` (`type: Decision`)
      with the rejected mapping-at-the-border option, and "`single-list` keeps its key" and
      "Command ids stay" as part of it or as options; add
      `- defines:: [[openspec:settings#Section names in saved settings]]` to the lat.md section that
      explains the saved settings.
- [x] 3.2 Update the lat.md sections that name section keys ([[view#The Quiet Tasks view#Quiet Tasks view]],
      [[architecture#Architecture#View]]) and make sure `settings` is listed in the `openspec:`
      frontmatter of the file that explains it.
- [x] 3.3 Update `docs/agents/` notes that name section keys, if the branch has them.

## 4. Checks

- [x] 4.1 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 4.2 In real Obsidian: with `"defaultSection": "quadrant"` in `data.json`, reload; "Matrix"
      opens, every section opens from the sidebar and from its command, and a hotkey bound to
      "Open All tasks" before the update still works.
- [x] 4.3 Run `tg check`, `tg ontology check` and `tg trace settings --gaps` and close every gap they
      report.
