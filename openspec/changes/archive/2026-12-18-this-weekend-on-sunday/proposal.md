## Why

On a Sunday, `this weekend` in quick add gives the next Saturday, six days later. But Sunday is
still part of this weekend, so the user means today. `weekend` / `周末` are more open and keep
pointing at the coming Saturday. Chinese has no word for "this weekend" yet.

## What Changes

- `this weekend` gives today on a Sunday. On other days it gives the same date as before: the coming
  Saturday, or today on a Saturday.
- New Chinese keywords `本周末` and `这周末` behave exactly like `this weekend`.
- `weekend` and `周末` don't change: on a Sunday they still give the next Saturday. The drawer's
  "Weekend" button doesn't change either.
- The keyword help in the settings lists `本周末` and `这周末`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: "Dates" splits `this weekend` from `weekend` and defines it on a Sunday.

## Impact

- Requirements: [[openspec:quick-add-parsing#Dates]] (modified).
  [[openspec:quick-add-parsing#Keyword help in the settings]] lists the new Chinese words with no
  change to its text.
- Code: the keyword table and date detection in `src/parser/quickAdd.ts`. `this weekend` must be
  matched before `weekend`, which it contains.
- lat.md: [[lat.md/task-lifecycle#Task lifecycle#Rescheduling]] gains a sentence on `this weekend`.
- Tests: UI tests in `test/ui/quick-add-parsing.test.ts`.
