## Why

"Undo" says neither what it would take back nor how far back it reaches: the user clicks and reads the notice, once per
action. Undoing the fourth last action takes four clicks, and nothing at the button tells that older changes can be reverted
in "Activity".

## What Changes

- Resting the pointer on the header's "Undo" button, or long-pressing it on a touch device, opens a list of the last five
  actions that can be undone.
- Choosing an action undoes it and every newer one, with one notice.
- A link below the list opens "Activity" for all other actions.
- The button's tooltip is shown above it, so that it doesn't cover the list.

A click on the button still undoes the last action. The phone header has no "Undo" button outside "Goals"; its `⋯` menu keeps its one
"Undo: …" entry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-operations`: new requirement "List of recent actions at the Undo button".

## Impact

`view/header/UndoButton.svelte`, `view/header/undoList.ts`, `view/undoNotice.ts`, `store.ts`.
