## 1. File format for blockers

- [ ] 1.1 Add the blocked-by field name (`blockedBy`, `受阻于`) to the settings, their defaults,
      loading and validation, and to the "Field names" page. Verify: unit tests for "Blocked-by
      field name"; the settings tests still pass.
- [ ] 1.2 Read blockers in `parseTaskLine` (field and `⛔` link form, both on one line, links kept
      as written, `⛔` without a link left in the title, a custom repeat rule ending before `⛔`).
      Verify: unit tests for every scenario of "Blocked-by links in a task line".
- [ ] 1.3 Write blockers in `serializeTask` after `[order::N]`, by "Use emoji shorthands". Verify:
      unit tests for "Writing blocked-by links".
- [ ] 1.4 Leave blockers off the next occurrence of a repeating task. Verify: the scenario "Next
      occurrence without blockers".

## 2. Blocked state

- [ ] 2.1 Check against the Obsidian API what the metadata cache reports for a task line with a
      block id (task character, block id and its case, nested items), in real Obsidian (see
      `docs/agents/testing-in-obsidian.md`), and extend the `obsidian` test stub accordingly.
- [ ] 2.2 Add a module that resolves blocker links (lists from the store, other notes from the
      metadata cache) and computes, once per change, which tasks are blocked, by which open
      blockers, which blockers are unknown and which are circular. Verify: unit tests for
      "Blockers and blocked tasks".
- [ ] 2.3 Recompute when a list changes and when the cache reports a change of a linked note.
      Verify: the scenario "Blocker in an ordinary note".
- [ ] 2.4 Add the shared check for "Actionable tasks" (waiting is added in 5.2). Verify: unit tests
      for "Actionable tasks".

## 3. Creating and showing dependencies

- [ ] 3.1 A suggestion input for tasks (same list first, exclusions, no circular choice) and the
      "Blocked by…" dialog; generate block ids; write both tasks in one undo step. Verify: tests
      for "Choosing blockers".
- [ ] 3.2 "Blocked by…" in the task menu. Verify: the changed scenarios of "Task menu".
- [ ] 3.3 "Blocked by" and "Blocks" rows in the detail drawer, with chips, remove buttons, "Not
      found" and "Circular". Verify: component tests for "Blockers in the detail drawer".
- [ ] 3.4 The lock in the row meta with its tooltip. Verify: component tests for "Lock mark on
      blocked rows"; measure that switching to "All" is not slower (see
      `docs/agents/performance.md`).
- [ ] 3.5 The notice after completing, failing or deleting a blocker. Verify: tests for "Notice
      when a task is unblocked".
- [ ] 3.6 Remove links when a blocker is deleted and rewrite them when it moves to another list,
      in the same undo step. Verify: tests for "Blockers when tasks are deleted, moved or repeated".

## 4. Actionable tasks on the boards

- [ ] 4.1 Quick filter "Actionable" on the list boards. Verify: the scenario "Actionable filter".
- [ ] 4.2 Toggle "Actionable" in the matrix filters, cleared by "Reset". Verify: tests for
      "Actionable filter in the matrix".
- [ ] 4.3 Count only actionable tasks in the "My day" badge. Verify: the scenario "My day counts
      actionable tasks only".
- [ ] 4.4 Leave blocked tasks out of auto-postpone. Verify: the scenarios "Blocked task keeps its
      date" and "Unblocked task is postponed again".

## 5. Waiting fields

- [ ] 5.1 Add the waiting and since field names (`waiting`/`等待`, `since`/`始于`) to the settings
      and the "Field names" page. Verify: unit tests for "Waiting field names".
- [ ] 5.2 Read and write the two fields, with several people, and count waiting tasks as not
      actionable; leave them off the next occurrence of a repeating task and out of auto-postpone.
      Verify: unit tests for "Waiting fields in a task line" and the scenario "Waiting task keeps
      its date".
- [ ] 5.3 Group entries into people (resolved note or name without case). Verify: unit tests for
      "People".
- [ ] 5.4 A suggestion input for people and the "Waiting for…" dialog and menu entry. Verify: tests
      for "Marking a task as waiting".
- [ ] 5.5 "Follow up" and "Answer received" in the task menu. Verify: tests for "Follow up and
      answer received" and the scenario "Menu of a waiting task".
- [ ] 5.6 The "Waiting for" row in the detail drawer. Verify: component tests for "Waiting in the
      detail drawer".
- [ ] 5.7 The hourglass mark in the row meta. Verify: component tests for "Waiting mark on rows".

## 6. "Waiting for" section

- [ ] 6.1 Add the section to `SECTIONS` and the sidebar with its count. Verify: the changed
      scenarios of "Sections", "Section entries and counts" and "Section counts".
- [ ] 6.2 The board: cards per person with heading, ordering, subtasks with their parent, filters
      and the empty state. Verify: component tests for "Waiting for board".
- [ ] 6.3 The phone layout. Verify: tests for "Waiting for board on phones", and a check in real
      Obsidian at a width below 760 pixels.
- [ ] 6.4 English and Chinese texts and styles for everything above. Verify: `test/i18n.test.ts`
      passes.

## 7. Traceability and docs

- [ ] 7.1 Annotate the code implementing each requirement of `task-dependencies` and `waiting-for`,
      the added requirement of `matrix-board` and the modified requirements with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [ ] 7.2 Annotate the test proving each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above it.
- [ ] 7.3 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with typed
      edges: block links instead of Tasks plugin ids (`-contradicts::`
      [[constraints#Tasks plugin task format]]), the two written forms, block ids only on blockers
      (`refines::` [[decisions#Task identity from content]]), blocked as derived state, blockers
      from the metadata cache, the auto-postpone exception (`refines::`
      [[decisions#Auto-postpone overdue tasks]]), waiting as a field, people, and the count of
      "Waiting for" (`-contradicts::` [[decisions#Count top-level tasks in statistics]]).
- [ ] 7.4 Update the lat.md sections that explain the capabilities (`data-model.md`,
      `task-lifecycle.md`, `view.md`, `settings.md`) and list `task-dependencies` and `waiting-for`
      in their `openspec:` frontmatter.
- [ ] 7.5 Run `tg check`, `tg ontology check`, `tg trace task-dependencies --gaps` and
      `tg trace waiting-for --gaps` and close every gap they report.
