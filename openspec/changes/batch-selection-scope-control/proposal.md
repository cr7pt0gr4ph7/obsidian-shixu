---
status: deferred
---
## Why

The scope of the batch selection ("Per view" or "All views", see
[[openspec:task-rows#Global batch selection]]) can only be changed in the plugin's settings. A user who
wants to collect tasks across views just this once has to leave the view, open the settings, change
the selector and come back, and the change clears what was already selected. This proposal records a
control in the view itself. It is open and nothing in it is decided.

## What Changes

- **A switch in the batch bar**: a small toggle, e.g. "This view" / "All views", next to "n selected",
  that changes the same setting as the selector in "Customizations".
- **Where else**: the `⋯` menu on phones could offer the same switch next to "Exit batch edit".

## Open questions

- Should switching from the bar keep the selection instead of clearing it: merge every view's
  selection into one for "All views", and keep the shared selection in the current view for "This
  view"?
- Should the switch change the saved setting, or only the current batch session, going back to the
  setting the next time batch mode is turned on?
- Is the bar wide enough on phones for another control, or does it belong only in the `⋯` menu there?

## Impact

- `openspec/specs/task-rows/spec.md`: "Batch mode" and "Global batch selection".
- `packages/plugin/src/view/header/BatchBar.svelte`, `packages/plugin/src/view/header/actions.ts`.
