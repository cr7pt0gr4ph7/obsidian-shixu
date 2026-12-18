## Why

Quick add knows `weekend` / `周末`, the coming Saturday (today on a Saturday), but there is no way
to say "the weekend after this one". `next weekend`, `coming weekend` and `下周末` are left in the
title. Users who type `next saturday` get the Saturday of the following week; `next weekend` should
mean the same.

## What Changes

- `next weekend`, `下周末` and `下个周末` give the same date as `next saturday` / `下周六`: the
  Saturday of the following week, 7–13 days ahead, also on a Saturday.
- `coming weekend` gives the next Saturday after today: 1–7 days ahead, so on a Saturday it is the
  Saturday a week later. On other days it is the same as `weekend`.
- `weekend`, `this weekend` and `周末` keep their meaning: the coming Saturday, today on a Saturday.
- The new words are listed under dates in each language's keyword help in the settings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: "Dates" gains `next weekend` and `coming weekend`.

## Impact

- Requirements: [[openspec:quick-add-parsing#Dates]] (modified). [[openspec:quick-add-parsing#Keyword help in the settings]]
  lists the new words without a change to its text, since the help is generated from the keyword table.
- Code: the keyword table and date detection in `src/parser/quickAdd.ts`. The new words must be
  matched before `weekend`, which they contain.
- lat.md: [[lat.md/task-lifecycle#Task lifecycle#Rescheduling]] explains what "this weekend" means;
  it gains a sentence on the next and coming weekend.
- Tests: UI tests in `test/ui/quick-add-parsing.test.ts` for the new scenarios.
