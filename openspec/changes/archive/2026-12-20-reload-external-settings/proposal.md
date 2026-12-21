## Why

When the settings file is changed outside the plugin, e.g. by Obsidian Sync, a sync service or on
another device, the plugin keeps the settings it read at startup until Obsidian restarts. Worse, the
next change made in the plugin saves the old settings over the synced ones.

## What Changes

- The plugin loads `data.json` again when Obsidian reports that it changed outside the plugin
  (Obsidian's `Plugin.onExternalSettingsChange` hook).
- The open view and the open settings tab show the new values right away.
- The task lists are read again if the task folder, memo folder, field names, emoji shorthands or
  the date emoji changed; overdue tasks are postponed after a change of the task folder, as when the
  folder is changed in the settings tab.
- A changed "Language" switches the commands, the ribbon tooltip and open views to the new language,
  as when it is chosen in the settings tab.
- A changed file that cannot be read keeps the current settings. Initial values for settings missing
  from the changed file are used but not saved, so the plugin does not write back to a file that is
  being synced.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `settings`: new requirement "Settings changed outside the plugin".

## Impact

- Requirements: the new [[openspec:settings#Settings changed outside the plugin]].
- Code: `loadSettings()` and `onExternalSettingsChange()` in `src/main.ts`; `refreshIfShown()` in
  `src/settings-view.ts`.
- lat.md: [[lat.md/settings#Settings and language#Settings]].
- Tests: UI tests in `test/ui/settings.test.ts`.
