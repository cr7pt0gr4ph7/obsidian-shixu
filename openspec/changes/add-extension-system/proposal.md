## Why

The features of Quiet Tasks are wired into each other. The focus timer alone is named in the plugin class, the
store, the commands, the keyboard handling, the header, the task menu, the rows, the detail drawer
and "What now?". A new feature has to touch all of these places, and a user who doesn't need a
feature cannot remove it from the interface.

This change adds an extension system: a feature becomes a **sub-plugin** that adds **extensions** to
**extension points** of the core, and that can be loaded and unloaded while Quiet Tasks runs. Two existing
features move onto it, which proves the interfaces before others follow.

## What Changes

- Sub-plugins are bundled in `main.js` and loaded together at start. The order in which they are
  loaded makes no difference.
- `register(key, extension)` with these extension points:
  - for data: `task-field` (a `[name::value]` field of a task line);
  - for the view: `section`, `sidebar-group`, `task-row-item` (after the title, or right-aligned with
    the other details), `header-item`, `task-menu-item`, `detail-section`;
  - for the rest: `command`, `view-key`, `settings-group`, `status-bar`, `task-lifecycle`, `task-timer`.
- "Focus timer" and "Memos" become sub-plugins. While they are switched on, nothing changes for the user.
- New group "Features" in the settings with a switch for each of them, both on by default. Switching
  one off removes it from the interface at once, without a restart, and leaves every file as it is.
- A feature that fails to start is reported and left out; the rest of Quiet Tasks works.

**Not part of this change**

- An extension point for repeat rules. It is left out for now; rules are read as they are today.
- Loading code at runtime, and extensions from other Obsidian plugins.
- Extension points for quick add, the search language, cards in "Statistics" and panes of their own.
- Moving further features out. Estimates and spent time stay in the core: "What now?", the planning
  boards, the reports and the API use them.

## Capabilities

### New Capabilities

- `extension-system`: what switching a feature off and on does, the stable order of what features add,
  and a feature that fails.

### Modified Capabilities

- `task-file-format`: new requirement "Fields of a feature that is not available".
- `settings`: new requirement "Features settings".
- `focus-timer`: new requirements "Switching the focus timer off" and "Session when the focus timer is
  switched off".
- `memos`: new requirements "Switching Memos off" and "View without Memos".

## Impact

- **Code** (`packages/plugin/src/`): new folder `extensions/` (registry, host, interfaces); `main.ts`,
  `commands.ts`, `tasks/format/` (fields), `store.ts` (`onClose`, `onRemove`), `settings/view.ts`, `focus/`, and in `view/` the
  sections, sidebar, header, rows, task menu, detail drawer, keyboard and "What now?".
- **Files and settings:** no change of format. One new setting holds the features that are switched off.
- **lat.md sections touched:** [[lat.md/architecture#Architecture#Plugin entry]],
  [[lat.md/architecture#Architecture#Focus timer]], [[lat.md/view#The Quiet Tasks view#Section]],
  [[lat.md/view#The Quiet Tasks view#Section#Memos]], [[lat.md/view#The Quiet Tasks view#Task row]],
  [[lat.md/view#The Quiet Tasks view#Commands]], [[lat.md/data-model#Data model#Field names]],
  [[lat.md/data-model#Data model#Template placeholder]].
- **Decisions and constraints that bind it:** [[lat.md/constraints#Constraints#Inline field syntax]],
  [[lat.md/constraints#Constraints#Hotkeys are stored per command id]],
  [[lat.md/decisions#Decisions#Stable command ids with prefixes]],
  [[lat.md/decisions#Decisions#Cheap setup per task row]], [[lat.md/decisions#Decisions#One view with sections]],
  [[lat.md/decisions#Decisions#Timer owned by the plugin]],
  [[lat.md/decisions#Decisions#Unread inline fields are opaque]],
  [[lat.md/decisions#Decisions#Placeholders are kept beside the values]].
- **Requirements added:** `[[openspec:extension-system#Switching a feature off and on]]`,
  `[[openspec:extension-system#Data of a feature that is off]]`, `[[openspec:extension-system#Stable order]]`, `[[openspec:extension-system#Feature that fails]]`,
  `[[openspec:task-file-format#Fields of a feature that is not available]]`, `[[openspec:settings#Features settings]]`,
  `[[openspec:focus-timer#Switching the focus timer off]]`,
  `[[openspec:focus-timer#Session when the focus timer is switched off]]`, `[[openspec:memos#Switching Memos off]]`,
  `[[openspec:memos#View without Memos]]`.
- **Related work:** the branch `claude/v2-extension-system` has an earlier draft of the same idea, aimed at other
  Obsidian plugins (change `extension-system`). Only one of the two should be implemented.
