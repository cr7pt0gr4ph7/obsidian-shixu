---
type: Decision
---
# Testing

How the plugin's behavior is checked against the OpenSpec specifications.

## UI tests against a fake Obsidian

The views are tested in jsdom, with `packages/obsidian-browser/` in place of Obsidian and its vault in memory, so every UI scenario in `openspec/specs` can run in Vitest.

Each test names the requirement or scenario it proves with a `verifies::` edge directly above `it(`. Tests that expose a known bug in the current implementation stay in place and fail, with a comment explaining the bug. `bugs-to-fix.md` lists these bugs, and the scenarios that jsdom can only check in part (layout, hover, focus moving on Tab).

The harness lives in `packages/plugin/test/ui/`: `harness.ts` builds a plugin with seeded files, settings, language and a fixed "now"; `app.ts` opens the app of that package and records what tests ask for; `dom.ts` adds browser behaviors jsdom lacks (change on blur, focus on click, `matchMedia`, clipboard). `helpers.ts` holds what several test files need on top, such as booting in "All" and saving a list to read back its lines.

The harness's `lang` option only switches the translations. Default folders, field names and weekday names are computed when the modules load, as in Obsidian, where the language is fixed until a restart. Tests of those set `localStorage.language`, call `vi.resetModules()` and import a fresh copy of the harness, which stands in for starting Obsidian in that language.

The phone layout is pure CSS, so `setup({ width })` loads the compiled stylesheet with each `@media (max-width: …)` block kept or dropped for that width (jsdom ignores media queries), and tests read `getComputedStyle`.

