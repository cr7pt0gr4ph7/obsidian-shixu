## Why

Folders in "My lists" could only be collapsed. To rename, move or delete one, every list in it had to be changed by itself, or the folder had to
be changed in Obsidian's file explorer, where the colors, pins and order of its lists were lost.

## What Changes

- A folder in "My lists" has a menu, opened by a right-click, a long press or its `⋯` button.
- "Add list" creates a list in the folder.
- "Move folder" moves the folder into another one or to the top level.
- "Rename folder" renames the folder in the vault; its lists keep their appearance, place and pins.
- "Delete folder" moves the folder to the trash after a confirmation, and can be undone. Files in it that are no lists stay.

## Impact

- `packages/plugin/src/view/rail/` (`RailFolderItem.svelte` new, `menus.ts`), `packages/shared/task-store/src/store.ts`,
  `packages/shared/task-store/src/lists/rename.ts` (new), locales
- Specs: sidebar (new "Folder menu"), task-lists (new "Renaming folders", "Moving folders", "Deleting folders", "Undoing a folder
  deletion"), activity-log "Lists renamed since"
