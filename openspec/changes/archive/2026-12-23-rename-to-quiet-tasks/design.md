## Context

Obsidian ties the plugin's folder, its hotkeys and its API path to the plugin id, so a new id is a new
plugin to Obsidian. List files, goals and memos are ordinary notes at saved paths and need no change.

## Decisions

1. **No fallback for old links and figure names.** Users change them once; the plugin does not keep code
   for both. See [[lat.md/decisions#Decisions#Named Quiet Tasks, prefixed Qx]].
2. **The migration is one module with one call.** `src/migration/shixu.ts` is the only code that knows the
   old names and is meant to be deleted. It runs while there are no saved settings, copies instead of
   moving and saves the settings last. See
   [[lat.md/decisions#Decisions#Shixu migration in one removable module]].
3. **Hyphens in figure names.** A Bases formula reads `tasks-open` as a subtraction, so the dashboard
   writes `note["tasks-open"]` in expressions.
4. **Older Chinese folders are still recognized.** Vaults with `时序/事项` or `时序/备忘录` and no saved
   settings keep using them, and the Shiguangxu import tool still writes there.
5. **The text of archived changes uses the new name.** Only this change names the old one.

## Risks / Trade-offs

- Both plugins enabled at once would edit the same files: the README asks users to disable Shixu first.
