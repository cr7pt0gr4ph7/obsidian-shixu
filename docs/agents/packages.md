# Packages and their dependencies

Which package holds what, how to import across folders and packages, how to find code that could be a package of its
own, and what an analysis of `v2` found on 2026-12-24.

The packages below the plugin come from pull requests #171, #172 and the stack #179, #174, #176, #177, #178
(`claude/v2-task-store-package` on top). A branch without `packages/task-store/` still has all of this code in
`packages/plugin/src/`.

## The packages

Each package may import only those above it in this table that its `package.json` lists. None imports the plugin.

| Folder and name (`@quiet-tasks/…`) | Holds | Was in `packages/plugin/src/` |
| --- | --- | --- |
| `utilities` | Dates, durations, paths, text, lists; knows no language | `parser/dates.ts`, `parser/duration.ts`, `utilities/` |
| `i18n` | Interface texts and `tr` | `i18n/`, `locales/` |
| `expression-parser`, `query-parser` | Core syntax of template expressions and of queries | |
| `task-parser` | Tasks as Markdown, quick add | `tasks/`, `tasks/format/`, `parser/` |
| `task-query` | The search query language | `query/` |
| `calendar` | Feeds and their events | `calendar/`, except `store.ts` |
| `task-store` | The task store with goals, blockers and history; needs `obsidian` for the vault | `store.ts`, `lists/`, `features/{goals,blockers,history}`, `focus/log.ts` |
| `plugin` (`@quiet-tasks/obsidian-plugin`) | View, settings tab, commands, everything else | |

- **Imports:** `#<package>/<path in src>` from another folder of the same package (`#obsidian-plugin/view/attach`),
  `./` for the same folder or below, `@quiet-tasks/<package>/<path in src>` for another package. Svelte files are
  written with their extension, and `x.svelte.ts` as `x.svelte.js`.
- **The `TaskStore` to use in the plugin** is `#obsidian-plugin/store`: a subclass that knows all settings and reports
  to the usage hints.
- **A new setting that the store reads** goes into `TaskStoreSettings` in `packages/task-store/src/settings.ts`, not
  into `QxSettings`, which extends it.
- **Tests:** `npm test -w packages/task-parser -- test/quick-add` runs a file of one package. `npm test -- <file>`
  passes the file to all packages, and those without it fail.

## Rebasing older work

Git follows renames, so most changes land in the moved files. By hand:

1. Resolve conflicts in imports by taking the new block, then adding the import your change needs in the new form.
2. Move files your branch adds if their neighbors moved.
3. Update `[[packages/plugin/src/…]]` links in `lat.md/` and `openspec/`; `tg check` lists the broken ones.
4. Run `npm run check`: Vitest doesn't notice a missing type import.

## Find candidates for a package

[dependency-cruiser](https://github.com/sverweij/dependency-cruiser) reads TypeScript and Svelte. Install it outside the
repository, with `svelte` and `typescript` next to it, or it skips `.svelte` files:

```bash
mkdir -p "$SCRATCH/dc" && cd "$SCRATCH/dc" && npm init -y && npm i dependency-cruiser@16 svelte@5 typescript@5
cat > cfg.cjs <<'EOF'
module.exports = { options: { tsPreCompilationDeps: true, doNotFollow: { path: "node_modules" }, tsConfig: { fileName: "tsconfig.json" } } };
EOF
cd /path/to/obsidian-shixu/packages/plugin
node "$SCRATCH/dc/node_modules/.bin/depcruise" --config "$SCRATCH/dc/cfg.cjs" -T json src > "$SCRATCH/dc/graph.json"
node /path/to/docs/agents/package-candidates.cjs "$SCRATCH/dc/graph.json"
```

[`package-candidates.cjs`](package-candidates.cjs) lists for each file its direct dependencies, how many files it
reaches, and which of them import `obsidian`. Files that reach the view are only named.

A group of files can become a package when nothing in it reaches the view. What held files back was mostly **one import**:

- a small helper in a file with unrelated content: move the helper
- a settings type or default: let the package declare what it reads
- a call upward, such as to the usage hints: make it an event or a parameter
- interface wording in otherwise plain code: leave the wording in the plugin

## Left in the plugin

- `features/planning/`, `features/grouping/`, `sidebar/sort.ts`, `dateChips.ts` need no Obsidian, but only the plugin uses
  them. A package would add configuration and no reuse.
- `features/whatnow/`, `features/today/` and `tasks/order.ts` read many plugin settings.
- The hint manager reaches the view through one import, `definitions.ts` → `view/mobile.ts`.
- `packages/calendar/src/lunar.ts` is used by its test only. Nothing in the interface shows lunar dates.

## Pitfalls

- TypeScript 5.9 doesn't accept `#/…` in `imports`; a name after `#` is needed.
- New packages are `strict`, the plugin isn't. `tr as (key: string, …) => string` needs `as unknown as` there.
- `obsidian` has no code outside the app: a package that imports it needs an alias to a stub in its Vitest config.
- Localized defaults are getters. Don't copy them with a spread, which would fix the language at load time.
- Vitest runs of two packages or worktrees at once compete for the CPU and can take several times as long.
