## 1. Registry and host

- [x] 1.1 Add `packages/plugin/src/extensions/` with the interfaces of `interfaces.ts`, the registry (sorted, cached
      arrays; duplicate ids throw) and the host (collect, publish once, `onReady`, `onSwitchOff`, unload, `failed`). Annotate with
      `@tg: implements::` for `[[openspec:extension-system#Switching a feature off and on]]` `{confidence: partial}`,
      `[[openspec:extension-system#Data of a feature that is off]]`,
      `[[openspec:extension-system#Stable order]]` and `[[openspec:extension-system#Feature that fails]]`.
- [x] 1.2 Add the guard for calls into extensions, with one log entry per extension.
- [x] 1.3 Unit tests: the same published lists for every load order; a reader without them during `setup()`; nothing left after
      unloading; a `setup()` that throws publishes nothing.
- [x] 1.4 Load the host in `main.ts` before the lists are read for the first time, and refresh open views on `onChange`.

## 2. The core on the extension points

- [x] 2.1 Replace the comparisons with section names in `packages/plugin/src/` that ask what a section can do by
      `SectionTraits`, without a visible change. Those about one board of the core stay.
      Verify: `pnpm test` passes unchanged.
- [x] 2.2 Register the existing sections and sidebar groups through `section` and `sidebar-group`; build the sidebar, the
      body, the counts and the section cycle from them.
- [ ] 2.3 Register the existing row details through `task-row-item`. Verify: measure drawing a list of 500 tasks before and
      after.
- [ ] 2.4 Add `TaskNode.fields` and move `estimate` and `spent` behind `task-field`, including `keepOn` for the clipboard, the
      next occurrence and task capture. `isReadField` and `PlaceholderKey` follow the published fields; a placeholder is kept
      by the core and never passed to an extension. Annotate with
      `@tg: implements:: [[openspec:task-file-format#Fields of a feature that is not available]]`. Keep both on the API's task objects. Read the lists again when the point changes.
- [ ] 2.5 Test with a field that exists only in the tests: read the fixtures with it, unload it, edit and save, load it again;
      every value and placeholder is still there. Also change a task between unloading and reading the lists again. Annotate the
      test of each scenario of `[[openspec:task-file-format#Fields of a feature that is not available]]` with `@tg: verifies::`.

## 3. Focus timer

- [ ] 3.1 Add the points `header-item`, `task-menu-item`, `detail-section`, `command`, `view-key`, `settings-group`, `status-bar`,
      `task-lifecycle` and `task-timer`, and move the existing code of the timer behind them.
- [ ] 3.2 Make the timer the sub-plugin `focus-timer`; remove its imports from the core, `ctx.focus`, `store.onClose` and
      `store.onRemove`. Verify: nothing outside its folder imports `focus/` except the list of sub-plugins.
- [ ] 3.3 Stop and record a session in `onSwitchOff`. Annotate with
      `@tg: implements:: [[openspec:focus-timer#Session when the focus timer is switched off]]`, and the sub-plugin's `setup()`
      with `@tg: implements:: [[openspec:focus-timer#Switching the focus timer off]]`.
- [ ] 3.4 Tests for each scenario of both requirements, annotated with `@tg: verifies::`.

## 4. Memos

- [ ] 4.1 Make "Memos" the sub-plugin `memos` with its section, header actions, command and settings. The memo folder stays
      excluded from the lists in the store.
- [ ] 4.2 Offer only the registered sections as "Default view" in the settings. Fall back to "My day" and keep the saved "Default view"; reject `api.open({ section: "memos" })` while it is off.
      Annotate with `@tg: implements::` for `[[openspec:memos#Switching Memos off]]` and `[[openspec:memos#View without Memos]]`.
- [ ] 4.3 Tests for each scenario of both requirements, annotated with `@tg: verifies::`.

## 5. Settings

- [ ] 5.1 Add `disabledFeatures` and the group "Features", in English and Chinese, for Obsidian before and since 1.13. Show a
      feature that failed as not started. Annotate with `@tg: implements:: [[openspec:settings#Features settings]]`.
- [ ] 5.2 Apply a switch at once, also when it arrives by sync.
- [ ] 5.3 Tests for each scenario of `[[openspec:settings#Features settings]]` and of the four requirements of
      `extension-system`, annotated with `@tg: verifies::`.

## 6. Documentation and checks

- [ ] 6.1 Record the design's decisions in `lat.md/decisions.md` with typed edges (`motivated_by::`, `constrains::`), and update
      [[lat.md/decisions#Decisions#Timer owned by the plugin]].
- [ ] 6.2 Describe the extension system in `lat.md/architecture.md`, list `extension-system` in its `openspec:` frontmatter, and
      update the sections named in the proposal under "Impact".
- [ ] 6.3 Describe the group "Features" in the README, and what happens to the fields of a feature that is off in `docs/file-format.md`.
- [ ] 6.4 In real Obsidian, on desktop and with a phone-sized window: switch both features off and on with the view open, with a
      running session and with an unsaved memo.
- [ ] 6.5 Run `tg check`, `tg ontology check` and `tg trace <capability> --gaps` for `extension-system`, `task-file-format`,
      `focus-timer`, `memos` and `settings`, and close every gap they report.
