---
status: deferred
---
## Why

The change `do-date-and-deadline` reads a `📅` date next to a `⏳` date as the task's deadline, but
only while "Date emoji" is "⏳ Scheduled date" and the line has no `🗓️`. It does so because the Tasks
plugin rewrites `🗓️` as `📅` when it edits a task. The rule is a quirk: what `📅` means on such a line
depends on a setting, and with "📅 Due date" selected the same line is read differently (the `📅` is
the date and the `⏳` stays in the title).

This proposal records the opposite choice, to remove the quirk. It was deferred by the user and
nothing in it is decided.

## What Changes

- Only `🗓️` is a deadline. A `📅` next to a `⏳` (and a `⏳` next to a `📅`) stays in the title verbatim
  whichever date emoji is selected, as before `do-date-and-deadline`.
- task-file-format "Selectable date emoji" loses its exception and the scenarios "Due emoji beside
  the scheduled emoji" and "Due emoji beside the scheduled emoji and a deadline".

## Open questions

- A deadline edited in the Tasks plugin then becomes title text (`Report 📅 2026-12-11`) until fixed by
  hand. Is that acceptable, or does it need a hint in the row or a one-click fix?
- Lines already converted the other way need nothing: Quiet Tasks writes `🗓️`.
- Should the description of "Date emoji" then warn that editing tasks with a deadline in the Tasks
  plugin loses the deadline for both emoji choices?

## Impact

- Requirement: [[openspec:task-file-format#Selectable date emoji]] (modified).
- Decision to supersede: "`📅` beside `⏳` is the deadline when `⏳` is selected" from
  `do-date-and-deadline`, once it is recorded in `lat.md/decisions.md`.
- Code: the date part of `parseTaskLine` in `packages/shared/task-store/src/store.ts` and its tests.
