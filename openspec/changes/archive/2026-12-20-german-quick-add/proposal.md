## Why

Quick add understands English and Chinese keywords only. German-speaking users who type
`Bericht morgen 15 Uhr wichtig` get the whole text as the title, with no date, time or priority.

## What Changes

- A third language, German, can be turned on under Settings → "Quick add parsing". It is off by
  default, so new and existing vaults keep English and Chinese only until the user turns it on.
- With German on, quick add recognizes German date, weekday, repeat and priority keywords (e.g.
  `heute`, `morgen`, `übermorgen`, `nächsten Freitag`, `jeden Montag`, `alle 2 Wochen`,
  `wöchentlich`, `wichtig`, `dringend`), with `ae`/`oe`/`ue` spellings for the umlauts.
- German times `15 Uhr`, `9:30 Uhr`, `9.30 Uhr` (with an optional `um` before them) and German dates
  `9.12.` and `9.12.2026` are recognized with German on.
- The German toggle's description lists the German keywords, like the other languages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: "Recognized languages" gains German; new requirement "German keywords and
  formats"; "Keyword help in the settings" gains a German scenario.
- `settings`: "Initial and saved quick-add languages" states that German starts off; "Quick add
  settings and help" gains the German toggle.

## Impact

- Requirements: [[openspec:quick-add-parsing#Recognized languages]] (modified),
  [[openspec:quick-add-parsing#Keyword help in the settings]] (modified),
  [[openspec:settings#Initial and saved quick-add languages]] (modified),
  [[openspec:settings#Quick add settings and help]] (modified), and the new
  "German keywords and formats".
- Code: the keyword table, examples and German time and date patterns in
  `src/parser/quickAdd.ts`; the default languages in `src/settings.ts`; the toggle label in
  `src/locales/en.json` and `src/locales/zh.json`.
- lat.md: [[lat.md/task-lifecycle#Task lifecycle#Creating a task#Quick add]] names the languages.
- Tests: parser unit tests and UI tests in `test/ui/quick-add-parsing.test.ts` and
  `test/ui/settings.test.ts`.
