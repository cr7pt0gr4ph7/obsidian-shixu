## Why

The plugin gets a new name: "Shixu" (时序) becomes "Quiet Tasks". The name should be the same everywhere
a user, a script or a contributor meets it, and existing users should keep their settings and history.

## What Changes

- **BREAKING** The plugin is named "Quiet Tasks" in every interface language and has the id
  `quiet-tasks` instead of `shixu`. Obsidian treats it as a new plugin: hotkeys have to be bound again
  and scripts use `app.plugins.plugins["quiet-tasks"]`.
- **BREAKING** Links are `obsidian://quiet-tasks?…`; `obsidian://shixu` links are no longer handled.
- **BREAKING** The list figures are `tasks-open`, `tasks-done`, `tasks-progress`, `tasks-next-due` and
  `tasks-last-done` instead of `shixu_open` etc. Old properties stay in the files, not updated.
- **BREAKING** CSS classes and variables start with `qx-` instead of `sx-`. New block ids too; existing
  `^sx-…` block ids keep working.
- New vaults get the folders `Projects/Tasks`, `Projects/Goals`, `Projects/Memos` and
  `Projects/Focus log.md`; with a Chinese interface the same Chinese names as before under
  `Quiet Tasks/` instead of `时序/`. Saved folders do not change.
- On its first start the plugin copies the settings, the deleted tasks file, the activity log and the
  focus timer of the old plugin.
- In the code, the prefix of classes and types is `Qx` instead of `Shixu`.

## Capabilities

### New Capabilities

- `shixu-migration`: what is carried over from the old id. Temporary.

### Modified Capabilities

- `obsidian-links`, `list-figures`, `settings`, `localization`, `task-lists`, `memos`, `goals`: the new
  link action, figure names and default folders.
- All other capabilities and changes, archived ones included: only the name in their text.

## Impact

- Everything under `packages/plugin/`, `README.md`, `docs/`, `lat.md/` and `openspec/`.
- The GitHub repository keeps its name.
