## 1. Unknown fields

- [ ] 1.1 In `parseTaskLine` (`packages/plugin/src/store.ts`), set aside every `[name::value]` that no field accepts before
      other attributes are read, and put it back into the title unchanged. Annotate with
      `@tg: implements:: [[openspec:task-file-format#Unknown fields are kept whole]]`.
- [ ] 1.2 Unit tests for the scenarios of that requirement (the last one with 3.4), each annotated with `@tg: verifies::`.
      Verify: the existing parser tests pass unchanged.

## 2. Registry and host

- [ ] 2.1 Add `packages/plugin/src/extensions/` with the interfaces of `interfaces.ts`, the registry (sorted, cached
      arrays; duplicate ids throw) and the host (collect, publish once, `onReady`, `onSwitchOff`, unload, `failed`). Annotate with
      `@tg: implements::` for `[[openspec:extension-system#Switching a feature off and on]]` `{confidence: partial}`,
      `[[openspec:extension-system#Data of a feature that is off]]`,
      `[[openspec:extension-system#Stable order]]` and `[[openspec:extension-system#Feature that fails]]`.
- [ ] 2.2 Add the guard for calls into extensions, with one log entry per extension.
- [ ] 2.3 Unit tests: the same published lists for every load order; an empty reader during `setup()`; nothing left after
      unloading; a `setup()` that throws publishes nothing.
- [ ] 2.4 Load the host in `main.ts` before the lists are read for the first time, and refresh open views on `onChange`.

## 3. The core on the extension points

- [ ] 3.1 Replace the comparisons with section names in `packages/plugin/src/` by `SectionTraits`, without a visible change.
      Verify: `npm test` passes unchanged.
- [ ] 3.2 Register the existing sections and sidebar groups through `section` and `sidebar-group`; build the sidebar, the
      body, the counts, the section cycle and "Default view" from them.
- [ ] 3.3 Register the existing row details through `task-row-item`. Verify: measure drawing a list of 500 tasks before and
      after.
- [ ] 3.4 Add `TaskNode.fields` and move `estimate` and `spent` behind `task-field`, including `keepOn` for the clipboard, the
      next occurrence and task capture. Keep both on the API's task objects. Read the lists again when the point changes.
- [ ] 3.5 Test with a field that exists only in the tests: read the fixtures with it, unload it, edit and save, load it again;
      every value is still there. Annotate with
      `@tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Field of a feature that is not available]]`.

## 4. Focus timer

- [ ] 4.1 Add the points `header-item`, `task-menu-item`, `detail-section`, `command`, `view-key`, `settings-group`, `status-bar`,
      `task-lifecycle` and `task-timer`, and move the existing code of the timer behind them.
- [ ] 4.2 Make the timer the sub-plugin `focus-timer`; remove its imports from the core, `ctx.focus`, `store.onClose` and
      `store.onRemove`. Verify: nothing outside its folder imports `focus/` except the list of sub-plugins.
- [ ] 4.3 Stop and record a session in `onSwitchOff`. Annotate with
      `@tg: implements:: [[openspec:focus-timer#Session when the focus timer is switched off]]`, and the sub-plugin's `setup()`
      with `@tg: implements:: [[openspec:focus-timer#Switching the focus timer off]]`.
- [ ] 4.4 Tests for each scenario of both requirements, annotated with `@tg: verifies::`.

## 5. Memos

- [ ] 5.1 Make "Memos" the sub-plugin `memos` with its section, header actions, command and settings. The memo folder stays
      excluded from the lists in the store.
- [ ] 5.2 Fall back to "My day" and keep the saved "Default view"; reject `api.open({ section: "memos" })` while it is off.
      Annotate with `@tg: implements::` for `[[openspec:memos#Switching Memos off]]` and `[[openspec:memos#View without Memos]]`.
- [ ] 5.3 Tests for each scenario of both requirements, annotated with `@tg: verifies::`.

## 6. Settings

- [ ] 6.1 Add `disabledFeatures` and the group "Features", in English and Chinese, for Obsidian before and since 1.13. Show a
      feature that failed as not started. Annotate with `@tg: implements:: [[openspec:settings#Features settings]]`.
- [ ] 6.2 Apply a switch at once, also when it arrives by sync.
- [ ] 6.3 Tests for each scenario of `[[openspec:settings#Features settings]]` and of the four requirements of
      `extension-system`, annotated with `@tg: verifies::`.

## 7. Documentation and checks

- [ ] 7.1 Record the design's decisions in `lat.md/decisions.md` with typed edges (`motivated_by::`, `constrains::`), and update
      [[lat.md/decisions#Decisions#Timer owned by the plugin]].
- [ ] 7.2 Describe the extension system in `lat.md/architecture.md`, list `extension-system` in its `openspec:` frontmatter, and
      update the sections named in the proposal under "Impact".
- [ ] 7.3 Describe the group "Features" in the README, and unknown fields in `docs/file-format.md`.
- [ ] 7.4 In real Obsidian, on desktop and with a phone-sized window: switch both features off and on with the view open, with a
      running session and with an unsaved memo.
- [ ] 7.5 Run `tg check`, `tg ontology check` and `tg trace <capability> --gaps` for `extension-system`, `task-file-format`,
      `focus-timer`, `memos` and `settings`, and close every gap they report.
