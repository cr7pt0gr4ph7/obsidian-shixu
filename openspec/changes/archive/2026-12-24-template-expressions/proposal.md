## Why

Templates can only shift a date by days or weeks in a placeholder (`{{date-14d}}`). They need calculations with dates,
times and lengths, and messages a user understands when an expression is wrong.

## What Changes

- **Expressions** with numbers, dates, times, durations, texts and booleans, arithmetic and comparison operators, parentheses, fields, and
  the functions `round`, `floor`, `ceil` and `startof…`/`endof…` for weeks, months and years.
- **Formats** after `:` for dates and times (`date - 1d:D MMM`), as in Obsidian's Templates plugin.
- **Evaluation is pure** and reads values only through the fields it is given; the current date is a field like any other.
- **Setting "Week starts on"** for `startofweek` and `endofweek`.

Not part of this change: filling in the placeholders of templates with these expressions (see the change
`template-placeholder-expressions`), and using the first day of the week on boards and in statistics.

## Capabilities

### New Capabilities

- `template-expressions`: the syntax, the calculations and the error messages.

### Modified Capabilities

- `settings`: new requirement "Week start setting"; "General settings" lists it.

## Impact

New package `packages/expression-parser/` with the dependency `temporal-polyfill`; `settings/index.ts`, `settings/view.ts`,
`parser/templateExpressions.ts` in the plugin.
