## 1. Date values

- [x] 1.1 Move the date keyword tables and the resolution of a single date word (today, weekdays
      with `this` / `coming` / `next`, weekends, end of month, `M/D`, `M月D日`, `YYYY-MM-DD`) out of
      `packages/shared/task-parser/src/quickAdd/quickAdd.ts` into a shared module, and make `parseSmartInput` use it. Verify: the
      tests in `packages/plugin/test/quick-add/` and `packages/plugin/test/parser/` pass unchanged.
- [x] 1.2 Add the date value type of the query tree (day, period, comparison, range, `none`, `any`)
      with a reader for the value text (hyphenated, quoted with spaces, Chinese words) and a writer
      for its canonical form.
- [x] 1.3 Add the resolution of a date value to a first and last day for a given "now" (weeks from
      Monday, month clamping, `M/D` in the current year, counted periods).
- [x] 1.4 Unit tests for 1.2 and 1.3 with a fixed "now", covering every row of the table in
      "Date values". Annotate each with `@tg: verifies::` for its scenario of
      `[[openspec:search-query#Date values]]`.

## 2. Query module

- [x] 2.1 Create the query module (e.g. `packages/plugin/src/query/`) without imports from `packages/plugin/src/view` or
      `obsidian`: node types as plain data, the `error` node with its codes.
- [x] 2.2 Tokenizer and parser: words with backslash escapes, phrases, regular expressions, `OR`,
      `-`, parentheses, operators, square brackets, punctuation variants, closing of open quotes and
      groups at the end, the silent repair of a dangling `OR` and a stray `)`, and an `error` node
      for every term that cannot be read (its text completed where the end of the text closed it).
      Add `locateProblems(text)` for the positions.
- [x] 2.3 Normalization while parsing: `is:` status values, `has:` aliases, `task:` /
      `task-todo:` / `task-done:`, bracket fields (looked up through the configured and built-in
      field names), case of names. No flattening or reordering.
- [x] 2.4 `serializeQuery`: the canonical text of every node, word escaping, parentheses, operator
      values, `error` text unchanged.
- [x] 2.5 `problemsOf(tree)` and `withoutErrors(tree)`; `compileQuery(tree, now)` and
      `matches(compiled, task, list)` for every other node, and a helper that tells whether a top-level task or one of its subtasks matches.
- [x] 2.6 A function of the tree that tells whether a query looks for text or asks for closed
      tasks (for "Hide completed tasks").
- [x] 2.7 Unit tests for every scenario of the `search-query` requirements "Words and phrases" to
      "Canonical query text", each annotated with `@tg: verifies::` for its scenario.
- [x] 2.8 A generated round-trip test: build random valid trees from the node table (including
      nested groups, words with special characters and `error` nodes at every place a term can
      stand, generated from texts that read as one `error`) and check
      `parseQuery(serializeQuery(tree))` equals `tree`, and that canonical texts are stable.
      Annotate with `@tg: verifies:: [[openspec:search-query#Query round trip#Tree to text to tree]]`
      and the other two scenarios.
- [x] 2.9 Annotate the module's functions with `@tg: implements::` for the `search-query`
      requirements they realize (one comment per requirement, `{confidence: partial}` where a
      function covers only part).

## 3. Search in the view

- [x] 3.1 Keep the compiled query in the view context: derived from `ctx.query`, recompiled when
      the text or the day changes, compiled from the tree without its errors.
      Do not parse while an input method is composing.
- [x] 3.2 Replace `matchesText` in `matchesQuery` (`packages/plugin/src/view/filters.ts`) and in `otherMatches`
      (`packages/plugin/src/view/searchMatches.svelte.ts`) by the compiled query. Keep `ctx.filters` and the quick
      filters as they are.
- [x] 3.3 Replace `!ctx.query` in `ListBoard`, `QuadrantBoard`, `QuadFilterBar` and `UndatedBoard`
      by the function of 2.6.
- [x] 3.4 Memo list: test the name-related nodes against memo names, count the others as matching,
      and show the note "Operators do not apply to memos".
- [x] 3.5 `SearchBox.svelte`: the mark and the problem line (not for a missing value at the cursor
      at the end), placed below the header row on phones without changing the header's height
      rules.
