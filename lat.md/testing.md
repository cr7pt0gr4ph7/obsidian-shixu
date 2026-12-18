---
type: Decision
---
# Testing

How the plugin's behavior is checked against the OpenSpec specifications.

## UI tests against a fake Obsidian

The views are tested in jsdom against a stubbed `obsidian` module and an in-memory vault, so every UI scenario in `openspec/specs` can run in Vitest.

Each test names the requirement or scenario it proves with a `verifies::` edge directly above `it(`. Tests that expose a known bug in the current implementation stay in place and fail, with a comment explaining the bug.

The harness lives in `test/ui/`: `harness.ts` builds a plugin with seeded files, settings, language and a fixed "now"; `app.ts` fakes the vault, file manager and workspace; `dom.ts` adds Obsidian's DOM helpers and browser behaviors jsdom lacks (change on blur, focus on click, `matchMedia`, clipboard).
