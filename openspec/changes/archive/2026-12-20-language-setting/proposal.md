## Why

The plugin's interface language always follows Obsidian's language. Users who run Obsidian in one
language but want Quiet Tasks in another (e.g. an English Obsidian with Chinese task lists, or a Chinese
Obsidian shared with English-speaking colleagues) have no way to change it.

## What Changes

- A new "Language" setting at the top of "General" in the settings tab. It defaults to
  "Same as Obsidian", which shows the language that currently stands for in parentheses (e.g.
  "Same as Obsidian (English)"), and offers every interface language under its own name
  ("English", "中文").
- A chosen language applies at once: open Quiet Tasks views, the settings tab, the commands and the ribbon
  button are shown in it without reopening anything or restarting Obsidian. It is saved and applied
  again when the plugin loads.
- Changing the language never changes saved folders, field names or quick-add languages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `localization`: "Interface language" follows the new setting, and Obsidian's language only with
  "Same as Obsidian"; new requirement "Language setting".
- `settings`: "General settings" starts with "Language".

## Impact

- Requirements: [[openspec:localization#Interface language]] (modified),
  [[openspec:settings#General settings]] (modified) and the new "Language setting".
- Bound by [[constraints#Obsidian language is read at load]] (Obsidian's own language still needs a
  restart) and [[decisions#Freeze defaults on first launch]] (switching the plugin's language keeps
  the saved folders and field names).
- Code: language selection in `src/i18n.ts`, the setting in `src/settings.ts` and
  `src/settings-view.ts`, re-registering commands in `src/main.ts`, rebuilding open views in
  `src/view/view.ts`; texts that were translated once when a module loaded (weekday names, sidebar
  sections, quick filters, list icons, default folders and field names) are translated when read.
- lat.md: [[lat.md/settings#Settings and language#Interface language]] and
  [[lat.md/settings#Settings and language#Settings]]; a new decision on applying the language at once.
- Tests: `test/ui/localization.test.ts` and `test/ui/settings.test.ts`.
