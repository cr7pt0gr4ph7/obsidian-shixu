## Why

With English enabled, `Call Bob 3:30 pm` gets the time 03:30 and keeps `pm` in the title. The 24-hour
pattern takes `3:30` before the English pattern sees the `pm` after the space. `3:30pm`, `3 pm` and
`3 p.m.` already work, and the parser's own comment names `3:30 pm` as an English form.

## What Changes

- `H:MM am` / `H:MM pm` with a space before `am`/`pm` gives the 12-hour time, like `H:MMpm`.
- "Times" lists `3:30 pm` and gains a scenario for it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: "Times" lists `3:30 pm`.

## Impact

- Requirements: [[openspec:quick-add-parsing#Times]] (modified).
- Code: the order of the time patterns in `src/parser/quickAdd.ts`: the English one runs before the
  24-hour one, as the German `Uhr` pattern already does.
- Tests: the English times in `test/quick-add/fixtures/english.yaml` that were marked as known failures.
