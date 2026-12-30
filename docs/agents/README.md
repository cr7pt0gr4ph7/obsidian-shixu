# Guides for coding agents

This folder has guides for coding agents (e.g. Claude Code in a cloud container)
that work on this plugin. Each guide is written to be followed step by step.

| File | Use it when |
| --- | --- |
| [`unit-tests.md`](unit-tests.md) | You need to run, fix or add unit tests (`npm test`). |
| [`testing-in-obsidian.md`](testing-in-obsidian.md) | You need to check a change in the real Obsidian app, not just in a stub. |
| [`screenshots.md`](screenshots.md) | You open or update a pull request that changes the user interface: it needs screenshots. |
| [`stacked-pull-requests.md`](stacked-pull-requests.md) | You open pull requests that build on each other: create a GitHub stack, or they merge into the wrong branch. |
| [`svelte-views.md`](svelte-views.md) | You change the main view on a branch where it is written in Svelte. |
| [`obsidian-notices.md`](obsidian-notices.md) | You want a link or button (e.g. "Undo") in an Obsidian `Notice`. |
| [`performance.md`](performance.md) | The view feels slow: measure an interaction in real Obsidian, profile it and make it faster. |
| [`duplicate-code.md`](duplicate-code.md) | You look for duplicated code, or want to know where a helper is written more than once. |
| [`near-duplicates.cjs`](near-duplicates.cjs) | Script for `duplicate-code.md`. |
| [`packages.md`](packages.md) | You need to know which package holds some code, how to import it, or whether code could be a package of its own. |
| [`package-candidates.cjs`](package-candidates.cjs) | Script for `packages.md`. |
| [`translations.md`](translations.md) | You need to update or rebuild the `translated` branch (English code comments). |
| [`translation-map.json`](translation-map.json) | Data for `translations.md`. Regenerate it with `harvest.py`; don't edit it by hand. |
| [`conventional-commits.md`](conventional-commits.md) | You write a commit message. |

<a id="where-the-plugin-is"></a>
## Where the plugin is

