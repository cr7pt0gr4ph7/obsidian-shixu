## 1. Fix the Weekend button

- [ ] 1.1 Add a helper (e.g. `nextSaturday(base)` in `src/parser/dates.ts`) that returns `base` on a
      Saturday and the following Saturday otherwise. Use it for "Weekend" in
      `src/view/task/detail.ts` and for the quick-add word `weekend` in `src/parser/quickAdd.ts`.
      Verify: new tests in `test/parser/dates.test.ts` give 2026-12-05 for Saturday 2026-12-05,
      2026-12-12 for Sunday 2026-12-06 and 2026-12-05 for Wednesday 2026-12-02. The existing
      quick-add tests still pass.
- [ ] 1.2 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 1.3 In Obsidian on a Saturday (or with the system date set to one), open a task's detail
      drawer and click "Weekend". Verify: the date becomes today.
