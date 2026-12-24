## Why

Templates could only shift a date by days or weeks and insert the time or the list's name. Template expressions can
calculate with dates, times and lengths, but templates did not use them.

## What Changes

- **Placeholders are expressions** (`{{endofmonth(date)}}`, `{{date + 1M:D MMM}}`) with the fields `date`, `time` and
  `title`, in titles, notes and text and after date markers. Placeholders of existing templates keep working.
- **Placeholders for the time**: `⏰ {{time+1h}}`.
- **A notice says why** a placeholder has no value. It stays as written, as before.
- **The template's day** for a given day is found for every date expression, not only for shifts by days.

## Capabilities

### Modified Capabilities

- `templates`: new requirements "Time placeholders" and "Placeholders without a value"; "Date placeholders", "Text
  placeholders", "The template's day" and "New list from a template" cover expressions.
- `new-task-dialog`: "Templates in the dialog" fills in calculated dates and the time.

## Impact

`parser/templatePlaceholders.ts`, `features/templates/templates.ts`, `view/templates.ts`, `view/AddRow.svelte` and
`view/modals/AddTask.svelte`. The plugin's bundle now includes the evaluator and `temporal-polyfill`.