Since [cr7pt0gr4ph7/obsidian-shixu#135](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/135)
the repository is an npm workspace and the plugin is the package `packages/plugin/`.
Branches without that change have the plugin in the repository root. Check with
`ls packages/plugin`.

Much of the plugin's code that needs no view then moves on to packages of its own, such as `packages/task-parser/` and
`packages/task-store/`: [`packages.md`](packages.md) lists what is where. The other guides may still name the old places in
`src/`.

- **Paths:** `src/`, `test/`, `main.js`, `styles.css`, `esbuild.config.mjs` and
  `vitest.config.mts` in these guides are relative to the plugin's folder:
  `packages/plugin/` in the workspace, the root on older branches. `docs/`,
  `lat.md/`, `openspec/`, `tools/`, `versions.json`, `package-lock.json` and
  `node_modules/` are in the root on every branch.
- **Commands:** run `npm ci`, `npm run build`, `npm run check` and `npm test` in the
  root on every branch; the workspace forwards them to the plugin. Arguments go
  after `--`. To run some tests, name the package and a path in it:
  `npm test -w packages/plugin -- test/store.test.ts`.
- **Build output:** the workspace build writes `main.js`, `styles.css` and a copy of
  `manifest.json` to `packages/plugin/`. Edit only the `manifest.json` in the root.
- **Scripts that work on both:** the guides set the plugin's folder first and then use `$P`:

  ```bash
  P=packages/plugin; [ -d $P ] || P=.
  ```

- **Rebasing older work:** git follows the renames of existing files, but a file your
  branch adds under `src/` or `test/` can stay in the root. Move it to `packages/plugin/`,
  and write `[[packages/plugin/src/...]]` in links in `lat.md/`.

<a id="names"></a>
## Names in the code

[cr7pt0gr4ph7/obsidian-shixu#136](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/136)
renamed the plugin from "Shixu" to "Quiet Tasks". The guides use the new names. On a branch
without that change (`"id": "shixu"` in `manifest.json`), use the old ones:

| | New | Old |
| --- | --- | --- |
| Plugin id, folder in `.obsidian/plugins/`, command prefix | `quiet-tasks` | `shixu` |
| View types | `quiet-tasks-view`, `quiet-tasks-today` | `shixu-view`, `shixu-today` |
| Classes and types | `QxViewContext` | `ShixuViewContext` |
| CSS classes and variables | `.qx-task`, `--qx-primary` | `.sx-task`, `--sx-primary` |
| Default task folder (English) | `Projects/Tasks` | `Shixu/Tasks` |

- **Rebasing older work:** apply the new names to everything your branch adds, OpenSpec
  changes included.
- **Migration:** on its first start, without a `data.json` of its own, the plugin copies the
  data of an old `.obsidian/plugins/shixu/` in the vault. Use a vault without that folder
  unless you test the migration.

## Running and writing the unit tests

[`unit-tests.md`](unit-tests.md) covers the unit tests that run in Node against
the source modules, with `obsidian` replaced by a small stub.

What it covers:

- **Two setups:** Vitest on `v2` and branches based on it (`*.test.ts` files),
  and the old `test/run.ts` assert script on `main`, `staging` and
  `new-staging`. How to tell which one a branch uses.
- **Running:** `npm ci` (the lockfile should use `registry.npmjs.org`; older
  branches still use `registry.npmmirror.com`, with a workaround when it is
  blocked), one test file while working, `npm run test:affected` before a commit,
  the full suite in CI, one test by name, watch mode, and
  `npm run build` for the type check that Vitest skips.
- **Layout:** what each test file covers, the Vitest config and the `obsidian`
  stub.
- **Writing tests:** global settings are reset before every test in
  `test/setup.ts`, so set what a test needs inside it. `DEFAULT_SETTINGS` is
  always English in Node. Use a fixed "now", `toMatchObject` and `it.each`, a
  fake vault for `TaskStore`, and keep new lockfile entries on
  `registry.npmjs.org` when adding dependencies.
- **Component tests:** Svelte components mounted in jsdom with
  `@testing-library/svelte` (`test/view/`), a `makeContext()` helper over an
  in-memory store, and the Obsidian stub's runtime stand-ins.
- **The old script:** `ok`/`FAIL` output, shared state from top to bottom, and
  which files in `test/` are stale.

## Testing the plugin in a real Obsidian instance

[`testing-in-obsidian.md`](testing-in-obsidian.md) runs Obsidian for Linux under
Xvfb with remote debugging on, and drives it with Playwright's `connectOverCDP`.
Some bugs only show up there: suggestion popups and Obsidian's keymap, Chromium
date inputs, focus and scrolling after a re-render.

What it covers:

- **Setup:** build the plugin (with a workaround for older branches whose
  lockfile still uses a blocked `registry.npmmirror.com`, and a TypeScript 5
  type check), download Obsidian, create a throwaway
  vault and register it, then launch Obsidian in the background.
- **Driving the app:** a small `cdp.cjs` runner that runs a script against the
  main window, enabling community plugins (ask the user before clicking "Trust
  author"), creating test data and opening the view.
- **Loading a new build:** copy the files and reload the whole window
  (`app:reload`). Disabling and re-enabling the plugin keeps the old code.
- **Writing checks:** use real keyboard and mouse input, then read the DOM and
  the store. Tips on counting re-renders, viewport width (below 760 px is the
  mobile layout), screenshots, the dark theme, date and time inputs, suggestion
  popups, and reading Obsidian's minified source.
- **Obsidian quirks:** its keymap handles keys on `window` before the plugin
  sees them, so hotkeys bound to commands need the view's own `Scope`. Escape
  switches away from non-navigation views. `revealLeaf` doesn't activate a leaf.
  On older branches the view can hold a different store and settings object
  than the plugin instance; on `v2` the plugin rebuilds such views when it
  loads, and `plugin.api` is the stable way to create and read test data. Task
  ids change after a reload.
- **Cleanup and limits:** stop only the process you started, keep test files
  out of the repository, and tell the user which checks ran in real Obsidian.
  macOS and mobile aren't covered.

## Taking screenshots for pull requests

[`screenshots.md`](screenshots.md) takes the screenshots that every pull request
with a changed user interface needs, and publishes them on the
`claude/agent-attachments` branch, in `pr-<number>/`.

What it covers:

- **Efficient setup:** builds of the branch and its base side by side, one running
  Obsidian at twice the pixel density, and one script that takes all images in
  about 10 to 15 seconds.
- **Helper:** `pr-shots.cjs` loads a build with test data, crops shots to the
  elements that matter and joins before/after pairs with captions.
- **Pitfalls:** clipped screenshots end the hover state, tooltips need a moving
  mouse, and the window starts in the mobile layout.
- **Publishing:** commit to the attachments branch from a worktree (never
  force-push it) and link the images by commit in the description.

## Stacking pull requests

[`stacked-pull-requests.md`](stacked-pull-requests.md) creates a GitHub stack for pull requests that build on each
other. Chained base branches alone are not a stack: merging such pull requests puts them into each other's branches
instead of `v2`.

What it covers:

- **Creating:** open the pull requests from bottom to top, then `POST …/stacks` with their numbers, and check the result.
- **Changing:** add pull requests on top, take a stack apart, rebase the upper branches after a change below.
- **Merging:** what GitHub merges and retargets, and how to check that the changes reached `v2`.

## Working on the Svelte view

[`svelte-views.md`](svelte-views.md) explains the main view after its rewrite in
Svelte 5 (`v2` and later): which parts are components and which are still
imperative (the confirmation and text prompt dialogs, suggestions), and how
to change them.

What it covers:

- **Build:** `npm run build` type checks with `svelte-check --fail-on-warnings`,
  so accessibility and `state_referenced_locally` warnings fail it.
- **State:** `QxViewContext` fields are Svelte state. The task store mutates
  tasks in place, so components read `ctx.rev` and copy the task fields they
  show. `ctx.refresh()` versus `ctx.render()`.
- **Events:** Svelte delegates handlers to `contentEl`, where the view's key
  handler also listens; why it is added after mounting and checks
  `ev.cancelBubble`.
- **Modals** as components mounted by `SvelteModal`, and the form controls
  (`PillGroup`, `SmartPreview`, `autoSize`).
- **Attachments** for icons, swipe gestures and drag and drop; keyed blocks,
  focus restoring with `data-focus-key`, scrolling, and pitfalls seen so far.

## Links and buttons in notices

[`obsidian-notices.md`](obsidian-notices.md) records that an Obsidian `Notice` can
contain clickable links and buttons, checked in real Obsidian 1.15.1.

What it covers:

- **How:** pass a `DocumentFragment` with an `<a>` or `<button>` and its click
  handler (public API). HTML in a string is shown as text.
- **Behavior:** a click runs the handler and closes the notice, unless the handler
  calls `stopPropagation()`. Keyboard, timeout and hover are covered too.
- **Pitfall:** `Notice.addButton` exists but is internal.

## Measuring and improving performance

[`performance.md`](performance.md) measures how long an interaction (e.g.
switching to "All" with 500 open tasks) takes in real Obsidian, finds where
the time goes and records what made the Svelte view faster.

What it covers:

- **Setup:** a generated vault with hundreds of tasks, builds of each step kept
  side by side (including the fast reference branch), and switching between them
  with a window reload.
- **Benchmark:** the median of about 20 runs, split into script, layout, first
  paint, all rows mounted and switching back; how to time the first painted frame,
  and why handwritten views show their layout inside the script phase.
- **Profiling:** an unminified build, the CDP CPU profiler, a script that sums
  self and total time per function, and how to read `(program)`, garbage
  collection and 0-based line numbers. Counting DOM nodes, whitespace and Svelte's
  comment anchors.
- **What helped:** the esbuild target (private fields lowered to WeakMaps), no
  `AbortController` or `matchMedia` per row, plain-text titles,
  `content-visibility: auto` on rows, cached translations, and mounting rows below
  the first screen after the first paint. Pitfalls with caches and fake timers in
  tests.
- **Report and cleanup:** what to tell the user, and what to keep out of the
  repository.

## Duplicated code

[`duplicate-code.md`](duplicate-code.md) records how to search the whole repository for duplicated and nearly
duplicated code, and what a search of `v2` found on 2026-12-23.

What it covers:

- **Tools:** `jscpd` for copied text, styles and markup, and [`near-duplicates.cjs`](near-duplicates.cjs) for the same
  code with other names; which other tool was no help.
- **Findings** by area: the task store, types, small helpers, suggestion inputs, view code, settings, styles, tests.
- **Alike on purpose:** fixtures, translations and tables that should stay as they are.
- **Pitfalls** when removing a duplicate: small differences between the copies, `@tg:` comments, undo and log calls.

## Packages and their dependencies

[`packages.md`](packages.md) explains the packages of the repository and how code is split between them.

What it covers:

- **The packages:** what each holds, where its code was before, and which way they may depend on each other.
- **Imports:** `#<package>/…` within a package, `@quiet-tasks/<package>/…` between them.
- **Rebasing** a branch from before the split.
- **Finding candidates** for further packages with dependency-cruiser and
  [`package-candidates.cjs`](package-candidates.cjs), what was left in the plugin and why.

## Translating code comments on the `translated` branch

[`translations.md`](translations.md) explains the `translated` branch: it mirrors
`new-staging` with every Chinese code comment translated to English, and nothing
else changed.

What it covers:

- **Shape of the branch:** it starts at `main~1` with a merge of `main`. Then
  there is one merge per `new-staging` merge commit that adds Chinese comments,
  and the tip of `new-staging` is always merged last. Every merge has the exact
  message `Merge branch 'staging' into translated`, and its tree equals the
  merged `new-staging` commit apart from comment text.
- **What gets translated:** only comments in `src/*.ts`, `styles.css`,
  `test/run.ts`, `tools/*.cjs` and `.gitignore`. Strings, locale files and
  Markdown stay as they are. Chinese input-syntax examples stay Chinese (about
  18 lines). Terminology follows `src/locales/en.json`.
- **The translation map** ([`translation-map.json`](translation-map.json)): `map`
  holds whole stripped source lines mapped to their English versions, older
  wordings included. `keep` lists finished lines that may still contain Chinese.
  It is harvested from the branch's history, with `/tmp/rb/manual.json` on top.
- **Helper scripts** (`tr.py`, `harvest.py`, `plan.py`, `verify.py`, `step.sh`,
  `restart.sh`), created in `/tmp/rb`, outside the repository.
- **Workflows:** bring `translated` up to date with new `new-staging` merges,
  restart it after `new-staging` was rewritten (the only force-push), or
  rebuild it from scratch on another staging branch. Then save new translations
  back to the map on `claude/agent-guide`.
- **Pitfalls:** keep CRLF line endings (`newline=''`), stage with `git add -u`
  so build output isn't committed, avoid grep's CJK ranges, keep merge messages
  clean, and don't push `translated` unless the user asked.

## Writing commit messages

[`conventional-commits.md`](conventional-commits.md) is a copy of qoomon's
Conventional Commits cheat sheet (MIT License). Commit titles in this
repository follow it, e.g. `refactor: extract settings into src/settings.ts`
or `docs(agents): add commit message guide`.

What it covers:

- **Format:** `<type>(<optional scope>): <description>`, then an optional body
  and footer, each after an empty line. Merge and revert commits keep git's
  default messages.
- **Types:** `feat` and `fix` for changes users see, `refactor` (and `perf`)
  for code changes that keep behavior, plus `style`, `test`, `docs`, `build`
  (build tools and dependencies), `ops` and `chore`.
- **Scopes:** optional and defined by the project, e.g. `agents` for this
  folder. Don't use issue numbers as scopes.
- **Description:** required, imperative present tense ("add", not "added"),
  lowercase first letter, no period at the end.
- **Body and footer:** the body explains why and how behavior changed. The
  footer holds issue references and `BREAKING CHANGE:` notes. Breaking changes
  also get a `!` before the colon, e.g. `feat!: ...`.
- **Also included:** how the types map to version bumps, examples, and an
  optional server-side hook that rejects other titles.
