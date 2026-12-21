## 0. Prerequisites

- [x] 0.1 `rename-section-keys` is implemented. Verify: `src/view/sections.ts` exports the section
      names `all`, `matrix`, ...
- [x] 0.2 Check whether the capture and links work has already added the shared entry points (add
      from quick-add text with defaults and the default-list rule, open a section / list / task,
      parse and build a task reference). Use them if so; otherwise add them here in a module both
      can use (e.g. `src/entry.ts`), not inside `src/api.ts`.

## 1. One store

- [ ] 1.1 Reproduce in real Obsidian the case the agent guide records ("the view can hold a different
      store and settings object than the plugin instance"): open the view, disable and enable the
      plugin, compare `view.ctx.store` with `plugin.store`. Write down what was found in the pull
      request.
- [x] 1.2 Make the view, the commands and the API use one `TaskStore` and one settings object, also
      after the plugin was disabled and enabled.
      `@tg: implements:: [[openspec:plugin-api#Shared state with the view]]`.

## 2. Store support

- [x] 2.1 Resolve a reference (`id`, `<list>#^<block id>`, `<list>#<title>`, `{ list, title }`, a
      task object) to a task, with the "one match / one open match / ambiguous" rule.
      `@tg: implements:: [[openspec:plugin-api#Task references]]`.
- [x] 2.2 Write a block id on request: `sx-` plus six characters, unique among the file's block ids
      (also those outside the task section), as one undo step.
      `@tg: implements:: [[openspec:task-file-format#Block ids written on request]]`.
- [x] 2.3 Make sure one event reaches listeners per change step, including after an outside edit was
      read (`scheduleReload` in `src/main.ts`), undo and auto-postpone.
- [x] 2.4 "Already in the asked state" must not write the file or add an undo step (`complete`,
      `setStatus`, `pin`, `update` with unchanged values).

## 3. The API

- [x] 3.1 Add `src/api.ts`: `createApi(plugin)` returns the object with `version` and the twelve
      functions; set `plugin.api` in `onload` and remove the callbacks in `onunload`.
      `@tg: implements:: [[openspec:plugin-api#API object]]` and
      `@tg: implements:: [[openspec:plugin-api#Stability]]`.
- [x] 3.2 Convert a `TaskNode` to a task object (deep copy, public names, `ref`, `parent`, `path`).
      `@tg: implements:: [[openspec:plugin-api#Task objects]]`.
- [x] 3.3 `addTask` in both forms, with validation and the default list.
      `@tg: implements:: [[openspec:plugin-api#Adding tasks]]`.
- [x] 3.4 `tasks` with all filters; reuse `taskCoversDate`, `isUnscheduled`, `matchesText` and the
      view's tag matching, moving them out of the view's modules where they depend on the view
      context. `@tg: implements:: [[openspec:plugin-api#Querying tasks]]`.
- [x] 3.5 `get`, `complete`, `setStatus`, `update`, `remove` through the store's existing
      operations (`toggle`, `update`, `postpone`, `moveTask`, `setShelved`, `remove`), validating
      `changes` before anything is written; several changed fields in one `update` are one undo
      step. `@tg: implements:: [[openspec:plugin-api#Changing tasks]]`.
- [x] 3.6 `pin`. `@tg: implements:: [[openspec:plugin-api#Pinning a task]]`.
- [x] 3.7 `open` for a section, a list and a task (select, open the drawer, expand the parent, show
      the task even when "Hide completed" would hide it).
      `@tg: implements:: [[openspec:plugin-api#Opening the view from a script]]`.
- [x] 3.8 `on("change")` with unsubscribe and guarded callbacks.
      `@tg: implements:: [[openspec:plugin-api#Change event]]`.
- [x] 3.9 The error type with `code`. `@tg: implements:: [[openspec:plugin-api#Errors]]`.
- [x] 3.10 Type declarations for script authors (`ShixuApi`, `ShixuTask`, `ShixuTaskQuery`, ...),
      exported from `src/api.ts` and copied into the README's reference.

## 4. Tests

- [x] 4.1 One test per scenario of `plugin-api`, against an in-memory vault (and a mounted view
      for "Opening the view from a script" and "Shared state with the view"), each annotated with
      `@tg: verifies:: [[openspec:plugin-api#<Requirement>#<Scenario>]]` directly above the test
      call. Use a fixed "now".
- [x] 4.2 File-change fixtures (`test/file-changes/fixtures/`) for `pin`, `update` with several
      fields, `remove` and their undo; tests for the five scenarios of
      `task-file-format` "Block ids written on request", annotated with
      `@tg: verifies:: [[openspec:task-file-format#Block ids written on request#<Scenario>]]`.
- [x] 4.3 A test that fails when a member of the API or a field of the task object is removed or
      renamed (the member and field names as a fixture).
- [x] 4.4 Run `npx vitest run` and `npm run build`. Both pass.

## 5. Documentation

- [x] 5.1 README, "API for scripts" (English, and a Chinese version in the Chinese part): how to
      reach the API and check that the plugin is enabled, the reference (functions, task fields,
      query filters, references, error codes, what is stable), the note that every function
      except `on` needs `await`, and these recipes, each tried in real Obsidian with the named
      plugin: a QuickAdd user script that asks for a task and adds it to a list; a Templater
      template that lists today's open tasks in the daily note; a Templater template that adds a
      task with a link back to the current note; a Dataview JS block that renders the open tasks of
      a list and redraws on the change event (unsubscribing when the block is unloaded).
      *Written; the recipes were not tried in real Obsidian with QuickAdd, Templater and Dataview.*
- [x] 5.2 lat.md: a new section for the API (in `lat.md/architecture.md` or a new `api.md`, typed
      to fit `tg ontology`) with `- defines::` edges to the requirements of `plugin-api`, and
      `plugin-api` in the file's `openspec:` frontmatter; update
      [[architecture#Architecture#Plugin entry]] and [[data-model#Data model#Task]] (block ids on
      request, with `- defines:: [[openspec:task-file-format#Block ids written on request]]`).
- [x] 5.3 Record the decisions in `lat.md/decisions.md` (`type: Decision`): "API as a facade of plain
      copies"; "Task references by block id or title" (motivated_by
      [[decisions#Task identity from content]] and
      [[constraints#Vault files change outside the plugin]]); "Block ids only on request" (refines
      [[decisions#Task identity from content]], whose rejected option stays; the title-only
      alternative as a rejected option); "One coarse change event" (motivated_by
      [[constraints#Vault files change outside the plugin]], per-task events as a rejected option);
      "Every API function returns a promise"; "One store for the view and the API". Record the
      constraint "Block id syntax" in `lat.md/constraints.md` (`type: Constraint`, source: Obsidian
      link syntax) with
      `- constrains:: [[openspec:task-file-format#Block ids written on request]] {strength: must}`.
      Use only edge names `tg ontology` lists.
- [ ] 5.4 Update `docs/agents/testing-in-obsidian.md` on `claude/agent-guide` if 1.2 makes its note
      about differing stores obsolete (ask the user before pushing to that branch).

## 6. Check in Obsidian

- [ ] 6.1 In real Obsidian, from the developer console: `ready`, `addTask` in both forms, `tasks`,
      `complete`, `update`, `pin`, `remove`, `open` for a section, a list and a subtask, and the
      change event after an edit in the Markdown editor; then Ctrl+Z in the view after an API
      change; then disable and enable the plugin with the view open and repeat `addTask`.
- [x] 6.2 Run `tg check`, `tg ontology check`, `tg trace plugin-api --gaps` and `tg trace
      task-file-format --gaps` and close every gap they report.
