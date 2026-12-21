## Why

Quick add knows `this friday` and `next friday`, but not `coming friday` / `kommenden Freitag`, and the
keyword help shows only some of these forms. `next friday` also means "this friday + 7 days", so on a
Saturday it skips the Friday of the next calendar week: `next friday` on Saturday 2026-12-05 gives
2026-12-18, not 2026-12-11.

## What Changes

- `coming friday` (English) and `kommenden` / `kommender` / `kommende Freitag` (German) give the next
  such weekday after today: 1–7 days ahead, never today, like `coming weekend`.
- **BREAKING** `next friday`, `下周五` and `nächsten Freitag` give that weekday in the next calendar week,
  with weeks running from Monday to Sunday (as in the weekly statistics). On a Saturday `下周一` now gives
  the coming Monday (2 days ahead) instead of the one after it; on a Sunday `next monday` is tomorrow.
- `next weekend` / `下周末` / `nächstes Wochenende` stay the same as `next saturday`, so on a Sunday they
  now give the Saturday 6 days ahead instead of 13.
- The English keyword help lists `next friday`, `this friday` and `coming friday` (and the "English description" scenario names `every 3 weeks`, the example the help really shows, instead of `every 2 weeks`); the German one lists
  `nächsten freitag`, `diesen freitag` and `kommenden freitag`. `nächster freitag` is recognized but not
  listed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: "Dates", "Weekday dates", "Keyword help in the settings" and "German keywords and
  formats".

## Impact

- Requirements: [[openspec:quick-add-parsing#Dates]], [[openspec:quick-add-parsing#Weekday dates]],
  [[openspec:quick-add-parsing#Keyword help in the settings]] and
  [[openspec:quick-add-parsing#German keywords and formats]] (modified).
- Code: the keyword table, examples and weekday dates in `src/parser/quickAdd.ts`.
- lat.md: [[lat.md/task-lifecycle#Task lifecycle#Rescheduling]] describes `next weekend`.
- Tests: quick-add fixtures and UI tests for the changed and new scenarios.
