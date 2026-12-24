# Duplicated and near-duplicated code (guide for agents)

How to look for duplicated code in the whole repository, what a search of `v2` found on 2026-12-23, and where the merged
code lives since. The merges are in `v2` since [cr7pt0gr4ph7/obsidian-shixu#168](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/168).
Many of the modules below then move to packages of their own: see [`packages.md`](packages.md).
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

Little text was copied. The real duplication was **the same steps written again with other names**, mostly in `store.ts`.

| Clones (duplicated tokens) | Before | After |
| --- | --- | --- |
| `src/`, 50 tokens or more | 27 (0.6 %) | 8 (0.2 %) |
| `src/`, 30 tokens or more | 132 (1.9 %) | about 95 (1.2 %) |
| `test/`, 60 tokens or more, most in YAML fixtures | 71 (2.6 %) | 60 (2.3 %) |

## Use these instead of writing it again

| You need | Use |
| --- | --- |
| Task and list types, a task with its list (`TaskHit`) | `tasks/model.ts` |
| Find, sort, edit tasks; what their dates mean | `tasks/tree.ts`, `order.ts`, `edit.ts`, `dates.ts` |
| Tasks as text, frontmatter | `tasks/format/` |
| A list's name, folder, color, icon, figures | `lists/` |
| `HH:MM`, two digits, start of the week | `parser/dates.ts` (`fmtTime`, `pad`, `startOfWeek`) |
| Parts of a path; escape a regular expression | `utilities/paths.ts`, `utilities/text.ts` |
| Reorder an array, toggle a member of a set | `utilities/collections.ts` (`moveItem`, `toggleIn`) |
| Long press | `longPress` in `view/attach.ts`; the innermost element takes the touch |
| Enter and Space on a `role="button"`, submenus, a menu at a position | `onButtonKey`, `addSubmenu`, `showMenu` in `view/widgets.ts` |
| A popover next to its button | `view/popover.ts` |
| An input with suggestions | `PickerSuggest` or `PathSuggest`, and `suggester` (`view/suggest/`) |
| Repeat rules, priority pills, quick dates, a typed tag | `view/task/fields.ts` |
| Repeated declarations in SCSS | `styles/_mixins.scss` |
| "All" view, `boot`, `roundTrip`, `task`, `line`, `suggestions` in UI tests | `test/ui/helpers.ts` |
| Reading YAML fixtures | `test/yamlFixtures.ts` |

In `store.ts`, private methods hold the steps the operations share: `hits` (ids to tasks), `saveAll`, `closeTask`,
`closeTasks`, `deleteTasks`, `moveLinks`, `moveHits`, `orderChanges`, `liftToTopLevel`.

## Left as it is

- `ScheduleBoard` and `TimelineBoard` each open the task menu and select a task in a few equal lines.
- The drag and drop handlers in `view/task/dragDrop.ts` look alike but differ in what they accept.
- `ConfirmModal` and `TextPromptModal`, and the hosts in `view/modals/taskDetail.ts` and `view/panel/view.ts`, share a
  few lines of setup.
- Ctrl/Cmd+Enter in the view, the Today panel and the task dialog: the conditions differ.
- `styles/unused/` is not loaded. `main.scss` says it is kept on purpose.

## Alike on purpose: leave these

- **Fixtures** (`test/**/*.yaml`): each case is meant to be read on its own, and the languages mirror each other.
- **Translations:** 78 groups of keys have the same English and Chinese text. Other languages may need different words
  for a command, a heading and a button.
- **Tables** that only look alike: field names in `settings/index.ts`, `COMMANDS`, setting definitions, `lunar.ts`.
- **`plugin-api/api.ts`:** `update` and `toDefaults` write the same fields, but one is a patch, where `null` clears a
  field, and the other the defaults of a new task.
- **`query/parse.ts`:** `primary` and `valueTerm` accept different things.

## When you remove a duplicate

- Look for differences first. Keep the behavior, or tell the user what changes.
- **Timing counts.** `await helper()` waits a tick even with nothing to do, so a click handler that acted at once acts
  late. Write `if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush()`, not an unconditional `await`.
- `test/icons.test.ts` finds icon names as literals in `setIcon("…")`, `icon("…")` or `icon: "…"`. A helper that takes
  the name as a plain argument hides it.
- For SCSS, compare the compiled CSS before and after: declarations after a nested rule become a rule of their own.
- `@tg:` comments stay on the declaration that realizes the requirement; links in `lat.md/` name functions, so run
  `tg check` after moving or renaming one.
- In the store, every `pushUndo` needs a `log` call or a `change` beside it: `test/features/history/history.test.ts`
  checks the source for that. Tasks must change before the operation's first `await`, since `pushUndo` reads the new
  state right after it.
