## 1. Store

- [x] 1.1 `TaskStore.moveToNewTask(id)` inserts a copy of the parent (new id, no block id, fresh
      created date) with the subtask as its only child right after the top-level task, in one undo
      step. `cancelMoveToNewTask` restores the file through that undo step, or puts the subtask back
      by hand when something else changed in between. Verify: store tests.

## 2. View

- [x] 2.1 "Move to new task" below "Postpone one week" in subtask menus only.
- [x] 2.2 The new row shows an empty field with the parent's title as placeholder, focused and
      expanded. Enter or blur keeps (typed title, if any); Escape cancels. Verify: TaskRow tests.
- [x] 2.3 `npx vitest run` and `npm run build` pass.
- [x] 2.4 In Obsidian, right-click a subtask, choose "Move to new task", type a title and press
      Enter; repeat with Escape and with a click elsewhere.
