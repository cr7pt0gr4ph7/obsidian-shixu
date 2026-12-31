# Settings

Open **Settings → Quiet Tasks** in Obsidian. The first page has the general settings, and **More settings** leads to a page for each other area.

> **Your files stay as they are.** Changing a setting never rewrites your lists. A list takes on a new format when Quiet Tasks next saves it.

## General

| Setting | What it does |
| --- | --- |
| **Language** | The language of the menus, buttons and messages in Quiet Tasks. The words you can type for a new task have their own setting, **Quick add languages**.<br><br>Currently available: English, Chinese or the same as Obsidian. |
| **Quick add languages** | The languages whose words are recognized while you type a task: English, Chinese and German.<br><br>[Learn more about Quick add syntax](quick-add.md) |
| **Default view** | The view you see when you first open the Quiet Tasks tab, also when Obsidian starts with the tab still open.<br><br>Default: My day<br><br>[Learn more about available views](views.md) |
| **Move overdue tasks to today** | Whether to move unfinished tasks to today when Obsidian starts and at midnight. Shelved, blocked, waiting and day-off tasks always keep their date. |
| **Usage hints** | Whether to show small, contextual tips about faster ways to do things, like batch mode. Tips automatically trigger while using Quiet Tasks.<br><br>**Don't show again** on a tip turns off only that tip. **Reset hints** brings all tips back. |

## Folders & files

| Setting | What it does |
| --- | --- |
| **Task folder** | The folder that contains your task lists. Each list corresponds to one Markdown file.<br><br>Default: `Projects/Tasks`<br><br>[Learn more about task lists](file-format.md#list-files) |
| **Goal folder** | The folder that contains your goals. Each goal corresponds to one Markdown file.<br><br>Default: `Projects/Goals`<br><br>[Learn more about Goals](views.md#goals-and-memos) |
| **Memo folder** | The folder that contains your memos. Each memo corresponds to one Markdown file, and subfolders are categories.<br><br>Default: `Projects/Memos`<br><br>[Learn more about Memos](views.md#goals-and-memos) |

### Markdown format

| Setting | What it does |
| --- | --- |
| **Date emoji** | `📅` or `⏳` for the day a task is planned for. Choose `⏳` if you also use the Tasks plugin. |
| **Subtask indentation** | Like Obsidian, a tab, 2 spaces or 4 spaces. |
| **Task statuses** | The boxes of task lines, such as `[/]` for in progress. You can add your own. |
| **Field names** | The names of fields and properties in your files, and for each field whether it is written as its emoji (`⏫`) or with its name (`[important::yes]`). **Use emoji shorthands** switches all fields at once. |
| **Store list appearance in frontmatter** | Keeps the icon, color and layout of a list in its file. |
| **Write list figures to frontmatter** | Adds open and completed tasks, progress and the next date for Bases and Dataview. |

## Adding & editing tasks

| Setting | What it does |
| --- | --- |
| **Default list for incoming tasks** | Where tasks from extensions, links and other plugins go. |
| **Edit task titles by double-click** | Edits the title in its row. A single click then opens the details after a short wait. |
| **Open task details by double-click** | A click then only selects the task. |
| **Swipe actions** | On touchscreens: right to complete, left to open the menu. |

## Planning, focus & motivation

| Setting | What it does |
| --- | --- |
| **Warn N days before deadline** | When a deadline gets highlighted.<br><br>Default: 2 days |
| **Working hours** | One or more periods for [Fit my day](fit-my-day.md), such as `09:00-12:30, 14:00-18:00`. |
| **Manual order**, **Duration tags** | How [What now?](what-now.md) picks a task and how long it thinks a task takes. [Fit my day](fit-my-day.md) uses the duration tags too. |
| **Focus timer** | Countdown or stopwatch, its length, breaks and sounds. |
| **Rest days**, **Show daily goal** | See [Streaks and rest days](streaks.md). |

## History & backups

| Setting | What it does |
| --- | --- |
| **Keep deleted tasks** | How long you can restore a deleted task.<br><br>Default: 30 days |
| **Keep activity log** | How long Activity shows changes.<br><br>Default: 30 days |
| **Backups of the settings file** | How many copies of `data.json` are kept, up to 9.<br><br>Default: 2 |

The backups hold your settings, not your tasks. If `data.json` is missing or damaged when the plugin starts, the newest readable copy is restored and a notice tells you.

## Accessibility

This page collects the settings that can get in the way of screen readers or of using only the keyboard: double-clicks, swipes, animations, and whether `Tab` indents tasks. Each one is also on the page of its area.

## External apps

**Allow external apps** lets programs on this computer show, complete and add tasks while Obsidian is running. It is off until you turn it on, and it applies to this vault on this device only. See [Chrome, Thunderbird and GNOME](external-apps.md).