`packages/plugin/test/obsidian-stub.ts` adds records for tests to the package, such as the last menu and the notices. What a page needs belongs in the package instead: [[decisions#One module in place of Obsidian for tests and web pages]].

`packages/plugin/test/dev-page.test.ts` opens the page of `pnpm dev:web` in Chromium: it completes a task, drags one to another list, and checks where menus and tooltips open, that dialogs lie on top and keep the focus, the settings window, the page on a phone, and that the page reports no errors.

`docs/website/test/demo.test.ts` does the same for the demo on the website, but on the built site: it adds and completes a task, opens every section, and checks that changes survive a reload, resetting, the export, two tabs, a browser whose storage is blocked, full or damaged, that no request goes to another server, and what the page says without the script. It also checks when the landing page offers the demo. It needs the build, so `pnpm test` leaves it out and the Website workflow runs it, on pull requests also in Firefox and WebKit.

The web app has tests of its own: [[testing#Web app on a folder]].

The [[import]] tool is a Node script rather than a view, so `packages/plugin/test/ui/import.test.ts` runs it on a temporary export directory and vault and reads its output and the files it writes.

## One test run for all packages

`pnpm test` in the root runs the tests of all packages in one Vitest (`projects` in `vitest.config.mts`), so the small packages share the cores instead of running one after the other.

Each package keeps its own config and `test` script, so `pnpm -C packages/<name> test` still works. The working directory is the root in one run and the package in the other: a test that reads a file starts from `import.meta.dirname`.

The UI tests take most of the time, about 80 ms each, because every test boots the plugin and mounts the whole view. The stylesheet is imported through Vite, which compiles it at most once per run; Sass took about a second in every file that needed it. How it is cached between runs: [[testing#Testing#Stylesheet cache between test runs]].

An open view renders again after every change of its state. A test that goes through many states and compares only the state, such as the round trip of 100 filters in `packages/plugin/test/ui/filter-query.test.ts`, therefore keeps `h.ctx` and closes the view first: that test took 2 seconds with the view open, 0.2 without.

<option outcome="rejected">

Svelte's production build in tests: about 6% faster, but it drops the errors Svelte reports only in development.

</option>

<option outcome="rejected">

`isolate: false` or worker threads: no faster when measured, and test files could then affect each other.

</option>

## Stylesheet cache between test runs

A change to any SCSS partial makes the next test run compile the stylesheet again, while every other module still comes from Vitest's cache on disk.

- motivated_by:: [[testing#Testing#One test run for all packages]]

Vitest keeps transformed modules in `node_modules/.vitest-cache` and finds them by the content of the module's own file. `main.scss` only loads partials, so after a change to one of them the tests kept getting the old styles, until the cache was deleted. A small plugin in `packages/plugin/vitest.config.mts` therefore adds a hash of all `.scss` files in `packages/plugin/src/styles/` to the key of the stylesheet (`defineCacheKeyGenerator`).

Watch mode always compiles the stylesheet at its start: Vite only learns which partials to watch by compiling it, so with a cached one a changed partial would not run the tests again.

<option outcome="chosen">

A hash of every `.scss` file in the folder. It needs no knowledge of which partial loads which; a change to an unused partial costs one needless compilation.

</option>

<option outcome="rejected">

Leaving the stylesheet out of the cache in every run (the generator returns `false`): always right too, but Sass then runs in every test run.

</option>

<option outcome="rejected">

`fsModuleCache: false`: every run would transform all modules again, about 7 instead of 2 seconds for a single UI test.

</option>

## Affected tests

`pnpm test:affected` runs only the tests a branch's changes are likely to break. Coding agents use it before a commit; the full suite runs in the Build workflow on every push.

- motivated_by:: [[testing#UI tests against a fake Obsidian]]

`tools/affected-tests.mjs` compares the working tree with the merge base with `origin/v2`. For a changed source file it runs the tests of its package and of the packages that depend on it, which are quick, and of the plugin's UI tests those that verify a requirement the file implements, by the `@tg:` comments. A file without such comments counts as the nearest files that import it. A changed test runs itself; changed configuration or the UI harness runs everything they reach, and so does the package in place of Obsidian.

The selection is a guess: a shared file can break a requirement it doesn't name. In 77 earlier commits, the changed source files led to 88% of the UI test files that the commit had to edit, with a median of 21% of all UI test files selected. A missing `implements::` or `verifies::` comment makes it worse.

<option outcome="rejected">

Vitest's `--changed` and `related`: every UI test imports the whole plugin, so they select 69 to 97 of the plugin's 97 test files for a change to one source file.

</option>

<option outcome="rejected">

`tg impact --tests` reads the same comments, but takes one and a half to two minutes per call in this repository.

</option>

## Vault storages

Every `VaultStorage` runs the same cases, from `packages/obsidian-browser/test/storageCases.ts`: the one in memory, and the one on a folder.

- motivated_by:: [[decisions#Checks right before the file is exchanged]]

`storage.test.ts` runs them in Vitest and Chromium. There the folder is one of the browser's own file system, because Chrome gives access to a real one only after a click in its own dialog.

`test/browser/realFolder.mjs` runs them on a real folder that it makes itself, with `xdotool` for the click, and adds what only a disk has: changes at the last moment, names the browser refuses, a read-only file and a folder that is moved away. It is run by hand on Linux after a change to [[packages/obsidian-browser/src/vault/folder.ts#FolderStorage]].

## Web app on a folder

`docs/website/test/app.test.ts` opens the built web app on a copy of the example vault and compares all files before and after. Never use a real vault in a test.

- motivated_by:: [[decisions#Web app on a folder]] {weight: primary}

It proves that opening changes nothing and completing a task only its line, and tries changes by others, refused and withdrawn permission, a folder that is gone, a second tab, missing and newer settings, reopening, and closing while it saves. In Firefox and WebKit only the explanation is checked.

`docs/website/test/browser/realVault.mjs` does the main steps on a real folder with 10,000 notes and 10,000 tasks and measures them. Like `realFolder.mjs` it is run by hand.

## File change fixtures

How the store rewrites list files is tested with data files: each fixture in `packages/plugin/test/file-changes/fixtures/` holds the list files before, a list of changes and the files after.

The runner (`packages/plugin/test/file-changes/runner.ts`) seeds the files into the UI harness's fake vault, loads them into a real [[packages/shared/task-store/src/store.ts#TaskStore]], performs each change through the store's public methods and compares every file with its expected text. A change finds its task by text on the task's line or by line number, so a fixture reads like the file a user edits. A fixture can also undo changes, which checks that each step restores the files' exact text. The format is described in `packages/plugin/test/file-changes/README.md`.

A fixture names the scenarios it proves with `# @tg: verifies::` comments at its top, which `tg trace` reads like those in test code. A fixture that exposes a known bug says why in `known_failure:` and stays in place, like a test marked with `expectFailure`.

Each fixture also lists the tasks the plugin recognizes in its files before and after the changes. The `after` list is read by a new store from the written files, so a fixture checks that what the plugin writes reads back as intended. The `fuzz-*` fixtures mix Obsidian's and CommonMark's Markdown features into one file to find cases the parser or the writer gets wrong.

A fixture's `settings:` can turn on options that change what a save writes, such as `listFiguresInFrontmatter: true`; the `list-figures-*` fixtures check the frontmatter lines a save sets.

<option id="yaml-fixtures" outcome="chosen">

YAML fixtures with whole files before and after. Every save shows up as an exact diff, including empty lines and text outside tasks, and a new case needs no code.

</option>

<option id="inline-tests" outcome="rejected">

Vitest tests that build store state in code. They tend to check only the lines a test is about, and the long Markdown strings with escaped line breaks are hard to read.

</option>

- motivated_by:: [[decisions#Text outside tasks stays in place]] {weight: primary}
- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: secondary}

## Quick-add fixtures

What quick add recognizes is tested with data files: each fixture in `packages/shared/task-parser/test/quick-add/fixtures/` lists typed inputs, grouped, with the enabled languages, "today" and the expected result.

The runner (`packages/shared/task-parser/test/quick-add/quick-add.test.ts`) parses every input with [[packages/shared/task-parser/src/quickAdd/quickAdd.ts#parseSmartInput]] as its own test. Its date words come from the shared tables in `packages/shared/task-parser/src/quickAdd/dateWords.ts`, which the search's date values read too, so these fixtures also guard what `date:` understands. The expected result is strict: fields a case leaves out must come out empty and the title defaults to the input, so a keyword recognized where it should not be fails the case. There is one file per language, one for language combinations, one for language-neutral forms, one for links, one for inline fields, one for template placeholders and one for the scenarios that mix English and Chinese; the format is described in `packages/shared/task-parser/test/quick-add/README.md`. Reading, checking and running such files is shared with the task syntax fixtures (`packages/shared/task-parser/test/yamlFixtures.ts`).

Each language file covers every keyword of its language: dates on a Saturday, a Sunday and a Wednesday, across month and year ends, weekdays with every this, coming and next prefix on five different days, every repeat keyword and interval form, the weekly repeat on each weekday, priority, upper case, whitespace, keywords inside longer words and tags named like keywords. It also combines dates, times, repeat rules, priority and tags in one text, in different orders.

`# @tg: verifies::` comments sit directly above the case or group that matches a scenario one to one, and at the top of a file only when they apply to all of it. A case that exposes a known bug says why in `known_failure:` and stays in place, with the bug listed in `bugs-to-fix.md`.

<option id="quick-add-yaml" outcome="chosen">

YAML fixtures with one line per input. Adding a language or a keyword is a few lines of data, and every language's cases read alike.

</option>

<option id="quick-add-inline" outcome="rejected">

Vitest tests calling the parser in code. They checked only some fields with `toMatchObject`, so stray recognitions went unnoticed.

</option>

## Task syntax fixtures

What the plugin reads from a task line is tested with data files: each fixture in `packages/shared/task-parser/test/task-syntax/fixtures/` lists task lines, grouped, with the expected status, title and attributes.

- motivated_by:: [[decisions#Decisions#Links are opaque to quick add and tags]] {weight: secondary}
- motivated_by:: [[decisions#Decisions#Unread inline fields are opaque]] {weight: secondary}

The runner (`packages/shared/task-parser/test/task-syntax/task-syntax.test.ts`) reads every line with [[packages/shared/task-parser/src/format/taskLine.ts#parseTaskLine]] as its own test, with the English field names. The files use the YAML syntax of the [[testing#Testing#Quick-add fixtures]] and the result is just as strict; the format is described in `packages/shared/task-parser/test/task-syntax/README.md`.

One group of files covers each kind of syntax: task lines and block ids, emoji fields, repeat rules, tags, Markdown fields, links and placeholders as values. The `inside-*` files put every one of them inside a wikilink, a Markdown link, an address, an inline field and a template placeholder, where none may be read. Cases that expose a known bug say why in `known_failure:`, as in the quick-add fixtures.
