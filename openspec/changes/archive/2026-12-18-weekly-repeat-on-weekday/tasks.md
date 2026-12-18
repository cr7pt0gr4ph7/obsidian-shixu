## 1. Parse weekly repeats on a weekday

- [x] 1.1 In `parseSmartInput` (`src/parser/quickAdd.ts`), add a pattern for an `every`/`weekly`
      keyword (`每周`, `每星期`, `every`) followed by a weekday keyword. It sets `repeat = "every
      week"` and the date to the next such weekday (today included), and runs before the plain
      repeat and weekday patterns. Verify: tests in `test/parser/quickAdd.test.ts` for the three
      scenarios, plus `每星期天` and `每周天`.
- [x] 1.2 Make sure nearby forms keep working: `每周` alone, `每2周`, `每周末`, `下周一`, `周一`,
      `every week`, `every 2 weeks`, `every weekday`, `next monday`. Verify: their existing tests
      still pass, with added ones where none exist.
- [x] 1.3 Add `每周一` and `every monday` to `QUICK_ADD_EXAMPLES`. Verify: the keyword help in the
      settings shows them, and `test/settings.test.ts` / `test/i18n.test.ts` pass.
- [x] 1.4 Run `npx vitest run` and `npm run build`. Both pass.
- [x] 1.5 In Obsidian, quick-add `每周一 例会`. Verify: the live preview shows the weekly repeat and
      Monday's date, and the saved line has `🔁 every week` and that date. Checked in Obsidian 1.15.1
      for Linux on Friday 2026-12-18: the preview showed `📅 Mon` and `🔁 Weekly`, and the saved line
      was `- [ ] 例会 📅 2026-12-21 🔁 every week`.
