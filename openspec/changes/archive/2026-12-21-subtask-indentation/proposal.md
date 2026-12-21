## Why

Subtasks were always written two spaces deeper than their task. Other tools and editors often indent
Markdown lists with four spaces or a tab, so lists saved by the plugin did not match the rest of a
user's vault. The settings section "Markdown fields" also holds format options, not only field names.

## What Changes

- A new dropdown "Subtask indentation" under the Markdown settings: "2 spaces", "4 spaces" or "1 tab".
  It decides how each level of subtasks is written ("1 tab" by default, which differs from the two
  spaces written before); any indentation is still read. Changing it rewrites
  no file: a list takes the new indentation the next time it is saved.
- The settings section "Markdown fields" is renamed "Markdown settings".

## Impact

- `serializeTask` and `setSubtaskIndent` in `src/store.ts`
- `src/settings.ts`, `src/settings-view.ts`, `src/main.ts`, locales
- Specs: task-file-format (new "Subtask indentation", "Writing task lines"), settings ("Markdown format settings")
