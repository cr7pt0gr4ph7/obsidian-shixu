## 1. Model and settings

- [x] 1.1 Add `src/contexts.ts`: the context types, matching a task against a context (its own tags
      and its subtasks', case-insensitive, with or without nested tags), normalizing saved contexts,
      and saving, renaming and deleting a context in the settings. Verify: unit tests for "Tasks in
      a context".
- [x] 1.2 Add `contexts`, `activeContext` and the "contexts" sidebar group to the settings and load
      them in `src/main.ts`.

## 2. Filtering and counts

- [x] 2.1 Check the chosen context in `matchesFilters` and in `otherMatches`. Verify: tests for
      "Chosen context narrows every board".
- [x] 2.2 Count only tasks in the chosen context in `sectionCount`, list and folder counts,
      `TaskStore.allTags` (tags and favorites) and `computeStats`. Verify: tests for "Counts in a
      chosen context".

## 3. Sidebar and dialog

- [x] 3.1 "My contexts" group with `+`, entries with counts, click to choose or clear, `×` in the
      heading while one is chosen. Verify: component tests for "My contexts group" and "Choosing a
      context".
- [x] 3.2 Context menu (right-click and `⋯`) with "Edit context" and "Delete context". Verify: tests
      for "Context menu".
- [x] 3.3 The context dialog: name, tag rows with "Include sub-tags" and a remove button, "Add tag",
      tag suggestions, validation. Verify: component tests for "Context dialog".
- [x] 3.4 Color and icon: move the picker of `ListAppearance.svelte` into a shared component, use
      it in the context dialog, show the icon in its color in the sidebar and open "Edit context"
      from it. Verify: tests for "Context color and icon".
- [x] 3.5 "Unassigned" at the end of "My contexts", chosen like a context and saved as a choice of
      its own. Verify: tests for "Unassigned tasks".
- [x] 3.6 Context pills at the end of the filter bar of "All". Verify: tests for "Context pills in
      All".
- [x] 3.7 Drag and drop to reorder the contexts in the sidebar. Verify: tests for "Reorder
      contexts".
- [x] 3.8 Sort toggle (manual, by name, by task count) in the heading of "My contexts", with the
      custom `arrow-down-m` icon. Verify: tests for "Context sort order".
- [x] 3.9 English and Chinese texts and styles. Verify: `test/i18n.test.ts` passes.

## 4. Traceability and docs

- [x] 4.1 Annotate the code implementing each requirement of `contexts` with
      `@tg: implements:: [[openspec:contexts#<Requirement>]]`, and the tests proving each scenario
      with `@tg: verifies:: [[openspec:contexts#<Requirement>#<Scenario>]]`.
- [x] 4.2 Record the design's decisions in `lat.md/decisions.md` with typed edges, add a section on
      contexts to `lat.md/view.md`, list `contexts` in its `openspec:` frontmatter, and mention the
      new settings in `lat.md/settings.md`.
- [x] 4.3 Run `tg check`, `tg ontology check` and `tg trace contexts --gaps` and close every gap.
