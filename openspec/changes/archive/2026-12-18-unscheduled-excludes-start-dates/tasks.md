## 1. Align the board with its badge

- [x] 1.1 Add a shared predicate (e.g. `isUnscheduled(task)`: no `due` and no `startDate`) and use it
      in `src/view/boards/undated.ts` and in the "Unscheduled" count in `src/view/rail/rail.ts`
      (which also keeps its open-status check), and for "Dated" / "No date" in
      `src/view/boards/quadrant.ts`. Verify: a unit test for the predicate covers a task
      with no dates, one with only `🛫`, and one with only `📅`.
- [x] 1.2 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 1.3 In Obsidian, create a task with only a start date. Verify: it is listed neither on
      "Unscheduled" nor in its badge, and a task with no dates is in both.
