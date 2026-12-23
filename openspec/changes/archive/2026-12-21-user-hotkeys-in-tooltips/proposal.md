## Why

Tooltips name the view's fixed keys: "New task (N)", "Search (/)", `complete "a" (Ctrl+Z)`. With
`more-commands`, the user can bind their own hotkeys to the same actions and to actions that have no
fixed key ("Batch", "Hide completed", the layout switch). Those hotkeys are only visible in
Obsidian's Hotkeys settings. The reason tooltips name shortcuts at all is that a shortcut is learned
where the control is used; that holds for the user's own hotkeys too, which are easy to forget some
weeks after binding them.

## What Changes

- A control of the view whose action is also a command names the hotkey the user bound to that
  command, after the fixed key: "New task (N, Alt+N)", `complete "a" (Ctrl+Z, Alt+U)`.
- A control without a fixed key names the user's hotkey alone once one is bound: "Batch (Alt+B)",
  "Hide completed (Alt+H)". Without a bound hotkey its tooltip stays as it is.
- Keys are written as in the other tooltips: Ctrl, Alt, Shift, with Cmd for Ctrl on macOS.
- A changed hotkey shows up without restarting Obsidian.
- Tooltips in dialogs and in the detail drawer are not affected: their keys belong to no command.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `main-view`: "Shortcuts in tooltips" also names the user's hotkey of a control's command.

## Dependencies

- Requires `more-commands` (the commands the hotkeys are bound to). It must be implemented first.

## Impact

- Code: `src/view/shortcuts.ts` (looking up and formatting a command's hotkey), the header
  components in `src/view/header/` that build the tooltips, and how the view learns that hotkeys
  changed.
- Uses Obsidian's hotkey manager (`app.hotkeyManager`), which is not part of the public API; without
  it the tooltips name the fixed keys only.
- Tests: unit tests for the formatting and the lookup with a stubbed hotkey manager; component tests
  for the header tooltips.
- Users' files: none.
- lat.md sections: [[view#The Quiet Tasks view#Keyboard#Shortcut tooltips]].
- Decisions and constraints that bind the area: [[decisions#Shortcuts named in tooltips]] (this
  change extends it to the user's hotkeys; its format and its two rejected options stay),
  [[constraints#Obsidian keymap runs first]].
- Requirements: modifies `[[openspec:main-view#Shortcuts in tooltips]]`. Unchanged:
  `[[openspec:new-task-dialog#Shortcuts in tooltips]]`,
  `[[openspec:task-detail#Shortcuts in tooltips]]`.
