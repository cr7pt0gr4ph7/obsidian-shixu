## Why

Tasks can only be seen, completed and added in Obsidian's window. On a GNOME desktop the top bar is always
in sight: an icon there can show what is left today and take a new task without a switch to Obsidian.

## What Changes

- A new package `packages/gnome-extension/` holds an extension for GNOME Shell 46 to 51: an icon in the top bar with
  the number of open tasks, and a menu with a field for a new task and the tasks that are overdue or
  planned for today.
- Tasks are completed and reopened in the menu. New tasks are read by the plugin's own quick add.
- New tasks typed while Obsidian is not running are kept and sent later. The menu can start Obsidian.
- A button on each task shows it in Obsidian.
- The extension reaches the plugin through its server on 127.0.0.1, which the change `external-apps`
  specifies. The user connects it once in the extension's settings and allows it in Obsidian.

## Capabilities

### New Capabilities

- `gnome-extension`: the icon, its menu, adding, completing and opening tasks, the queue and the connection.

### Modified Capabilities

None.

## Impact

- Adds [[openspec:gnome-extension#Today's tasks in the top bar]], [[openspec:gnome-extension#Completing tasks]],
  [[openspec:gnome-extension#Adding tasks]], [[openspec:gnome-extension#Quick-add shortcut]],
  [[openspec:gnome-extension#Connecting to a vault]], [[openspec:gnome-extension#Opening a task in Obsidian]],
  [[openspec:gnome-extension#Connection to Obsidian]], [[openspec:gnome-extension#Starting Obsidian]],
  [[openspec:gnome-extension#Task text is plain text]] and [[openspec:gnome-extension#Language of the extension]].
- Docs: [[gnome#GNOME extension]]. The plugin's code does not change.
- Bound by [[decisions#One pnpm workspace for all packages]].
- Uses the server of [[openspec:external-apps#Local server for apps]].
- New development dependencies: `fflate`, which writes the zip file, and `@quiet-tasks/app-client` for its mock server.
