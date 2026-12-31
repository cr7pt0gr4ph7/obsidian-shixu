## Why

Only some fields could be written with a name instead of an emoji, and one setting switched all of them. Dates, time
and repeat rule had no names at all, although Dataview and the Tasks plugin define names for most of them.

## What Changes

- Dates, time and repeat rule can also be written as fields: `[created::…]`, `[start::…]`, `[scheduled::…]` (the date),
  `[due::…]` (the deadline), `[time::…]`, `[repeat::…]`, `[completion::…]` and `[cancelled::…]`. Both forms are always
  read, and the names can be changed.
- The page "Field names" has a toggle for each field with an emoji that chooses the form that is written.
- "Use emoji shorthands" on that page switches all toggles with "Enable for all" and "Disable for all". It replaces the
  setting "Emoji shorthands" under "Task lines".
- The move from Shixu turns its setting "Emoji shorthands" into the toggles of the fields it applied to.

## Impact

- `packages/task-parser` (field names, reading and writing task lines), `packages/task-query` (date fields in square
  brackets), `packages/plugin` (settings, move from Shixu), the quick add box of the website, locales
- Specs: task-file-format, settings, shixu-migration; wording in localization, task-capture, task-dependencies,
  task-links and waiting-for
