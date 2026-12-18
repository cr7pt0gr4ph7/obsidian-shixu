## Why

On a Saturday the "Weekend" quick date button in the task detail drawer sets the date to the next
Friday, six days later. That is neither weekend day. The quick-add word `weekend` / `周末` already
picks today on a Saturday, so the two ways of saying "this weekend" disagree.

## What Changes

- "Weekend" in the detail drawer sets the coming Saturday, or today if today is a Saturday.
- On a Sunday it still sets the next Saturday, six days later, as quick-add does.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-detail`: "Quick date buttons" defines "Weekend" on a Saturday.

## Impact

- Code: the "Weekend" button in `src/view/task/detail.ts`. It computes `(6 - day + 7) % 7 || 6`
  days ahead, and the `|| 6` gives Friday on a Saturday.
- Tests: none cover the drawer buttons today. The date calculation is moved into a small helper
  that can be unit-tested.
