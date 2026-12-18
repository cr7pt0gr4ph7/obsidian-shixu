---
type: Decision
---
# Testing

How the plugin's behavior is checked against the OpenSpec specifications.

## UI tests against a fake Obsidian

The views are tested in jsdom against a stubbed `obsidian` module and an in-memory vault, so every UI scenario in `openspec/specs` can run in Vitest.

Each test names the requirement or scenario it proves with a `verifies::` edge directly above `it(`. Tests that expose a known bug in the current implementation stay in place and fail, with a comment explaining the bug. `bugs-to-fix.md` lists these bugs, and the scenarios that jsdom can only check in part (layout, hover, focus moving on Tab).

The harness lives in `test/ui/`: `harness.ts` builds a plugin with seeded files, settings, language and a fixed "now"; `app.ts` fakes the vault, file manager and workspace; `dom.ts` adds Obsidian's DOM helpers and browser behaviors jsdom lacks (change on blur, focus on click, `matchMedia`, clipboard).

The harness's `lang` option only switches the translations. Default folders, field names and weekday names are computed when the modules load, as in Obsidian, where the language is fixed until a restart. Tests of those set `localStorage.language`, call `vi.resetModules()` and import a fresh copy of the harness, which stands in for starting Obsidian in that language.

The phone layout is pure CSS, so `setup({ width })` loads the compiled stylesheet with each `@media (max-width: …)` block kept or dropped for that width (jsdom ignores media queries), and tests read `getComputedStyle`.

The [[import]] tool is a Node script rather than a view, so `test/ui/import.test.ts` runs it on a temporary export directory and vault and reads its output and the files it writes.
