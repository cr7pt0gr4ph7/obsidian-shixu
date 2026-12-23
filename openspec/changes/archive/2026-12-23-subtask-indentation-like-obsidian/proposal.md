## Why

Obsidian's own setting "Indent using tabs" already says how lists in the vault are indented. Users who turned
it off had to choose the same indentation again for the plugin's lists.

## What Changes

- "Subtask indentation" gets the choice "Like Obsidian", which is the new default: one tab while Obsidian's
  "Indent using tabs" is on, four spaces while it is off. A change in Obsidian applies to the next save.
- A saved choice stays as it is. As before, no file is rewritten by a settings change.

## Impact

- `src/store.ts`, `src/settings.ts`, `src/settings-view.ts`, `src/main.ts`, locales
- Modifies [[openspec:task-file-format#Subtask indentation]], [[openspec:settings#Markdown format settings]] and
  the indentation named in [[openspec:task-clipboard#Clipboard text of tasks]]
- lat.md: [[decisions#Subtask indentation follows the editor]], bound by
  [[decisions#Settings never rewrite list files]] and [[constraints#Editor settings are not in Obsidian's public API]]
