# Duplicated and near-duplicated code (guide for agents)

How to look for duplicated code in the whole repository, and what a search of `v2` at `03c68c2` (2026-12-23) found.
Paths are relative to `packages/plugin/src/` unless they start with `test/`. Names are given instead of line numbers,
since lines move; search for the name. **Check a finding against the current code before you act on it.**

## How to search

Install the tools outside the repository, so that the lockfile stays as it is. All three finish within seconds.

```bash
mkdir -p "$SCRATCH/dup" && cd "$SCRATCH/dup" && npm init -y && npm i jscpd@4 typescript@5
P=/path/to/obsidian-shixu/packages/plugin
# 1. Copied text, SCSS and Svelte markup included
npx jscpd $P/src --min-tokens 50 --min-lines 4 --mode weak -f typescript,svelte,scss --reporters json -o out-src
# 2. The same code with other names or literals (copy the script here first, so that it finds `typescript`)
cp /path/to/docs/agents/near-duplicates.cjs . && node near-duplicates.cjs $P/src ident 26
```

- **`jscpd`** compares tokens literally. `--min-tokens 30 --min-lines 3` finds many more small pairs, most of them
  imports. Its report is `out-src/jscpd-report.json`.
- **[`near-duplicates.cjs`](near-duplicates.cjs)** compares TypeScript syntax trees with local names replaced, in
  `.ts` files and in the `<script>` of components. It found nearly everything that matters here. A line is
  `<copies>x <size> <places>`. Repeated calls in a row (`addCommand(…)`) show up as overlapping ranges: ignore those.
- **`similarity-ts`** (`cargo install similarity-ts`, about a minute) was no help for functions: its 22 pairs were all
  unrelated. Its list of equal types is useful.
- **Same function names in several files** and repeated idioms are found with `grep`: `function (\w+)` sorted by name,
  `padStart(2`, `lastIndexOf("/")`, `setSubmenu`, `pendingMemoFlush()`.

## Result in short

Little text is copied: 27 clones in `src/`, 0.6 % of its tokens. The real duplication is **the same steps written again
with other names**, mostly in `store.ts`.

| | Clones | Duplicated tokens |
| --- | --- | --- |
| `src/`, 50 tokens or more | 27 | 0.6 % |
| `src/`, 30 tokens or more | 132 | 1.9 % |
| `test/`, 60 tokens or more | 71 (43 in YAML fixtures) | 2.6 % |

## Findings

### A. Task store (`store.ts`)

1. **Finishing an operation.** `for (const l of affected) await this.persist(l, false)` occurs 24 times, nearly always
   followed by `this.trigger("update")`.
2. **Resolving ids.** `ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => …)` occurs
   12 times, each with its own condition; `[...new Set(hits.map((h) => h.list))]` occurs 12 times.
3. **Closing tasks.** `completeTasks` and `failTasks` differ in the status, the labels and the next occurrence of a
   repeating task; both add the focused minutes in the same way.
4. **Order within a day.** "Number the tasks 1…n and collect those whose `order` changes" is in `rescheduleIntoDay`,
   `reorderDay`, `reorderDayBlock` and `batchRescheduleIntoDay`. The first two also place `id` before
   `beforeId` with the same lines.
5. **Placing a group before an anchor.** `batchRescheduleIntoDay` repeats `groupPlacement` for ids
   instead of tasks.
6. **Moving with blocker links.** `batchMoveTo`, `batchMoveSubtasks`, `nestTasks` and `batchMove` share: collect the
   blocker links, collect the affected lists, detach, insert, apply the links, save.
7. **Postponing.** The body that moves an overdue task to today, adds to `postponed` and logs it is there twice, for
   `applyAutoPostpone` and `postponeAllOverdue`.
8. **Frontmatter.** `setFrontmatterProps`, `removeFrontmatterProps` and `replaceFrontmatterProp` split the block with the
   same lines. The pattern for "a line of the property `name`" is written three times with an inlined `escapeRe`,
   although `store.ts` has that function.

### B. Types

- `{ list: ListInfo; task: TaskNode }` is written out about 57 times, and has five names: `Hit` (`store.ts`, not
  exported), `TaskHit` (`entry.ts` and `batchEdit.ts`), `DayRow` (`features/today/today.ts`) and `Row`
  (`view/boards/timetable.ts`).
- `SubmenuCapableItem` is declared in `view/history.ts` and `view/task/row.ts`, and inline in `view/boards/memo.ts`.

### C. Small helpers

| What | Where |
| --- | --- |
| `escapeRe` | `store.ts`, `parser/quickAdd.ts`, and inline as in A8 |
| Two digits, `padStart(2, "0")` | `pad`, `pad2`, `two`, `p` in 7 modules, and inline in 4 more |
| `HH:MM` of a `Date` | `localStamp` (`features/history/file.ts`), `focus/log.ts`, `main.ts`, `MemoEditor.svelte` |
| `YYYY-MM-DD` of a `Date` | `fmtDate` (`parser/dates.ts`) and again in `localStamp` |
| Folder or name of a path | `ensureParentFolder` (`store.ts`), `dashboard.ts`, `AdapterFile.change`; name without `.md` in `store.ts`, `query/parse.ts`, `dependencies.ts`; last part in `store.ts`, `main.ts`, `RailLists.svelte` |
| Week start, last week, 30 days ago | twice in `features/statistics/stats.ts`, once with `(getDay() + 6) % 7` instead of `weekdayIndex` |

`ensureParentFolder` and `dashboard.ts` create the folder through the vault, `AdapterFile` through the adapter (its
files are in the hidden configuration folder): only the path part can be shared.

