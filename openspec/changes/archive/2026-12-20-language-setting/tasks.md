## 1. Language selection

- [x] 1.1 Save a "Language" choice (`obsidian`, `en`, `zh`) and apply it when the plugin loads, before any text is translated
- [x] 1.2 Translate texts that modules built once at load (weekday names, sections, quick filters, list icons, default folders and field names) when they are read
- [x] 1.3 Apply a changed language at once: re-register the commands, update the ribbon tooltip, rebuild open views and the settings tab
- [x] 1.4 Annotate the code with `@tg: implements:: [[openspec:localization#Language setting]]`

## 2. Settings

- [x] 2.1 Add the "Language" dropdown at the top of "General" with "Same as Obsidian (…)", "English" and "中文"
- [x] 2.2 Add its texts in English and Chinese

## 3. Docs and tests

- [x] 3.1 UI tests for every scenario of "Language setting" and the changed "General section", annotated with `@tg: verifies::`
- [x] 3.2 Update lat.md (interface language, settings, a decision on applying the language at once)
- [x] 3.3 Run `tg check`, `tg ontology check` and `tg trace localization --gaps`, then archive the change