- [x] 3.6 `SearchBox.svelte`: the operator list for the empty focused box on task boards, with
      click, tap, arrow keys and Enter, "Syntax help" opening the documentation, and Escape closing
      it first (`packages/plugin/src/view/keyboard.ts`). Use the existing suggestion popup code in `packages/plugin/src/view/suggest`
      where it fits.
- [x] 3.7 Texts in `packages/shared/i18n/src/locales/en.json` and `packages/shared/i18n/src/locales/zh.json`: one sentence per problem code,
      the operator descriptions, "Syntax help", the memo note. Verify: `packages/shared/i18n/test/i18n.test.ts` passes.
- [x] 3.8 Component tests (`packages/plugin/test/view/`) for the scenarios of main-view "Search", "Hide completed
      tasks", "Matches in other views", "Escape key", "Search problems" and "Search operator list",
      and of memos "Memo list", each annotated with `@tg: verifies::`. Keep the existing tests of
      these requirements passing.
- [x] 3.9 Annotate the changed view code with `@tg: implements::` for
      `[[openspec:main-view#Search problems]]` and `[[openspec:main-view#Search operator list]]`,
      and keep the existing annotations for the modified requirements.

## 4. API for other plugins

- [x] 4.1 Add `api` to the plugin class in `packages/plugin/src/main.ts` with `parseQuery`, `serializeQuery` and
      `queryTasks` (text or tree; top-level tasks with their list name, in file order; nothing for
      a tree with an `error`). Annotate with
      `@tg: implements:: [[openspec:search-query#Query functions for other plugins]]`.
- [x] 4.2 Tests for its three scenarios with an in-memory store, annotated with `@tg: verifies::`.

## 5. Documentation

- [x] 5.1 Check `docs/search-syntax.md` and `docs/internals/search.md` against the implementation
      and correct whichever is wrong; link the user page from `README.md` and from "Syntax help".
- [x] 5.2 Record in `lat.md/constraints.md` the constraint "Obsidian search syntax" (source: the
      Obsidian help page), with `constrains::` edges to `[[openspec:search-query#Combining terms]]`
      and `[[openspec:search-query#Operators]]` `{strength: should}`.
- [x] 5.3 Record in `lat.md/decisions.md`, as `Decision` sections with `motivated_by::` edges to
      the constraints and decisions named in `design.md`: "Search query modeled after Obsidian",
      "Query and filter controls stay separate", "Queries test one task at a time", "Query tree with
      a canonical text" (motivated_by "Read leniently, write canonically"), "Unreadable terms are
      error nodes", "Queries with problems match leniently in the view", "Exact tags in queries" (with `-contradicts::` to "Obsidian search syntax"),
      "Due means the deadline in queries" and "English operator names". Use only edge names `tg ontology` lists.
- [x] 5.4 Update `lat.md/view.md` ("Filters", "Header", "Phone layout") and
      `lat.md/architecture.md` ("Parsers": the query module and the shared date values), and add
      `search-query` to the `openspec:` frontmatter of the file that explains it.
- [x] 5.5 Mention the two behavior changes (several words, special characters) in the release
      notes.

## 6. Checks

- [x] 6.1 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 6.2 In real Obsidian (see `docs/agents/testing-in-obsidian.md`): type the example queries of
      `docs/search-syntax.md` on "All", "My day" and "Matrix"; check the problem line, the operator
      list with mouse and keyboard, Escape, a Chinese input method composing inside a phrase, and
      the phone layout in a narrow window.
- [ ] 6.3 Measure typing a query in "All" with a few thousand tasks before and after (see
      `docs/agents/performance.md`); matching must not be the visible cost.
- [x] 6.4 Run `tg check`, `tg ontology check`, and `tg trace search-query --gaps`,
      `tg trace main-view --gaps` and `tg trace memos --gaps`, and close every gap they report.

## 7. The filter as a search text

- [x] 7.1 Add `status:in-progress`, `status:waiting`, `is:favorite`, `has:context` and `goal-self:`.
- [x] 7.2 Convert the whole filter into a search text and back (`src/view/filterQuery.ts`), with a
      test that compares the shown tasks for random filters.
- [x] 7.3 Record what differs in `docs/internals/inconsistencies-and-limitations.md`.
