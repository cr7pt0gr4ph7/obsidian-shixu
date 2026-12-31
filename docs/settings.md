# Settings

Open **Settings → Quiet Tasks** in Obsidian. The first page has the general settings, and **More settings** leads to a page for each other area.

> **Your files stay as they are.** Changing a setting never rewrites your lists. A list takes on a new format when Quiet Tasks next saves it.

## General

| Setting | Default | What it does |
| --- | --- | --- |
| **Language** | Same as Obsidian | The language of the menus, buttons and messages in Quiet Tasks. The words you can type for a new task have their own setting, **Quick add languages**.<br><br>Currently available: English, Chinese or the same as Obsidian. |
| **Quick add languages** | English and Chinese | The languages whose words are recognized while you type a task: English, Chinese and German.<br><br>[Learn more about Quick add syntax](quick-add.md) |
| **Default view** | My day | The view you see when you first open the Quiet Tasks tab, also when Obsidian starts with the tab still open.<br><br>[Learn more about available views](views.md) |
| **Move overdue tasks to today** | On | Whether to move unfinished tasks to today when Obsidian starts and at midnight. Shelved, blocked, waiting and day-off tasks always keep their date. |
| **Usage hints** | On | Whether to show small, contextual tips about faster ways to do things, like Batch selection mode. Tips automatically trigger while using Quiet Tasks.<br><br>**Don't show again** on a tip turns off only that tip. **Reset hints** brings all tips back. |

## Folders & files

| Setting | Default | What it does |
| --- | --- | --- |
| **Task folder** | `Projects/Tasks` | The folder that contains your task lists. Each list corresponds to one Markdown file.<br><br>[Learn more about task lists](file-format.md#list-files) |
| **Goal folder** | `Projects/Goals` | The folder that contains your goals. Each goal corresponds to one Markdown file.<br><br>[Learn more about Goals](views.md#goals-and-memos) |
| **Memo folder** | `Projects/Memos` | The folder that contains your memos. Each memo corresponds to one Markdown file, and subfolders are categories.<br><br>[Learn more about Memos](views.md#goals-and-memos) |

### Markdown format

| Setting | Default | What it does |
| --- | --- | --- |
| **Date emoji** | `📅` | `📅` or `⏳` for the day a task is planned for. Choose `⏳` if you also use the Tasks plugin. |
| **Subtask indentation** | Like Obsidian | How subtasks are indented in your task lists.<br><br>**Like Obsidian** uses what Obsidian's editor uses for nested lists: a tab or 4 spaces, depending on its setting "Indent using tabs".<br><br>**1 tab**<br><br><pre>- [ ] Plan the trip<br>→   - [ ] Book the train</pre><br><br>**2 spaces**<br><br><pre>- [ ] Plan the trip<br>··- [ ] Book the train</pre><br><br>**4 spaces**<br><br><pre>- [ ] Plan the trip<br>····- [ ] Book the train</pre> |
| **Task statuses** | Seven built-in statuses | The boxes of task lines, such as `[/]` for in progress. You can add your own. |
| **Field names** | Built-in names, written as emoji | The names of fields and properties in your files, and for each field whether it is written as its emoji (`⏫`) or with its name (`[important::yes]`).<br><br>**Use emoji shorthands** switches all fields at once. |
| **Store list appearance in frontmatter** | Off | Keeps the icon, color and layout of a list in its file. |
| **Write list figures to frontmatter** | Off | Adds open and completed tasks, progress and the next date for Bases and Dataview. |

## Adding & editing tasks

| Setting | Default | What it does |
| --- | --- | --- |
| **Default list for incoming tasks** | Inbox | Where tasks from extensions, links and other plugins go. |
| **Edit task titles by double-click** | On | Edits the title in its row. A single click then opens the details after a short wait. |
| **Open task details by double-click** | Off | A click then only selects the task. |
| **Swipe actions** | On | On touchscreens: right to complete, left to open the menu. |

## Planning, focus & motivation

| Setting | Default | What it does |
| --- | --- | --- |
| **Warn N days before deadline** | 2 days | When a deadline gets highlighted. |
| **Working hours** | `09:00-12:30`, `14:00-18:00` | One or more periods for [Fit my day](fit-my-day.md). |
| **Manual order** | Only as a tie-breaker | When the order of My day counts for the task that [What now?](what-now.md) picks. |
| **Duration tags** | `#5min`, `#15min`, `#30min` and `#1h` | How long [What now?](what-now.md) thinks a task with one of these tags takes. [Fit my day](fit-my-day.md) uses them too. |
| **Focus timer** | Countdown, 25 minutes | Countdown or stopwatch, its length, breaks and sounds. |
| **Rest days** | None | Days you can skip without ending your streak.<br><br>[Learn more about rest days](streaks.md) |
| **Show daily goal** | Off | How many tasks you want to complete each day.<br><br>[Learn more about streaks](streaks.md) |

## History & backups

| Setting | Default | What it does |
| --- | --- | --- |
| **Keep deleted tasks** | 30 days | How long you can restore a deleted task. |
| **Keep activity log** | 30 days | How long Activity shows changes. |
| **Backups of the settings file** | 2 | How many copies of `data.json` are kept, up to 9. |

The backups hold your settings, not your tasks. If `data.json` is missing or damaged when the plugin starts, the newest readable copy is restored and a notice tells you.

## Accessibility

This page collects the settings that can get in the way of screen readers or of using only the keyboard: double-clicks, swipes, animations, and whether `Tab` indents tasks. Each one is also on the page of its area.

## External apps

**Allow external apps** lets programs on this computer show, complete and add tasks while Obsidian is running. It is off until you turn it on, and it applies to this vault on this device only. See [Chrome, Thunderbird and GNOME](external-apps.md).