### D. Suggestion inputs (`view/suggest/`)

- `ListSuggest`, `GoalSuggest` and `TagSuggest` repeat what `PickerSuggest` (in `blocker.ts`) already offers: `isOpen`,
  `lastSelectEvent`, `consumes`, `open`, `close`. **Difference:** the three also set the class `is-suggesting` on the
  input, `PickerSuggest` does not.
- `ListSuggest` and `GoalSuggest` share their key handling (Arrow down opens the list again) and the "New …" row.
- `FolderSuggest` and `IcsFileSuggest` differ only in the files they offer.
- `TagSuggest` and `GoalSuggest` both sort "starts with" before "contains".
- Creating a suggester in an attachment and closing it on unmount: `AddTask` (twice), `ContextEditor`,
  `ListAppearance`.

### E. View code

1. **Long press.** `GoalCard` and `TaskRow` have their own copy of `longPress` (`view/attach.ts`). **They differ:** the
   goal card does not vibrate or suppress the click that follows; a task row can be cancelled by a swipe
   (`setPendingLongPress`). A shared version needs options for these, or changes what the user notices.
2. **`QxView` lifecycle.** `onOpen` and `remount` attach the same listeners, `onClose` and `remount` detach them.
3. **Opening a file at a line.** `openNoteAt` and `openTaskInFile` (`view/host.svelte.ts`).
4. **Boards by list.** `ListBoard` and `UndatedBoard`: `rowsAbove` and the section markup.
5. **Day and week boards.** `DayBoard` and `WeekBoard`: `toggleCollapsed` (also in `ListSectionHead`), `timeline` (also in
   `Body`), parts of the markup.
6. **Task items.** `openMenu`, the circle and Enter in `ScheduleBoard` and `TimelineBoard`.
7. **Day progress.** `toggleProgress` and `onProgressKey` in `DayBoard` and `TodayPanel`.
8. **Leaving a memo.** "Run and clear `pendingMemoFlush`" in five sidebar components and `commands.ts`.
9. **Sidebar entries.** The count badge with its "More" button in the list, tag and context entries; the "Pin" menu item
   for lists and tags in `view/rail/menus.ts`.
10. **Menus.** The "Undo" item twice in `view/header/actions.ts`; "Move to list" with its submenu twice in
    `view/task/row.ts`.
11. **Task form.** `AddTask` repeats the repeat rules and priority pills of `view/task/fields.ts`. `TaskDetail` and
    `BatchDetail` both clean a typed tag and build the quick date buttons.
12. **Drag and drop** (`view/task/dragDrop.ts`): the row a drop goes before (`slot`, twice), and "sort by hand, report,
    `moveTask`" (twice). The handlers look alike but differ in what they accept: leave them.
13. **Scope shortcuts.** Ctrl/Cmd+Enter in the view, the Today panel and the task dialog. The conditions differ.

### F. Settings, focus timer

- `settings/view.ts`: the number fields for `goalNeglectDays` and `deadlineWarnDays`; the reorderable lists for duration
  tags and grouping rules, with `saveDurationTags` and `saveGroupingRules` being the same method.
- `focus/timer.ts`: ending a session (clear it, `changed()`, record the minutes) in several methods.

### G. Styles

- Base of `.qx-btn` and `.qx-btn-primary`: twice in `_controls.scss`, once in `_modals.scss`.
- `.qx-mobile-search-btn` and `.qx-mobile-more-btn` (`_toolbar.scss`); `.qx-rail-plus` and `.qx-rail-tag-clear`
  (`_sidebar.scss`); the shadow of today's card (`_day-week.scss`, `_month.scss`); `.qx-quickadd-box input`
  (`_quick-add.scss`, `_task-form.scss`); rows of the settings lists (`_calendar.scss`, `_settings.scss`).
- `_mixins.scss` is the place for shared declarations. The order of the partials is part of the cascade (see
  `main.scss`), so use mixins in place rather than moving or merging selectors.
- `styles/unused/` (586 lines) is not loaded. `main.scss` says it is kept on purpose.

### H. Tests

- `test/ui/`: the "All" view settings, `boot`, `roundTrip`, `task(h, title)`, `line` and `suggestions` are declared again
  in up to 7 files. `harness.ts` is the place for them. Some copies differ slightly (what `roundTrip` returns).
- `test/quick-add/runner.ts` and `test/task-syntax/runner.ts` share the reading and checking of fixtures.

## Alike on purpose: leave these

- **Fixtures** (`test/**/*.yaml`): each case is meant to be read on its own, and the languages mirror each other.
- **Translations:** 78 groups of keys have the same English and Chinese text. Other languages may need different words
  for a command, a heading and a button.
- **Tables** that only look alike: field names in `settings/index.ts`, `COMMANDS`, setting definitions, `lunar.ts`.
- **`plugin-api/api.ts`:** `update` and `toDefaults` write the same fields, but one is a patch, where `null` clears a
  field, and the other the defaults of a new task.
- **`query/parse.ts`:** `primary` and `valueTerm` accept different things.

## When you remove a duplicate

- Look for differences first (D and E1 have some). Keep the behavior, or tell the user what changes.
- `@tg:` comments stay on the declaration that realizes the requirement; links in `lat.md/` name functions, so run
  `tg check` after moving or renaming one.
- In the store, every `pushUndo` needs a `log` call or a `change` beside it: `test/features/history/history.test.ts`
  checks the source for that. Tasks must change before the operation's first `await`, since `pushUndo` reads the new
  state right after it.
