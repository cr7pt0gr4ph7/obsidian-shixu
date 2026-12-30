# Running and writing the unit tests (guide for agents)

This guide is for coding agents that change the plugin's logic (quick-add parsing,
the Markdown task format, settings migration, translations, the lunar calendar)
and need to run or extend the unit tests. The tests run in Node against the
source modules, with a small stub in place of the `obsidian` package. For checks
in the real app, see [`testing-in-obsidian.md`](testing-in-obsidian.md).

Paths such as `src/` and `test/` are relative to the plugin's folder, which is
`packages/plugin/` on branches with the npm workspace. Run the commands in the
repository root. See [Where the plugin is](README.md#where-the-plugin-is).

## 1. Which test setup does the branch use?

There are two setups, depending on the branch:

- **Vitest** (`v2` and branches based on it, since
  [cr7pt0gr4ph7/obsidian-shixu#1](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/1)):
  `vitest.config.mts` exists, `test/` holds `*.test.ts` files, and the `test`
  script in `package.json` is `vitest run`.
- **The old assert script** (`main`, `staging`, `new-staging` and older
  branches): `test/run.ts` is a single script, bundled with esbuild and run with
  Node. See [section 7](#7-the-old-assert-script-testrunts).

Check with:

```bash
P=packages/plugin; [ -d $P ] || P=.
grep '"test' $P/package.json; ls $P/test
```

## 2. Install dependencies

```bash
npm ci
```

`package-lock.json` should resolve packages from `registry.npmjs.org`. Branches
based on `claude/v2-split-files` already do (commit `build: resolve npm packages
from registry.npmjs.org`). Older branches (`main`, `staging`, `v2` and branches
made from them) still point at `registry.npmmirror.com`. Check with:

```bash
grep -c registry.npmmirror.com package-lock.json
```

If that prints more than `0` and the mirror is blocked (`npm ci` hangs, or the
proxy refuses it with HTTP 403), point npm at the default registry for this
install only:

```bash
npm ci --registry=https://registry.npmjs.org --replace-registry-host=registry.npmmirror.com --no-audit --no-fund
```

This leaves the lockfile unchanged. Don't commit a lockfile changed by this
install. Switching a branch's lockfile to `registry.npmjs.org` is its own
`build:` commit; make it only when the user asks.

Vitest 5 needs Node 22.12 or newer (`node -v`).

## 3. Run the tests

The full suite takes about four minutes, nearly all of it in the plugin's UI tests. Run
the smallest set that answers your question.

**While you work on something**, run only its test file:

```bash
npm test -w packages/plugin -- test/ui/sidebar.test.ts
```

**Before you commit**, run the tests your changes are likely to break, once:

```bash
npm run test:affected
```

This needs `tools/affected-tests.mjs`, which `v2` gets from the branch
`claude/v2-faster-agent-tests`. On branches without it, run the test files of what you
changed. How it works:

- It takes the files changed since the merge base with `origin/v2` (fetch `v2` first),
  uncommitted ones included. `-- --since HEAD` looks only at uncommitted changes,
  `-- --list` only prints the selection, and `-- <file>...` acts as if these files had
  changed.
- It runs the quick tests of the changed packages and of those that depend on them, and
  the UI tests that verify a requirement the changed files implement, by their `@tg:`
  comments. One changed source file takes about 20 to 25 seconds; a change to shared
  files such as `store.ts` can select most UI tests.
- It can miss a test. If CI fails in a test it left out, add the missing
  `@tg: implements::` or `@tg: verifies::` comment if that is the reason.

**The full suite** runs in the Build workflow on every push. Check its result before you
call the work done. Run it locally only when the selection can't be trusted (a
refactoring across packages, new dependencies, a change to the test harness) or when the
user asks:

```bash
npm test
```

When you report results, say which tests ran: "affected tests pass" is not "all tests
pass". Write long output to a file and search it there, instead of running the tests
again. Other variants:

```bash
npm test -w packages/plugin -- -t "emoji shorthands"
```

```bash
npm run test:watch
```

Run these in the repository root. `-w packages/plugin` is for branches with the npm
workspace; leave it out on older ones. `npx vitest` works in the root only if it has a
`vitest.config.mts`, otherwise inside the package. With that root config, `npm test` runs
all packages in one Vitest with the root as working directory, so a test that reads a file
must start from `import.meta.dirname`, not from a path like `src/store.ts`.

`-t` matches against the `describe` and `it` names. Run `npm run build` as well
when you change `src/`: Vitest doesn't type check, the build does (`tsc`, or
`svelte-check` on branches with the Svelte view).

Compare failures with the base branch before blaming your change.

## 4. Layout

| File | What it covers |
| --- | --- |
| `vitest.config.mts` | Aliases `obsidian` to `test/obsidian-stub.ts`, includes `test/**/*.test.ts`, loads `test/setup.ts`. |
| `test/setup.ts` | Resets the modules' global configuration before every test (see below). |
| `test/obsidian-stub.ts` | Minimal runtime stand-ins (`normalizePath`, `TFile`, `TFolder`, `Events`). The real `obsidian` package has only type declarations. |
| `test/dates.test.ts` | `src/dates.ts`: quick-add parsing (Chinese, English, both, none), `#tags`, repeat rules, `humanDate`, `overdueDays`. |
| `test/store.test.ts` | `src/store.ts`: parsing and serializing task lines and lists, field names, `[order::n]` and `TaskStore` day ordering, emoji shorthands, date emojis, spacing after date emojis, horizontal rules. |
| `test/settings.test.ts` | `resolveInitialSettings`: defaults on first launch and migration of saved settings. |
| `test/i18n.test.ts` | `src/i18n.ts` and `src/locales/*.json`: language resolution, matching keys in both locales, plurals, interpolation. |
| `test/stats.test.ts` | `computeStats()` in `src/stats.ts`: KPI values, quadrants, the 14/30-day trend, list progress, this week's log, the streak (Svelte view branches only). |
| `test/lunar.test.ts` | `src/lunar.ts`: lunar dates and day labels (holidays, solar terms, 除夕). |
| `test/view/*.test.ts` | Svelte component smoke tests in jsdom (branches with the Svelte view only, see [section 6](#component-tests)). |

## 5. Writing tests

- **Global state.** `src/i18n.ts`, `src/dates.ts` and `src/store.ts` keep their
  configuration in module-level variables, changed through setters.
  `test/setup.ts` resets all of them before each test to these values:

  | Setter | Value before each test |
  | --- | --- |
  | `setLang` | `"zh"` |
  | `setQuickAddLanguages` | `["zh"]` |
  | `setFieldNames` | `LEGACY_FIELD_NAMES` (Chinese: `重要`, `紧急`, `顺延`, `排序`, `是`) |
  | `setEmojiShorthands` | `false` |
  | `setDayEmoji` | `"📅"` |
  | `setInsertSpaceAfterDateEmoji` | `true` |

  So call the setters a test needs inside that test, not at the top of the file
  or in another test. When you add a new module-level setting with a setter, add
  its default to `test/setup.ts`.
- **`DEFAULT_SETTINGS`** is computed once when `src/store.ts` loads. Node has no
  `localStorage`, so it always uses English defaults (`Projects/Tasks`, English
  field names), whatever `setLang` says.
- **Dates.** Pass a fixed "now" to date functions instead of relying on today.
  The existing tests use `const NOW = "2026-12-05"`, a Saturday.
- **Matchers.** Use `toMatchObject` for the fields a check is about and `toBe`
  or `toEqual` for exact serialized output, so a failure shows a diff. Use
  `it.each` for tables of inputs and expected outputs.
- **Parsed task lines.** `parseTaskLine` returns `null` for non-task lines. In
  `store.test.ts` the `parse()` helper asserts that it isn't.
- **`TaskStore`.** Construct it with a fake `app` whose `vault` records written
  files in a `Map` (see the `setup()` helper in `store.test.ts`), then set
  `store.lists` directly.
- **New `obsidian` imports.** If source code under test starts using another
  runtime export from `obsidian`, add a minimal version to
  `test/obsidian-stub.ts`; otherwise the import is `undefined` at runtime.
- **Language.** Test names are in English. Chinese input and expected output
  stay Chinese.
- **Adding dev dependencies.** In the workspace, add them to the plugin, not to the
  root: `npm install -D <package> --workspace packages/plugin`.
  Install them from `registry.npmjs.org`, and keep
  the new lockfile entries pointing there. Don't rewrite them to
  `registry.npmmirror.com`. On a branch whose lockfile still uses the mirror
  (section 2), ask the user whether to switch the whole lockfile first, so it
  doesn't mix both hosts.

<a id="component-tests"></a>
## 6. Component tests

On branches where the main view is written in Svelte (see
[`svelte-views.md`](svelte-views.md)), `test/view/` holds smoke tests that mount
components with `@testing-library/svelte`:

| File | What it covers |
| --- | --- |
| `test/view/context.ts` | `makeContext({ ListName: "- [ ] task lines" })`: a real `QxViewContext` over a `TaskStore` with in-memory lists and a fake `app`. Returns `{ ctx, store, app, written, settings }`. |
| `test/view/dom.ts` | Obsidian's DOM helpers (`createDiv`, `createEl`, `setText`, `empty`, `addClass`, `toggleClass`, `setAttr`) for jsdom; installed by `test/setup.ts` when `document` exists. |
| `test/view/TaskRow.test.ts` | Title and tags, following in-place store changes, selection, batch checkbox, completion, inline edit cancelled by Escape. |
| `test/view/FilterBar.test.ts` | Quick filter and tag pills, the favorites filter only on the All board, removable tag and search pills. |
| `test/view/TaskDetail.test.ts` | Fields shown, title saved or restored, priority pills, adding a subtask. |
| `test/view/controls.test.ts` | `PillGroup` (selection, Tab stop, keys) and `SmartPreview` (hidden until something is recognized, chips). |
| `test/view/modals.test.ts` | The list appearance modal's content (preview, apply) and the "New task" modal's content (initial options, multi-day span, submitting with Enter and Ctrl+Shift+Enter, Escape), mounted without an Obsidian `Modal`. |
| `test/view/StatsBoard.test.ts` | KPI cards, list rows and log, switching the trend between 14 and 30 days, following store updates. |
| `test/view/ListBoard.test.ts` | The "All" board mounting only the first rows before the first paint after a switch (`ctx.firstPaint`), and the rest after it. |

How they work:

- **Environment.** Each component test file starts with
  `// @vitest-environment jsdom`; the other tests keep running in Node.
  `vitest.config.mts` compiles `.svelte` files with `@sveltejs/vite-plugin-svelte`
  and adds `svelteTesting()`, which resolves Svelte's browser build and unmounts
  components after each test. It also aliases `src/...` imports (tsconfig's
  `baseUrl`).
- **The Obsidian stub** has runtime stand-ins for what the view imports:
  `Menu` and `MenuItem` (chainable no-ops), `Modal`, `Notice` (records messages
  in `Notice.shown`), `Scope`, `AbstractInputSuggest` and `setIcon` (sets
  `data-icon`). Add to it when a component under test imports something new.
- **Store calls.** Replace the store method a check is about, e.g.
  `store.toggle = async (id) => void calls.push(id)`. To check that a component
  follows an update, change the task in place and call `ctx.refresh()`, like the
  real store does, then `flushSync()` (from `svelte`) before reading the DOM.
- **Events.** Use `fireEvent` from `@testing-library/svelte`; it awaits the
  update. Changing `ctx` state directly needs `flushSync()`.
- **Labels** follow `setLang("zh")` from `test/setup.ts`, and some are computed
  when a module loads. Query by class or `data-*` attribute rather than by
  label text.
- These are smoke tests. Focus handling, drag and drop, scrolling and Obsidian's
  keymap need real Obsidian ([`testing-in-obsidian.md`](testing-in-obsidian.md)).

## 7. The old assert script (`test/run.ts`)

On branches without Vitest, `npm test` bundles `test/run.ts` with esbuild (with
`obsidian` aliased to `test/obsidian-stub.ts`) into `.test-build/run.cjs` and
runs it with Node. Every check prints `ok  : <message>` or `FAIL: <message>`;
a failure only sets the exit code, so the script keeps going. To see just the
failures:

```bash
npm test 2>&1 | grep -v '^ok'
```

The checks run top to bottom and share global state: a `setLang`,
`setFieldNames` or similar call stays in effect for every check after it. Some
checks run inside `async` functions and finish after the synchronous ones.
Add new checks at the end, and restore any setting you change.

`test/lunar.ts` only prints lunar dates for manual inspection, and
`test/out.cjs` and `test/lunar.cjs` are stale build output. None of them are run
by `npm test`.

When porting a test from such a branch to `v2`, convert it to the Vitest style
above rather than reviving `test/run.ts`.
