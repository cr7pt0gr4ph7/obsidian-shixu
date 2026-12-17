# Running and writing the unit tests (guide for agents)

This guide is for coding agents that change the plugin's logic (quick-add parsing,
the Markdown task format, settings migration, translations, the lunar calendar)
and need to run or extend the unit tests. The tests run in Node against the
source modules, with a small stub in place of the `obsidian` package. For checks
in the real app, see [`testing-in-obsidian.md`](testing-in-obsidian.md).

## 1. Which test setup does the branch use?

There are two setups, depending on the branch:

- **Vitest** (`v2` and branches based on it, since
  [cr7pt0gr4ph7/obsidian-shixu#1](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/1)):
  `vitest.config.mts` exists, `test/` holds `*.test.ts` files, and the `test`
  script in `package.json` is `vitest run`.
- **The old assert script** (`main`, `staging`, `new-staging` and older
  branches): `test/run.ts` is a single script, bundled with esbuild and run with
  Node. See [section 6](#6-the-old-assert-script-testrunts).

Check with:

```bash
grep '"test' package.json; ls test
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

```bash
npm test
```

This runs every test once and exits non-zero on failure. Useful variants:

```bash
npx vitest run test/store.test.ts
```

```bash
npx vitest run -t "emoji shorthands"
```

```bash
npm run test:watch
```

`-t` matches against the `describe` and `it` names. Run `npm run build` as well
when you change `src/`: Vitest doesn't type check, `tsc` in the build does.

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
| `test/lunar.test.ts` | `src/lunar.ts`: lunar dates and day labels (holidays, solar terms, 除夕). |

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
  `localStorage`, so it always uses English defaults (`Shixu/Tasks`, English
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
- **Adding dev dependencies.** Install them from `registry.npmjs.org`, and keep
  the new lockfile entries pointing there. Don't rewrite them to
  `registry.npmmirror.com`. On a branch whose lockfile still uses the mirror
  (section 2), ask the user whether to switch the whole lockfile first, so it
  doesn't mix both hosts.

## 6. The old assert script (`test/run.ts`)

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
