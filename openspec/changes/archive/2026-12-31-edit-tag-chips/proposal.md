## Why

A tag in a tag field could only be removed and typed again, which also moved it to the end.

## What Changes

- A double-click on a tag's name in the task details, the batch details, "Modify tags" and the context dialog edits it in
  its place, with tag suggestions. Enter or leaving the field takes the new name over, Escape keeps the old one.
- For several tasks, only those that have the tag get the new name, on "Apply".

## Impact

- `packages/plugin/src/view/controls/TagEdit.svelte` (new), the tag fields that use it, `SetEdit.replace` in
  `packages/task-store/src/batchEdit.ts`, locales
- Specs: task-detail (new "Editing a tag in its chip"), contexts "Context dialog"
