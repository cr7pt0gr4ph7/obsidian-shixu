## Why

Quick-add understands `每周` (every week) and `周一` (Monday), but not `每周一` (every Monday), one
of the most common ways to write a weekly task in Chinese. The parser keeps the word from being
split into `每周` + `一`, so nothing is recognized and `每周一` stays in the title. In English,
`every monday` sets only the date to Monday and leaves `every` in the title, without a repeat.

## What Changes

- `每周一` … `每周日` (also `每周天`, `每星期一` … `每星期日` / `每星期天`) set the repeat rule
  `every week` and the date to the next such weekday, or today if it is that weekday.
- With English enabled, `every monday` … `every sunday` do the same.
- The keyword help in the settings lists the new form among its examples.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: new requirement "Weekly repeat on a weekday".

## Impact

- Code: `parseSmartInput` in `src/parser/quickAdd.ts`. A new pattern built from the `every`/`weekly`
  and weekday keyword lists runs before the plain repeat and weekday patterns. The examples in
  `QUICK_ADD_EXAMPLES` gain `每周一` and `every monday`.
- Tests: `test/parser/quickAdd.test.ts`.
- No file format change: the task is written with the existing `🔁 every week` and `📅` attributes.
