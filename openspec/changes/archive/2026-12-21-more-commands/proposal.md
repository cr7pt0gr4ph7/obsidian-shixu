## Why

The plugin has 10 commands: open the view or one of 7 sections, "Quick add task" and "Copy daily
report". "Unscheduled", "Recurring" and "Memos" have no command. Everything else needs the mouse or
one of the view's fixed keys (`N`, `/`, arrows, Space, Ctrl/Cmd+Z), which do not appear in the
command palette and cannot be rebound in Obsidian's Hotkeys settings. Users who work by keyboard,
use the mobile toolbar, or drive Obsidian with Commander or Advanced URI have nothing to bind for
"complete this task", "move it to tomorrow" or "switch to the next section".

## What Changes

25 new commands, none with a default hotkey. Obsidian shows them as "Quiet Tasks: <name>".

**Available everywhere**

| Command | Chinese | Id |
| --- | --- | --- |
| Open Unscheduled | 打开待排期 | `open-unscheduled` |
| Open Recurring | 打开重复 | `open-recurring` |
| Open Memos | 打开备忘录 | `open-memos` |
| Search tasks | 搜索事项 | `search-tasks` |
| Copy weekly report | 复制周报 | `report-copy-weekly` |
| Copy monthly report | 复制本月月报 | `report-copy-monthly` |

**Only while the Quiet Tasks view is the active tab**

| Command | Chinese | Id | Also needs |
| --- | --- | --- | --- |
| New task in current section | 在当前视图新建事项 | `view-new-task` | |
| Next section | 下一个视图 | `view-next-section` | |
| Previous section | 上一个视图 | `view-previous-section` | |
| Toggle sidebar | 切换侧边栏 | `view-toggle-sidebar` | |
| Toggle hide completed | 切换隐藏已完成 | `view-toggle-hide-completed` | a section with the "Hide completed" toggle |
| Toggle batch mode | 切换批量模式 | `view-toggle-batch-mode` | a section with the "Batch" button |
| Switch between list and board layout | 切换列表 / 看板布局 | `view-switch-layout` | "All" |
| Undo last change | 撤销上一步操作 | `view-undo` | something to undo |

**Only while the Quiet Tasks view is the active tab and a task is selected** (shown in the detail drawer),
or tasks are ticked in batch mode

| Command | Chinese | Id | Batch mode |
| --- | --- | --- | --- |
| Complete or reopen selected task | 完成或重新打开所选事项 | `task-toggle-complete` | completes the ticked open tasks |
| Mark selected task failed | 将所选事项标记失败 | `task-mark-failed` | no |
| Move selected task to today | 所选事项改期到今天 | `task-move-to-today` | yes |
| Move selected task to tomorrow | 所选事项改期到明天 | `task-move-to-tomorrow` | yes |
| Postpone selected task one week | 所选事项顺延一周 | `task-postpone-one-week` | yes |
| Shelve or unshelve selected task | 搁置或取消搁置所选事项 | `task-toggle-shelved` | yes |
| Toggle important on selected task | 切换所选事项的重要标记 | `task-toggle-important` | no |
| Toggle urgent on selected task | 切换所选事项的紧急标记 | `task-toggle-urgent` | no |
| Move selected task to list… | 将所选事项移动到清单… | `task-move-to-list` | yes |
| Delete selected task | 删除所选事项 | `task-delete` | yes |
| Open selected task in its file | 在文件中打开所选事项 | `task-open-in-file` | no |

Further changes:

- "Move selected task to list…" opens a list picker with a search field, like Obsidian's quick
  switcher.
- "Toggle sidebar" hides and shows the sidebar on desktop, which is new; the choice is remembered.
  In the phone layout it opens and closes the sidebar drawer.
- The fixed keys of the view stay as they are. A hotkey the user binds to a command works next to
  them.
- The command ids, old and new, are stable from now on: Obsidian stores hotkeys by id, and
  Commander, Advanced URI and scripts call commands by id.

## Capabilities

### New Capabilities

- `commands`: which commands exist besides the section commands, when each is available, what the
  task commands do with a selected task and in batch mode, and that ids are stable.

### Modified Capabilities

- `main-view`: "Opening the view" gains the commands "Open Unscheduled", "Open Recurring" and "Open
  Memos".
- `sidebar`: new requirement "Hiding the sidebar".

## Dependencies

- `rename-section-keys` should be implemented first, so that the new code uses the new section
  names. Nothing in the behavior depends on it.
- `user-hotkeys-in-tooltips` builds on this change.
- Later features add their own commands under the same id prefixes: the focus timer (`timer-*`),
  the today panel and "What now?" (`open-*`), the in-progress and waiting statuses, keyboard moves,
  indent and outdent, cut, copy and paste of tasks (`task-*`), the week layout of "Schedule"
  (`view-*`).

## Impact

- Code: `src/main.ts` (registration), a new module for the commands (e.g. `src/commands.ts`), the
  task actions shared with the task menu in `src/view/task/row.ts`, the report actions in
  `src/view/header/actions.ts`, batch actions in `src/view/task/batchSelect.ts`, a list picker modal
  in `src/view/modals/`, the sidebar's hidden state in `src/view/context.svelte.ts`,
  `src/view/QxApp.svelte`, `src/settings.ts` and the styles, and new texts in
  `src/locales/en.json` and `src/locales/zh.json`.
- Tests: unit tests for availability and effect of each command against an in-memory store and view
  context; component test for the hidden sidebar.
- Users' files: task files change only through the same store operations the menu uses. `data.json`
  gains the hidden-sidebar preference.
- README: the keyboard shortcuts section lists the commands.
- lat.md sections: [[architecture#Architecture#Plugin entry]], [[view#The Quiet Tasks view#Keyboard]],
  [[view#The Quiet Tasks view#Quiet Tasks view]], [[view#The Quiet Tasks view#Report]], the sidebar section of
  `view.md`, [[settings]].
- Decisions and constraints that bind the area: [[constraints#Obsidian keymap runs first]] (a bound
  hotkey reaches Obsidian before the view's key handler; see the design),
  [[constraints#Input method editors]], [[decisions#Shortcuts named in tooltips]] (unchanged here;
  `user-hotkeys-in-tooltips` extends it), [[decisions#Menu button for every context menu]] (the
  commands repeat menu entries and add no new menu).
- Requirements: adds `[[openspec:commands#Commands and their ids]]`,
  `[[openspec:commands#Command availability]]`, `[[openspec:commands#Search tasks command]]`,
  `[[openspec:commands#Report commands]]`, `[[openspec:commands#View commands]]`,
  `[[openspec:commands#Section cycling]]`, `[[openspec:commands#Selected task commands]]`,
  `[[openspec:commands#Task commands in batch mode]]`, `[[openspec:commands#List picker]]` and
  `[[openspec:sidebar#Hiding the sidebar]]`; modifies `[[openspec:main-view#Opening the view]]`.
  Unchanged and still binding: `[[openspec:main-view#Keyboard shortcuts]]`,
  `[[openspec:main-view#Escape key]]`, `[[openspec:task-rows#Task menu]]`,
  `[[openspec:task-operations#Batch actions]]`.
