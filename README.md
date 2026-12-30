<div align="center">

# Quiet Tasks

**Minimalist, local-first task management & daily planning inside your Markdown vault.**

*My Day · Eisenhower Matrix · Hourly Schedule · Monthly Green Heatmap · Goals · Memos · Statistics*

[Version](https://github.com/quiettasksmd/obsidian-quiet-tasks/releases)
[Obsidian](https://obsidian.md)


[English](#-why-quiet-tasks) · [Views](#-purpose-built-views) · [Markdown Syntax](#-pure-markdown-syntax) · [Installation](#-installation) · [简体中文](#-简体中文)

</div>

## ✨ Why Quiet Tasks?

Most task plugins force a trade-off: either raw text lists that lack visual planning tools, or heavy databases that lock your tasks away from plain Markdown. **Quiet Tasks** gives you the speed and polish of a dedicated task app—while keeping every single task, subtask, note, and memo as clean, human-readable Markdown right in your vault.

* **100% Pure Local Markdown, Zero Lock-in** — Every list is a standard `.md` file in your chosen folder (default `Projects/Tasks`, or `项目/事项` with a Chinese interface). YAML frontmatter and preamble content are always preserved. No hidden database, no cloud sync required, and **no auto-archiving**—full-history search always hits every completed task.

* **From Daily Focus to Monthly Reflection** — Seamlessly switch between views for planning and review: My Day, All & Custom Lists (List + Kanban), Eisenhower Matrix, Hourly Schedule, My Week, My Month Heatmap, Goals, Unscheduled, Recurring, Waiting For, Memos, and Statistics.

* **Built for Real-World Workflows** — Native support for **multi-day continuous tasks** (`🛫 Start` → `📅 End` with live `Day 1/3` progress badges), hierarchical subtasks, sidebar `#Tag` overview & filtering, auto-postponing overdue tasks, one-click **Daily & Monthly Markdown Reports**, and **Create as done** for quick task backfilling.

* **Crafted for Both Desktop & Mobile** — Keyboard-driven speed and drag-and-drop on Desktop; a purpose-built mobile UI with a 48px single-row header, slide-out drawer, 40×40px touch targets, long-press menus, swipe-to-close drawers, and pinned detail actions.

## 🧭 Purpose-Built Views

| View | What It Does | Highlights |
| ----- | ----- | ----- |
| **My Day** (`我的一天`) | Your daily command center | `Today / 3 Days / 7 Days` stacked cards, completion progress bar, auto-postpone overdue tasks, one-click **Copy Daily Report** |
| **All & Custom Lists** (`全部 / 我的清单`) | Organize by project or area | Draggable list order, 16 icons × 12 colors, **List / Kanban** layout per list, kanban columns by list, status (To do / In progress / Waiting / Done) or quadrant, quick filters (`Today / Overdue / Postponed / Important / Urgent / Recurring / #Tag`) |
| **Eisenhower Matrix** (`四象限`) | Prioritize by impact & urgency | Unified 4-quadrant semantic palette (Q1 Rose, Q2 Amber, Q3 Sky, Q4 Slate), filter by List / `#Tag` / Date, single-quadrant zoom |
| **Hourly Schedule** (`日程`) | Time-block your day | `07:00–23:00` timeline with live current-time line, All-Day strip, desktop drag-to-schedule, **Fit my day** |
| **My Week** (`我的一周`) | See the week at a glance | Clean single-column 7-day vertical stream with multi-day task continuation |
| **My Month** (`我的一月`) | Track consistency over time | 5-level GitHub-style **green completion heatmap** + independent continuous day stream + `Completed only` filter + one-click **Copy Monthly Report** |
| **Unscheduled** (`待排期`) | Triage your backlog | Surface tasks without dates and schedule them in one click |
| **Recurring** (`重复`) | Manage habits & routines | Smart deduplication and automatic next-occurrence spawning on completion |
| **Waiting For** (`等待中`) | Follow up with people | Open tasks and subtasks waiting for someone, one card per person with the longest wait first; **Follow up** and **Answer received** in the task menu and the task details |
| **Goals** (`目标`) | Work toward something bigger | One note per goal with a period and an optional target; cards show progress, time left and the next tasks, and mark goals you have not worked on for a while |
| **Memos** (`备忘录`) | Capture quick reference notes | Folder-categorized Markdown memos (default `Projects/Memos`, or `项目/备忘录` with a Chinese interface) with instant Edit / Preview toggle (`Ctrl/Cmd + E`) |
| **Statistics** (`统计复盘`) | Review execution trends | KPI cards and quadrant split for today; any **week, month, quarter, year or custom range** with a comparison to the period before, a bar chart or **year heatmap**, completions by list, `#tag`, context and weekday, and the completed tasks. Tag and list filters apply; click a bar to see its tasks, a tag or list to filter, a task to open it. One-click **Copy Year in Review** |
| **Recently Deleted** (`最近删除`) | Undo a deletion days later | A view of **Activity**, chosen in its header. Tasks deleted in the plugin, by day, with their subtasks and notes: **Restore** to their list (created again if it is gone), **Restore to list**, **Delete forever** or **Empty** |
| **Activity** (`活动记录`) | See what changed, and when | Opened with the icon beside the gear at the bottom of the sidebar. Its header switches between **Changes** and **Recently deleted**. Every change made in the plugin, auto-postpone included, by day; batch entries expand to their tasks, a title opens its task, and date, status and list changes can be **Reverted**, also after a restart |

## 🔥 Standout Capabilities

### 🪄 Fit My Day

The **Fit my day** button in the Schedule's **All day / no time** area proposes a timetable for the shown day in one press. It places the day's open tasks without a time in the free parts of your working hours, around the tasks that already have a time, in the board's sort order (**Priority first**: important and urgent first; **Manual**: the day's own order from My Day), each with a default length and a break after it. Shelved, blocked and waiting tasks are left out.

The proposal is a preview of dashed blocks; nothing is written until you click **Apply**, and **Discard** drops it. Drag a block to another hour, remove it with `✕`, or use its menu (**Earlier**, **Later**, **Morning**, **Afternoon**, **Not today**; on phones, tap the block). Tasks that do not fit are listed under **Did not fit** with a **Move to tomorrow** button. **Apply** writes each time as `⏰ 10:10 [proposed::yes]` in one undo step and never changes dates.

A proposed time belongs to its day: it is removed when the task's date changes (auto-postpone, **Tomorrow**, a drop on another day) and is not copied to the next occurrence of a repeating task. Once you set the time yourself (in the detail drawer or by dropping the task on an hour), the marker is removed and the time counts as fixed. On a day with proposed times the button reads **Re-fit** (**Re-fit from now** on today) and plans those tasks again. The working hours, task length and break are set under **Settings → Planning, focus & motivation → Day planning**.

### 🎯 What Now?

Too many rows to choose from? Press **What now?** in the header (the ✨ button, or `W`) and Quiet Tasks covers the view with **one task to do now**, a short line saying why it was picked ("Starts at 14:00 · Important", "Postponed 3 days") and four big buttons: **Done**, **Not now**, **Later today** and **Open**. It picks from today's open top-level tasks and from tasks whose deadline is today or past, leaving out shelved, blocked, waiting and day-off tasks; a task with subtasks marks its first open one as the **Next step**.

* **Done** completes the task and pauses on "Done. Another?" with **Next**, **That's enough** and **Undo**.
* **Not now** sets the task aside until tomorrow, **Later today** for two hours. Neither changes the task or its postponed count; **Start over** brings skipped tasks back.
* The chips **15 min**, **1 hour** and **An afternoon** show only what fits, measured by the task's estimate or its duration tags (`#5min`, `#15min`, `#30min`, `#1h`, editable in **Settings → Planning, focus & motivation → What now?**). The context chips choose the same context as the sidebar.
* **Start focus** runs the focus timer on the shown task. When nothing is left, the screen says why and offers to **Pull something from Unscheduled**.
* Keys: `Space` done, `→` not now, `L` later today, `Enter` open, `F` focus, `Esc` close. The order of suggestions is fixed rules, not scores: the focused task, a time that is coming up, a near deadline, importance and urgency, postponed days, the last day of a multi-day task, the day's manual order (**Settings → Planning, focus & motivation → What now? → Manual order**: only as a tie-breaker, or always first), then the time and the file order.

### 📅 Multi-Day Continuous Tasks

Assign both a **start date (`🛫`)** and a **date (`📅`)** to any task. Quiet Tasks automatically projects the task across every covered day in **My Day**, **My Week**, **My Month**, **Hourly Schedule**, and **Eisenhower Matrix**, complete with a live progress badge (e.g. `12/8~12/10 · Day 1/3`).

### 🗓️ Dates and Deadlines

The date (`📅`) is the day you plan to work on a task; it moves when you reschedule the task or when it is postponed automatically. The **deadline (`🗓️`)** is the day the task must be done by, and only you change it. A row marks the deadline ("Due Fri") and highlights it as it comes near (**Settings → Planning, focus & motivation → Warn N days before deadline**). A task with only a deadline appears on that day in the planning views.

### 🌱 Gentle Motivation (no points, no badges)

Optional encouragement under **Settings → Planning, focus & motivation**, worked out from your task lists alone:

* **Day complete**: when no task that ends today is open and at least one is done, today's card in **My Day** shows one quiet line, e.g. `Day complete · 7 done`, with a check mark drawn once. It looks at the whole day, whatever filter or context is chosen. The day progress bar leaves out failed tasks and multi-day tasks that continue after today, so it reaches 100% on a finished day.
* **A streak that allows rest**: weekdays chosen under **Rest days** neither break the streak nor are needed for it, and **Allow one missed day a week** forgives one slip per week (Monday to Sunday). The streak card says "Resting today" or "1 day bridged this week", and **Statistics** shows `Longest streak: 21 days · Best day: 9`. From 18:00, today's card reminds you of a streak of 3 days or more that a completion today would keep (with its own toggle).
* **Days off**: set a **Day-off tag**, e.g. `off`, and write `- [ ] Vacation #off 🛫 2026-12-24 📅 2026-12-31`. Every day the task covers counts as a rest day. The task stays on its days, is never moved to today and doesn't count as work. Overdue tasks moved to today after a vacation are not counted as postponed for its days, so `[postponed::N]` counts only the days you were not off.
* **Daily goal**: choose 1 to 10 tasks a day. A small ring in today's card header fills with the top-level tasks completed today and closes at the goal; **My Month** marks the days that reached it, and the streak card names the goal streak ("Goal reached 4 days in a row"). Past days follow the goal as it is set now.

### ⚡ Frictionless Capture & Polished Detail Drawer

* **Natural-Language Quick Add**: Type dates, deadlines (`due friday`), times, priorities, repeat rules, and `#tags` with real-time parsed preview (click a part of it to keep the words as text instead), and also an estimate (`est 2h`), people you wait for (`waiting for Alice`), blockers (`blocked by [[Plan slides]]`, by the title of the other task) and links (`link: [[Note]]`). Other links (`[[Plan 12/9 review]]`, `[text](address)`, `https://…`) stay in the title as they are. The same syntax works when you double-click a task's title to edit it: `#tags` count anywhere, everything else in the text you add at the end.

* **Create as done (`✓ 创建并完成`)**: Backfill a task you already finished today in a single click—no need to create and then check it off.

* **Content-First Detail Drawer**: **Notes**, **Subtasks** and **Links** to notes and web pages sit right at the top where you need them most. The note box starts at a crisp single-line height and **auto-expands** as you type.

* **Instant List Switching & Soft Color Coding**: Tap the color-coded list pill at the top-left of the detail drawer to move a task between lists; subtle pastel accents distinguish dates, recurrence, tags, and notes at a glance.

* **Pinned Footer Actions**: `Complete · Fail · Open File · Delete` stay anchored at the bottom of the drawer and never scroll out of reach. Right-click **Complete** to mark a task done **yesterday** or **on any earlier date** you pick, or to **complete it with a note**: one line is added to the title (`Call Anna -> no answer`), several lines go to the task's note.

### 🔎 Search with a Query Language

The search box understands a query language modeled after Obsidian's search: `"phrases"`, `OR`, `-exclusion`, `(groups)`, `/regular expressions/` and operators such as `tag:#work`, `list:Work`, `context:Home`, `is:important`, `status:open`, `date:this-week`, `deadline:next-7d` or `goal:"Ship v2"`. A term that cannot be read is named below the box, and the empty box lists every operator. See the [search syntax](docs/search-syntax.md).

> **Changed:** `due:`, `deadline:`, `scheduled:`, `goal:`, `waiting:`, `link:` and `estimate:` are operators now: `due:` always means the deadline, `scheduled:` the date. Several words no longer have to appear next to each other (`pay invoice` also finds "invoice" in the title and "pay" in the note; everything found before is still found). `"`, `(`, `)`, a leading `-`, `/…/`, `[…]`, `OR` and a known operator name followed by `:` now have a meaning; put such text in quotes to search for it literally.

### 🌿 Hierarchical Subtasks & `#Tag` Navigation

* Subtasks render with clear indentation, a `1.5px` vertical guide line, and refined typography—keeping open subtasks first and collapsing completed ones neatly. Expand a task and click **Add subtask** below them to add more without opening the details.

* The always-visible **Tags (`标签`)** sidebar section lists every tag with live counts and filters across views (recursively matching subtask tags as well). As in Obsidian, `#Work` and `#work` are one tag; it is shown in the spelling your tasks use most.
  Tags you don't want to see there or on task rows can be hidden in the settings under "Hidden tags".

* While dragging, hold the pointer over the heading of a sidebar section (such as **My lists** or **Tags**) to expand it, or a little longer to collapse it.

## 📝 Pure Markdown Syntax

Every list is a plain `.md` file that stays clean and portable in any Markdown editor. This is an overview; the [file format](docs/file-format.md) lists every field and property.

```
---
icon: briefcase
color: "#2563eb"
---

- [ ] Prepare Q4 architecture review ⏫ 🔺 🛫 2026-12-08 📅 2026-12-10 ⏰ 14:00 #work #review
  > Confirm benchmark numbers with backend team before Friday
  - [x] Collect latency metrics ✅ 2026-12-08
  - [ ] Draft executive summary slides #slides
- [ ] Weekly team sync 🔁 every week 📅 2026-12-11 ⏰ 10:00 #team
- [x] Publish plugin release notes ✅ 2026-12-07 #release
- [-] Cancelled vendor demo #archive

```

| Token | Meaning |
| ----- | ----- |
| `- [ ]` / `- [x]` / `- [-]` | Open / Completed (`✅ YYYY-MM-DD`) / Failed or Cancelled |
| `- [/]` / `- [&]` / `- [<]` / `- [?]` | In progress / Waiting / Scheduled / Unclear. Right-click (or hold, or long-press) a task's circle to pick a status. Other boxes, such as `- [!]`, are kept as written; **Settings → Folders & files → Task statuses** names them, sets their symbols and adds statuses of your own, including `Non-task` lines that are kept in the file but not shown |
| `⏫` / `🔺` | Important / Urgent (maps directly to Eisenhower Quadrants), with **Emoji shorthands** on |
| `[important::yes]` / `[urgent::yes]` | Important / Urgent (maps directly to Eisenhower Quadrants) |
| `[shelved::yes]` / `📑` | Set aside on the **Shelved tasks** card of **My Day** and **My Week** |
| `[postponed::N]` | Number of days the task was postponed, automatically or by moving it to a later date |
| `[proposed::yes]` | The task's `⏰` time was proposed by **Fit my day** (written only by **Apply**; older plugin versions show it as part of the title) |
| `➕ YYYY-MM-DD` | Day the task was created |
| `🛫 YYYY-MM-DD` | Start date (pair with `📅` for multi-day tasks) |
| `📅 YYYY-MM-DD` | Date the task is planned for (choose `⏳` instead under **Settings → Folders & files → Date emoji**; both are always recognized) |
| `🗓️ YYYY-MM-DD` | Deadline: the day the task must be done by |
| `⏰ HH:MM` | Scheduled Time (places task on the Hourly Schedule) |
| `🔁 ...` | Recurrence rule (e.g. `every day`, `every week`, `every month`, `every weekday`) |
| `#tag` | Tag (indexed in the sidebar Tag Overview and filterable across views) |
| `[goal::[[Goal]]]` / `🎯[[Goal]]` | Goal the task counts toward |
| `[blockedBy::[[Work#^k3x9ab]]]` / `⛔[[Work#^k3x9ab]]` | Task that has to be done first, linked by its block id (`^k3x9ab` at the end of its line) |
| `[waiting::[[Alice]], Bob]` `[since::YYYY-MM-DD]` | People the task waits for, and since when |
| `[estimate::1h30m]` / `[spent::45m]` | Estimated time, and the time spent, which the focus timer adds to |
| `[link::[[Note]], https://…]` / `🔗[[Note]]` | Links to notes and web pages. Links that stand after a subtask are written among the subtasks, as `- [link::[[Note]]]` |
| `[order::2]` | Position within a day in **My Day** / **My Week** with manual sorting, written when you drag tasks within a day (field name configurable under **Settings → Folders & files → Field names**) |
| indented `- [ ] ...` | Subtask. Written with a tab or 4 spaces per level like Obsidian's editor, or always with a tab, 2 or 4 spaces (**Settings → Folders & files → Subtask indentation**); every one of them is read |
| `  > text` | Task note, one `>` line per note line |

Nothing you write between your tasks is lost. A task's note is whatever Markdown puts into the task's list item: lines indented under the task (by two spaces for `- [ ] task`), a line of text directly below the task line, and nested bullets that are not tasks (`* idea`). They show up in the task's note in the detail drawer, and the next save writes them as `  > text` note lines. Everything else, such as a paragraph after an empty line, a heading, a quote, a code block, a horizontal rule (`---`) or the empty lines between tasks, belongs to no task and stays exactly as you wrote it. When you reorder, move or delete tasks, this text keeps its place in the file. The only change the plugin makes is to collapse several empty lines in a row into one (except inside code blocks). Task lines inside a fenced code block are not tasks.

The field names are configurable under **Settings → Folders & files → Field names**. They default to the language Obsidian uses on the plugin's first start (`[important::yes]` in English, `[重要::是]` in Chinese); installations from before this setting existed keep the Chinese names. The configured names and the built-in English and Chinese names are recognized when reading. A configured name is only recognized for its own field, even if it is another field's built-in name: with the urgent field named `重要`, `[重要::是]` is read as urgent, not important. Changing a name does not rewrite existing files: a list is written with the new name only when the plugin next saves it, so lines that still use a previous custom name are no longer recognized as flagged.

With **Settings → Folders & files → Store list appearance in frontmatter** turned on (it is off by default), the frontmatter's `icon` and `color` properties hold the list's icon and color, as chosen under **Edit list** in the list menu. While it is off, the plugin keeps them in its settings and ignores these properties. `icon` is one of the 16 icons offered there (e.g. `briefcase`, `star`, `rocket`); `color` is one of the 12 theme colors (`blue`, `green`, `purple`, `orange`, `teal`, `rose`, `indigo`, `amber`, `pink`, `sky`, `emerald`, `slate`) or a hex color such as `"#2563eb"`, which you can pick with **Custom color** in the dialog. When editing the file by hand, put hex colors in quotes: an unquoted `#` starts a YAML comment. Applying an appearance in the plugin writes the line of each value you changed and leaves the rest of the frontmatter as it is; edits made in the editor show up in the view right away. Lists without these properties keep the color and icon the plugin saved in its settings. The same setting keeps the list's layout and kanban columns as `layout: board` (or `list`) and `columns: status` (or `quadrant`), written as soon as you switch them in the header. The property names can be changed under **Settings → Folders & files → Field names** (e.g. if another plugin uses `icon`); changing them does not rewrite existing files.

Two more properties say what a new task in the list starts with: `default-date` is `today`, `tomorrow`, `in N days` (e.g. `in 3 days`), a weekday such as `monday` (the coming Monday) or a date such as `2027-01-31` (used until it has passed), and `default-tags` lists tags with or without `#`, e.g. `default-tags: [out, errand]`. Set them with **Edit list** in the list menu (section **New tasks**), or write them by hand (Obsidian's Properties editor works too). They are always kept in the list file, whatever **Store list appearance in frontmatter** says. The **New task** dialog fills them into its date and tags fields, where you can change or remove them; tasks added from an **Add task** line get them too. A date you type in the title, or the day of the card you add the task on, wins over the default date. Moved tasks, subtasks and repeating copies are left alone. Their names can be changed under **Field names** as well.

Important and urgent are written as the `⏫` / `🔺` emojis shown above when **Settings → Folders & files → Emoji shorthands** is on, and as the `[important::yes]` / `[urgent::yes]` fields when it is off (the default). Both forms are always recognized when reading, so switching the option does not rewrite existing files: a list switches to the new form the next time the plugin saves it. Postponed days are always written as a field.

### 📊 List figures for Bases and Dataview

With **Settings → Folders & files → Write list figures to frontmatter** turned on (it is off by default), every time Quiet Tasks saves a list it also keeps five figures in the list file's frontmatter:

```yaml
tasks-open: 5              # open top-level tasks
tasks-done: 12             # completed top-level tasks
tasks-progress: 71         # done / (open + done), in percent
tasks-next-due: 2026-12-22  # earliest date of an open task that is not shelved (the deadline, if it has no date)
tasks-last-done: 2026-12-18 # latest completion date
```

Subtasks and failed tasks are not counted, and a missing date leaves the value empty. The progress counts all completed tasks of the list, so it differs from the list rows on the Statistics page, which count completions of the last 30 days. The figures depend only on the tasks, never on today's date: a Bases formula such as `note["tasks-next-due"] < today()` shows whether a list is overdue without any file being written.

- The figures are updated only when you change a list in Quiet Tasks (including undo and automatic postponing), in the same write. After you edit a list file by hand, its figures stay as they were until the list's next change in Quiet Tasks, or until you run the command **Update list figures**. Values you change by hand are overwritten; Quiet Tasks never reads them.
- Turning the setting on asks whether to write the figures to all lists now; turning it off asks whether to remove them from all lists. Both are also buttons under the setting (**Update all lists**, **Remove from all lists**), and both change only the figure lines of each file. While the setting is off, existing figure lines are left alone.
- If two devices change the same list while offline, the sync tool may merge the figure lines into values that fit neither, or leave Git conflict markers in the frontmatter; the next change to the list in Quiet Tasks writes correct figures again.
- **Create list dashboard** (a command and a button under the setting) writes a ready-made Bases file, `Lists.base` in the task folder by default, with a table of all lists and cards of the lists with open tasks. It needs Obsidian 1.9 or later with the Bases core plugin. An existing file is never overwritten.
- In Bases formulas and filters, write `note["tasks-open"]`: Bases reads `tasks-open` as a subtraction.
- With Dataview: `TABLE tasks-open, tasks-progress, tasks-next-due FROM "Projects/Tasks"` (use your task folder).

## 💻 Desktop & Mobile Experience

|  | Desktop | Mobile |
| ----- | ----- | ----- |
| **Layout** | Full sidebar + main workspace + right detail drawer | Compact 48px single-row header + slide-out `☰` drawer |
| **Interactions** | Keyboard shortcuts; drag tasks to lists, days, hours, quadrants, repeat rules, people, goals, tags, contexts or the shelf, or onto a note to link them; drop task lines from a note | 40×40px circle touch targets, 500ms long-press task menu, swipe-to-close drawers |
| **Detail View** | Resizable/pinned side drawer with instant autosave | Full-screen sheet with pinned 4-button footer & safe-area clearance above mobile toolbar |
| **Month View** | Split calendar heatmap + scrolling day stream | Fixed top heatmap + independently scrollable bottom day stream |

### ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| ----- | ----- |
| `N` | New task (inherits current list, date, or quadrant) |
| `Shift + N` | Open the **Add task** field of a card |
| `Shift + Enter` or `Ctrl/Cmd + Enter` | In an **Add task** field: add the task and go on to its subtasks; a task the board doesn't show stays there until they are entered. In an **Add subtask** field: add the subtask and go back to adding tasks |
| `/` or `Ctrl/Cmd + F` | Focus full-history instant search |
| `↑` / `↓` | Navigate through visible tasks; in the sidebar (reached with `Tab`): move between its entries, `Enter` opens, `Space` expands or collapses |
| `Alt + ↑` / `Alt + ↓` | Move the selected task up or down (in **Matrix**: to the previous or next quadrant) |
| `Alt + →` / `Alt + ←` | Make the selected task a subtask of the task above, or a subtask a top-level task again |
| `Alt + ↑` / `↓` / `→` / `←` | While a title is edited in its row: move that task and go on typing. In an **Add task** or **Add subtask** field: take the text to the previous or next task or card, one level down or one level up |
| `Tab` / `Shift + Tab` | The same as `Alt + →` / `Alt + ←`, if you turn on **Settings → Accessibility → Tab and Shift+Tab indent tasks** (off by default: `Tab` moves the focus). While the details of a task are open, `Tab` moves into them |
| `Enter` | Open the details of the selected task, if you turn on **Settings → Adding & editing tasks → Open task details by double-click**: a click and `↑` / `↓` then only select a task |
| `Space` | Complete or reopen the selected task |
| `F` | Start focus on the selected task, or pause and resume it |
| `W` | Open **What now?**: one task to do now (on it: `Space` done, `→` not now, `L` later today, `Enter` open) |
| `Shift + click` or `Ctrl/Cmd + click` | On a task: turn on batch mode and select it. On the header of a card, list section or column: turn on batch mode and select its tasks |
| `Ctrl/Cmd + X` / `C` / `V` | Cut, copy and paste tasks; in batch mode, a paste goes after the row you clicked last |
| `Ctrl/Cmd + Z` | Undo last task action; rest the mouse on the **Undo** button (or right-click, hold or long-press it) for the last five actions |
| `Ctrl/Cmd + E` | Toggle Edit / Preview mode in Memos |
| `Esc` | Close **What now?**, cancel a cut, close detail drawer, exit batch/zoom mode, or clear search & filters |

These keys work while the Quiet Tasks view has focus. For other keys, bind hotkeys to the plugin's commands in **Settings → Hotkeys** (filter by `Quiet Tasks`); none has a hotkey by default, and their ids stay the same across versions:

* **Anywhere in Obsidian:** open the task panel, the Today panel or a section (My day, All tasks, Matrix, My week, My month, Schedule, Statistics, Unscheduled, Recurring, Memos), What now?, Quick add task, Search tasks, Copy daily / weekly / monthly report, Pause or resume focus, Stop focus, Start focus on last task and, while **Write list figures to frontmatter** is on, Update list figures and Create list dashboard.
* **While the Quiet Tasks view is the active tab:** New task in current section, Next / Previous section, Toggle sidebar (on desktop this hides the sidebar; a handle at the left edge shows it again), Toggle hide completed, Toggle batch mode, Switch to the next layout (All, lists, My day and My week), Paste tasks, Undo last change.
* **On the task shown in the detail drawer** or, in batch mode, on all ticked tasks: Complete or reopen, Move to today / tomorrow (for a completed task, "today" sets its completion date), Postpone one week, Shelve or unshelve, Move to list… (with a searchable list picker), Move up / down, Indent / Unindent, Cut, Copy, Delete. Not in batch mode: Mark failed, Toggle important / urgent, Start focus, Open in its file.

## 🧩 API for Scripts

Other plugins and scripts (QuickAdd, Templater, Dataview JS, the developer console) can add, find, change and open tasks through `app.plugins.plugins["quiet-tasks"].api`. Changes made through it are saved like changes made in the view: an open view shows them at once, and **Ctrl/Cmd+Z** in the view takes them back.

```js
const api = app.plugins.plugins["quiet-tasks"]?.api; // undefined while Quiet Tasks is disabled or not loaded yet
if (!api) throw new Error("Quiet Tasks is not enabled");
await api.addTask("Call Anna tomorrow #phone", { list: "Work" });
const today = await api.tasks({ date: "today" });
```

Every function except `on` returns a promise, also the ones that only read: **use `await`**. They read the lists first if that hasn't happened yet, so a script that runs right after Obsidian starts gets every task.

### Functions

| Function | Does |
| --- | --- |
| `version` | `2`. Raised only when a documented call changes its behavior. Version 2 names statuses by their ID (`"completed"` instead of version 1's `"done"`). |
| `ready()` | Resolves once the lists are loaded. |
| `lists()` | The names of the lists, in the sidebar's order. |
| `addTask(text, options?)` | Adds a task from text typed like in "New task" (dates, times, repeat rules, `#tags` and priorities are recognized). `options`: `list` (otherwise the one chosen under **Settings → Adding & editing tasks → Default list for incoming tasks**), `parent` (a task reference: the new task becomes its last subtask) and `defaults` (fields used where the text gives none). Resolves to the new task. |
| `addTask(fields)` | Adds a task from fields: `title` (required, taken as it is), `list`, `parent`, `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `tags`, `note`, `subtasks` (titles) and the [deadline, times and links](#deadline-times-and-links) below. |
| `tasks(query?)` | The tasks matching every filter of `query` (see below). |
| `get(ref)` | One task, or `null`. |
| `complete(ref, done = true)` | Completes the task (a repeating task gets its next occurrence), or reopens it with `false`. |
| `setStatus(ref, status)` | Sets the status with that ID: `"open"`, `"in-progress"`, `"waiting"`, `"scheduled"`, `"unclear"`, `"completed"`, `"failed"` or one added in **Settings → Folders & files → Task statuses**. |
| `update(ref, changes)` | Changes `title`, `list` (moves the task to the end of that list), `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `shelved`, `tags`, `note` and the [times and links](#deadline-times-and-links) below. `null` removes a date, time or repeat rule. A later date counts as postponed, as in the view. |
| `remove(ref)` | Deletes the task with its subtasks and note. |
| `pin(ref)` | Gives the task a block id (`^qx-k3m9q2`), so that its `ref` survives renaming. The only other block ids Quiet Tasks writes are those of tasks you choose as blockers. |
| `open(target?)` | Opens the view on `{ section }`, `{ list }` or `{ task }` (the task's list, with the task in the detail drawer). Sections: `all`, `matrix`, `schedule`, `unscheduled`, `recurring`, `waiting`, `memos`, `day`, `week`, `month`, `goals`, `stats`. |
| `on("change", callback)` | Calls `callback` (without arguments) after tasks or lists changed: through the API, in the view, by undo or after a list file was edited elsewhere. One call per change step. Returns a function that removes the callback. |

Each change is one undo step. Asking for what is already the case (completing a completed task, pinning a pinned one) writes nothing.

### Tasks

A task is a plain copy that does not follow later changes; ask again after a change event. Fields: `id`, `ref`, `list`, `path` (the list file), `title`, `status` (the ID of its status, such as `"open"`, `"in-progress"`, `"completed"` or `"failed"`; `"unknown"` for a box no status defines), `statusType` (`"open"`, `"in-progress"`, `"waiting"`, `"completed"`, `"failed"`, `"other"` or `"unknown"`), `date`, `startDate`, `deadline`, `completedAt`, `createdAt` (`YYYY-MM-DD` or `null`), `time` (`HH:mm` or `null`), `repeat` (the rule as written, or `null`), `important`, `urgent`, `shelved`, `postponed` (days), `estimate` and `spent` (minutes, `0` for none), `goals` (names), `blockedBy` (the `ref` of each blocking task; a link for one outside the lists), `waitingFor` (people as written: `Bob` or `[[Alice]]`), `waitingSince` (a date or `null`), `links` (as written), `tags` (without `#`), `note` (one string), `blockId`, `parent` (the parent's `id`, or `null`) and `subtasks`.

### Deadline, times and links

`addTask` (as fields or in `defaults`) and `update` take these too. An array replaces the old values, an empty one removes them.

| Field | Values |
| --- | --- |
| `deadline` | `"YYYY-MM-DD"`, or `null` to remove it. |
| `estimate`, `spent` | Minutes (`90`) or a duration (`"1h30m"`); `0` or `null` removes it. |
| `goals` | Names of existing goals. |
| `blockedBy` | Task references (see below), or `"[[Note#^block]]"` for a task in a note outside the lists. A blocking task without a block id gets one. A task cannot be blocked by itself, its parent or a task that waits for it. |
| `waitingFor`, `waitingSince` | People, as a name or a link (`"[[Alice]]"`), and the day since when; today if you don't give it. |
| `links` | Links to notes (`"[[Note]]"`) and web pages (`"https://…"` or `"[Title](https://…)"`). |

```js
await api.update("Work#Review", { deadline: "2026-12-22", estimate: "1h30m", blockedBy: ["Work#Draft"], waitingFor: ["[[Alice]]"] });
```

### Referring to a task

Every function that takes a task accepts:

* its **`id`**: exact, but only valid until the next change event;
* its **`ref`**, to store in a note or a script: `Work#^qx-k3m9q2` for a task with a block id, otherwise `Work#Call Anna`, which breaks when the task is renamed (use `pin` for references you keep);
* **`{ list, title }`**, the same as the title form, for list names that contain `#`;
* a **task object** returned by the API.

A title can match several tasks of a list (subtasks included). Of several, the one open task is meant. If that does not decide it, `get` and `open` use the first in the file, and the functions that change a task refuse with `ambiguous`.

### Queries

`tasks()` returns the open top-level tasks of every list, each with its `subtasks`, in the sidebar's order and then file order. Filters, all combined:

| Filter | Matches |
| --- | --- |
| `list` | Tasks of that list. |
| `tag` | Tasks with that tag (with or without `#`, ignoring case). |
| `status` | A status ID, `"unknown"` or `"any"`. Without `status` and `statusType`: the tasks that count as open (to do, in progress, waiting, …). |
| `statusType` | Tasks whose status has that type (see `statusType` above). |
| `date` | `"today"`, `"tomorrow"`, `"YYYY-MM-DD"` or `{ from, to }`: tasks whose date, or range from start date to date, covers one of these days. A task with only a deadline counts by its deadline. |
| `unscheduled` | `true`: tasks with neither date, start date nor deadline. |
| `important`, `urgent`, `shelved` | Tasks with that flag set (`true`) or not set (`false`). |
| `text` | Tasks whose title, note, tags or list name contain the text, ignoring case. For the search box's query language, use `queries.queryTasks` (see `docs/internals/search.md`). |
| `subtasks` | `true`: match subtasks too, and return them as results of their own (with `parent`). |

### Errors

A failing call rejects with an `Error` whose `code` is `not-found` (no task matches), `ambiguous`, `unknown-list` (lists are never created by the API) or `invalid` (a missing or malformed argument, e.g. an empty title, `date: "next week"` or an unknown field). A failed call changes no file. `get` resolves to `null` instead of failing with `not-found`. Messages are not part of the API; check `code`.

### What stays the same

The functions, arguments, task fields, reference forms, section names and error codes above keep working while `api.version` is `2`. Later versions may add functions, optional arguments, filters, task fields, `status` and `statusType` values and section names. The query language's functions are a separate object, `app.plugins.plugins["quiet-tasks"].queries` (`parseQuery`, `serializeQuery`, `problemsOf`, `queryTasks`; see [`docs/internals/search.md`](docs/internals/search.md)). Nothing else on the plugin object (`store`, `settings`, …) is part of the API. TypeScript declarations (`QxApi`, `QxTask`, `QxTaskQuery`, …) are in [`packages/plugin/src/plugin-api/api.ts`](packages/plugin/src/plugin-api/api.ts).

A change callback that changes tasks is called again by its own change: avoid such loops in your script.

### Recipes

**QuickAdd** user script (a macro step "User Script") that asks for a task and a list:

```js
module.exports = async ({ app, quickAddApi, obsidian }) => {
  const api = app.plugins.plugins["quiet-tasks"]?.api;
  if (!api) return new obsidian.Notice("Quiet Tasks is not enabled");
  const text = await quickAddApi.inputPrompt("New task");
  if (!text) return;
  const lists = await api.lists();
  const list = await quickAddApi.suggester(lists, lists);
  if (!list) return;
  const task = await api.addTask(text, { list });
  new obsidian.Notice(`Added "${task.title}" to ${task.list}`);
};
```

**Templater**: today's open tasks in the daily note:

```
<%*
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (api) {
  const tasks = await api.tasks({ date: "today" });
  tR += tasks.map((t) => `- ${t.title} (${t.list})`).join("\n");
}
%>
```

**Templater**: a task that links back to the current note:

```
<%*
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (api) await api.addTask({ title: `Follow up on [[${tp.file.title}]]`, list: "Inbox", date: tp.date.now("YYYY-MM-DD", 1) });
%>
```

**Dataview JS**: the open tasks of a list, redrawn after every change:

```js
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (!api) {
  dv.paragraph("Quiet Tasks is not enabled");
} else {
  const render = async () => {
    const tasks = await api.tasks({ list: "Work" });
    dv.container.empty();
    dv.list(tasks.map((t) => (t.important ? `⭐ ${t.title}` : t.title)));
  };
  await render();
  // Stop redrawing once the block is closed
  dv.component.register(api.on("change", () => void render()));
}
```

## 📦 Installation

### Option 1: Obsidian Community Plugins (Recommended)

1. Open **Settings → Community plugins → Browse**.

2. Search for **Quiet Tasks**.

3. Click **Install**, then **Enable**.

### Option 2: Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest GitHub Release](https://github.com/quiettasksmd/obsidian-quiet-tasks/releases/latest).

2. Create the folder `<YourVault>/.obsidian/plugins/quiet-tasks/` and copy all three files into it.

3. Reload Obsidian and enable **Quiet Tasks** under **Settings → Community plugins**.

### Upgrading from Shixu

Quiet Tasks was called **Shixu** before. Obsidian sees it as a new plugin with the id `quiet-tasks`:

1. Disable **Shixu**, then install and enable **Quiet Tasks**. Don't run both at once: they would edit the same list files.
2. On its first start, Quiet Tasks copies your settings, the recently deleted tasks, the activity log and the focus timer from `.obsidian/plugins/shixu/`. Your lists stay in their folders. Uninstall Shixu once everything is there.
3. Change these by hand:
   * **Hotkeys**: bind them again in **Settings → Hotkeys**.
   * **Links**: `obsidian://shixu?…` is now `obsidian://quiet-tasks?…`.
   * **Scripts**: `app.plugins.plugins["shixu"]` is now `app.plugins.plugins["quiet-tasks"]`.
   * **CSS snippets**: classes and variables start with `qx-` instead of `sx-`.
   * **List figures**: `shixu_open`, `shixu_next_due` etc. are now `tasks-open`, `tasks-next-due` etc. The old properties stay in your list files and are no longer updated. Create the list dashboard again, or change the names in your own bases.

### ⚙️ Key Settings

* **Default View**: Choose which view opens first (default: `My Day`).

* **Tasks Folder** (**Settings → Folders & files → Task folder**): Vault folder storing your list `.md` files (default: `Projects/Tasks`; `项目/事项` with a Chinese interface).

* **Memos Folder** (**Settings → Folders & files → Memo folder**): Vault folder storing categorized memo notes (default: `Projects/Memos`; `项目/备忘录` with a Chinese interface).

  The default folders are chosen from Obsidian's language on the plugin's first start and saved, so changing the language later does not move your data. Vaults that already contain `时序/事项` or `时序/备忘录` keep using them.

* **Sort Mode**: chosen in the view, not in the settings tab: click the sort button in the header (on phones: **Change sort** in the `⋯` menu) for `Priority first`, `Date first`, or `Manual` (drag-and-drop order). It applies to all views and is remembered. In **My Day** and **My Week**, dragging a task onto another task of the same day moves it there (dropping it on the day card moves it to the end) and switches to manual sorting; the day's open tasks are then numbered with an `[order::n]` field. Tasks without that field are listed after the numbered ones. A task has one position, shared by every day it appears on. To go back to the automatic order, use the **Reset manual order** button next to a day's `+` button (shown while the day has numbered tasks) or the same item in the day header's right-click menu.

* **Move Overdue Tasks to Today**: Unfinished tasks of past days move to today when Obsidian starts and at midnight. A time proposed by **Fit my day** is removed when its task is moved; a time you chose stays.

* **History**: **Keep deleted tasks** and **Keep activity log** (`7 days`, `30 days` by default, `90 days`, `∞` or `Off`) set how long **Recently Deleted** and **Activity** keep their entries. Both are readable Markdown files, by default `deleted-tasks.md` and `activity-log.md` in the plugin's folder (`.obsidian/plugins/quiet-tasks/`), which is not part of your notes, is removed when the plugin is uninstalled and is not synced by every sync tool. **Activity log file** and **Deleted tasks file** move them, e.g. into the vault; both are also under **Settings → Folders & files → Special files**. The log repeats task titles until its entries expire or it is cleared.

* **Backups**: **Backups of the settings file** sets how many copies of the plugin's settings (`data.json`) are kept next to it in the plugin's folder (`2` by default, up to `9`, or `Off`): `data.json.backup1` is the newest, `data.json.backup2` the one before. A new one is made at most every 3 hours, when settings are saved. If `data.json` is missing or damaged when the plugin starts, the newest readable backup is restored and a notice tells you. To reset all settings, delete the backups together with `data.json`. Your tasks are not part of these backups; they are in your notes.

* **What now?**: **Manual order** (only as a tie-breaker, the default, or always first) and the **Duration tags** that give tasks without an estimate a length for the time chips. Skipped tasks are kept in the plugin's settings file until the day ends.

* **Day Planning**: **Working hours** (`09:00-12:30, 14:00-18:00`, one or more periods separated by commas), **Default task length in minutes** (30) and **Break duration between tasks in minutes** (10) for **Fit my day**. Changing them does not touch your files.

* **External Apps** (desktop only): **Allow external apps** lets programs on this computer, such as browser and mail extensions, show today's tasks, complete them and add new ones while Obsidian is running. It is off by default and applies to this vault on this device only. Each app has to be allowed once: Obsidian shows a dialog with the code that the app shows, and **Disconnect** takes the access back. Web pages and other computers have no access. [Tasks in Chrome, Thunderbird and GNOME](docs/external-apps.md) describes the companion apps: installing, connecting and using them. To write an app of your own, see [the reference](docs/external-apps-api.md).

### 🌐 Interface Language

Unless you choose English or Chinese under **Settings → General → Language**, the interface follows Obsidian's language setting: it is shown in Chinese when Obsidian is set to Chinese (简体中文 / 繁體中文), and in English for every other language. Restart Obsidian after changing its language. Under **Settings → General → Quick add languages** you choose which languages' quick-add keywords are recognized: Chinese (`明天`, `下周五`, `每2周`, `重要`, `下午3点半`, `12月9日`), English (`tomorrow`, `next friday`, `every 2 weeks`, `important`, `3pm`) and German (`am freitag`, `alle 2 tage`, `15 uhr`), in any combination. Each option lists the keywords it recognizes. Chinese and English are enabled by default. `#tags`, times such as `15:30` and dates such as `12/9` and `2026-12-09` always work.

Translations are managed with [i18next](https://www.i18next.com/) and live in `packages/i18n/src/locales/en.json` and `packages/i18n/src/locales/zh.json`; translation keys are type-checked against `en.json` at build time.

### 🛠️ Build from Source

```
git clone https://github.com/quiettasksmd/obsidian-quiet-tasks.git
cd obsidian-quiet-tasks
pnpm install
pnpm build

```

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io/installation). The repository is a pnpm workspace: run the commands in its root. The plugin is the package `packages/plugin/`; the core syntax of search queries is read by [`packages/query-parser/`](packages/query-parser/README.md), template expressions by [`packages/expression-parser/`](packages/expression-parser/README.md). The interface texts are in [`packages/i18n/`](packages/i18n/README.md), general helpers in [`packages/utilities/`](packages/utilities/README.md). [`packages/task-parser/`](packages/task-parser/README.md) reads and writes tasks as Markdown, and [`packages/task-query/`](packages/task-query/README.md) finds the tasks a search query matches. [`packages/calendar/`](packages/calendar/README.md) reads calendar feeds. [`packages/task-store/`](packages/task-store/README.md) keeps the lists of the vault, changes them and saves them. [`packages/task-templates/`](packages/task-templates/README.md) makes tasks and lists from templates, and [`packages/task-views/`](packages/task-views/README.md) decides which tasks a view shows, in which order and with which figures. [`packages/ui-controls/`](packages/ui-controls/README.md) has the controls of the interface, [`packages/ui-obsidian/`](packages/ui-obsidian/README.md) its dialogs, menus and suggestion inputs that need Obsidian. [`packages/app-server/`](packages/app-server/README.md) is the local server for external apps, and [`packages/app-client/`](packages/app-client/README.md) what those apps share; [`packages/webextension-client/`](packages/webextension-client/README.md) is what the two browser extensions share. The Chrome extension is in [`packages/integrations/chrome-extension/`](packages/integrations/chrome-extension/README.md), the Thunderbird add-on in [`packages/integrations/thunderbird-addon/`](packages/integrations/thunderbird-addon/README.md), the GNOME Shell extension in [`packages/integrations/gnome-extension/`](packages/integrations/gnome-extension/README.md).

Inside a package, imports of files in other folders start with a `#` and the package's name, which stands for its `src/` folder: `import { SECTION_NAMES } from "#obsidian-plugin/view/sections"` reads `packages/plugin/src/view/sections.ts`. The `imports` field in each `package.json` defines this.

`pnpm build` type-checks all packages, bundles the plugin and the companion apps, several steps at a time, and compiles the stylesheet `styles.css` from the [Sass](https://sass-lang.com/) partials in `packages/plugin/src/styles/` (one partial per UI component, imported in cascade order by `packages/plugin/src/styles/main.scss`). `pnpm dev` rebuilds `main.js` and `styles.css` on every change. `pnpm -C packages/plugin build` checks and builds only the plugin, `pnpm check` only checks types. A step whose files have not changed is restored from a cache; `pnpm build --no-cache` runs all of them. Edit the `.scss` files, not the generated `styles.css`. The output goes to `packages/plugin/`, together with a copy of `manifest.json`, so that folder can be linked or copied into a vault as `.obsidian/plugins/quiet-tasks`.

`pnpm test` runs the unit and UI tests; to run only some tests of a package, name the package and a path in it, for example `pnpm -C packages/task-parser test test/quick-add`. `pnpm test:affected` runs only the tests that the changes since `origin/v2` are likely to break.

### 🤖 Claude Credentials for the `v2-staging` Branch

The `v2-staging` workflow (`.github/workflows/v2-staging.yml`) keeps the `v2-staging` branch at `v2` with every open, non-draft pull request against `v2` merged on top. Conflicts it has seen before are resolved from recorded resolutions; **new merge conflicts are resolved by Claude Code**, which needs Claude credentials. Without them (or once they expire), a pull request with a new conflict is left out of `v2-staging`, and the run's summary in the Actions tab names it.

The credentials are secrets of the GitHub environment **`claude`**, in which the rebuild job runs. Set **one** of the two:

**Option A: `CLAUDE_CODE_OAUTH_TOKEN` (uses a Claude Pro or Max subscription)**

1. Create a token. If Claude Code is installed locally, run `claude setup-token`; otherwise run it without installing:

   ```
   npx @anthropic-ai/claude-code setup-token
   ```

   It opens (or prints) a sign-in link. Sign in with the Claude account whose subscription should be used, and paste the code it shows back into the terminal if asked. The command then prints the token, which is valid for about a year. No local terminal at hand? A GitHub Codespace (**Code → Codespaces → Create codespace**) works too; delete it afterwards.
2. On GitHub, open the repository's **Settings → Environments → `claude`** (if it is not listed, click **New environment** and name it `claude`).
3. Under **Environment secrets**, click **Add environment secret** (or the ✏️ next to an existing `CLAUDE_CODE_OAUTH_TOKEN` to replace an expired token), name it `CLAUDE_CODE_OAUTH_TOKEN`, paste the token and save.

**When the token expires**, conflict resolution stops (the runs still succeed, but leave conflicting pull requests out). Repeat the steps above to create a new token and replace the secret's value; the next run picks it up. To rebuild at once, run the workflow by hand: **Actions → v2-staging → Run workflow**, with "force" ticked.

**Option B: `ANTHROPIC_API_KEY` (billed per use through the Claude Console)**

1. Sign in at [console.anthropic.com](https://console.anthropic.com), open **API Keys** and click **Create Key**. Copy the key; it is shown only once.
2. On GitHub, open **Settings → Environments → `claude` → Add environment secret**, name it `ANTHROPIC_API_KEY`, paste the key and save.

API keys do not expire on their own, but can be revoked in the Console. Keep only one of the two secrets, so it is clear which one is used.

Notes:

* Never paste a token or key into an issue, a pull request, a chat or a commit; enter it only in the secret's field.
* If the `claude` environment restricts its deployment branches, allow `v2`: every run of the workflow, pull request runs included, runs on `v2`.
* Don't add required reviewers to the environment: every rebuild would then wait for an approval.

## 🇨🇳 简体中文

**Quiet Tasks** 是一款专为 Obsidian 打造的**极简、高颜值、纯本地 Markdown** 任务管理与日程规划插件。

它把「我的一天、四象限、日程时间轴、绿色月度热力图、目标、备忘录、统计复盘」融为一体，同时坚持 **100% 纯本地 Markdown 存储**——没有专有数据库、不自动归档隐藏历史任务，你的每一条任务、子任务与备注，永远是你库里干净可读的标准 `.md` 文件。

### 🌟 核心亮点

* **纯本地 Markdown，数据零锁定**：每个清单就是一个 `.md` 文件（中文界面默认存于 `项目/事项`，其他语言为 `Projects/Tasks`；首次启动时按当时的语言确定并保存），完整保留 YAML Frontmatter 与正文前言；不自动归档，历史已完成任务随时全文检索命中。

* **多个核心视图，覆盖「计划 → 执行 → 复盘」全闭环**：

  * **我的一天**：支持 `今天 / 近3天 / 近7天` 堆叠卡片、进度条、过期任务自动顺延、**一键复制 Markdown 日报**。

  * **全部 & 我的清单**：支持 16 种图标 × 12 种主题色、拖拽排序、**列表 / 看板双视图**、多维快捷筛选（今天 / 已顺延 / 重要 / 紧急 / 重复 / `#标签`）。

  * **四象限**：统一语义色系（Q1 玫红 / Q2 琥珀 / Q3 天蓝 / Q4 灰蓝，绿色专用于已完成与热力图），支持按清单、标签、日期筛选与单象限放大聚焦。

  * **日程时间轴**：`07:00–23:00` 小时级时间轴、实时当前时间线、全天任务区、桌面端拖拽排程；**「安排今天」** 一键在工作时间的空闲时段为未定时间的事项建议时间，预览可调整，「应用」后写入 `⏰ 10:10 [建议::是]`（日期变更时自动移除建议时间；旧版本插件会把该字段显示为标题文字）。

  * **我的一周 & 我的一月**：单列 7 天垂直流 + 类 GitHub **5 阶绿色月度热力图** + 独立滚动日程流 +「仅看已完成」+ **一键复制 Markdown 月报**。

  * **等待中 & 目标**：「等待中」按人列出正在等待他人的事项与子事项，等待最久的在前；「目标」中每个目标是一篇笔记，卡片显示进度、剩余时间与接下来的事项。

  * **待排期 / 重复 / 备忘录 / 统计复盘**：未排期任务集中整理、重复任务自动防重并生成下一次实例、子文件夹分类备忘录（`Ctrl/Cmd + E` 瞬切预览）、2×2 KPI 与趋势复盘图表。

* **现在做什么？**：在顶栏点击 ✨ 按钮或按 `W`，视图被一张卡片覆盖，只显示**现在要做的一件事**、一行选中理由（如“14:00 开始 · 重要”“已顺延 3 天”）以及「完成」「现在不做」「今天晚些」「打开」四个大按钮。它从今天未完成的顶层事项和截止日期为今天或已过的事项中挑选，不包括搁置、阻塞、等待中与休息日的事项；有子事项时标出第一个未完成的为「下一步」。「完成」后停在“完成了。再来一个？”，可「下一个」「今天到此为止」或「撤销」；「现在不做」与「今天晚些」（两小时）不修改事项，也不计入顺延次数。「15 分钟」「1 小时」「一个下午」只显示时长合适的事项（按预估时长或 **设置 → 规划、专注与激励 → 现在做什么？** 中的时长标签，如 `#5min`、`#1h`）；情境标签与侧边栏的选择相同；也可直接开始专注。

* **多天持续任务**：同时设置开始日期（`🛫`）与日期（`📅`），任务自动贯穿覆盖的每一天，并实时显示进度徽章（如 `12/8~12/10 · 第1/3天`）。

* **日期与截止日期**：日期（`📅`）是计划处理事项的那一天，改期或自动顺延时会变化；截止日期（`🗓️`）是事项必须完成的那一天，只有你能修改，临近时会高亮显示。

* **温和的激励（没有积分和徽章）**：在 **设置 → 规划、专注与激励** 中开启，一切都根据事项清单计算：

  * **今日已完成**：今天没有未完成的事项且至少完成一项时，“我的一天”中今天的卡片显示一行“今日已完成 · 共 7 项”，勾号只绘制一次；不受筛选和情境影响。进度条不再计入失败的事项和今天之后才结束的多天事项，完成的一天会显示 100%。

  * **允许休息的连续记录**：「休息日」中选择的星期几既不中断也不要求连续；开启「每周允许中断一天」后，每周（周一至周日）可以有一天不完成。连续卡片会显示“今天休息”或“本周已跳过 1 天”，统计复盘还会显示“最长连续 21 天 · 单日最多 9 项”。18:00 以后，若已连续 3 天以上且今天还没完成事项，今天的卡片会提醒你（可单独关闭）。

  * **休息日标签**：设置「休息日标签」（如 `off`）后写下 `- [ ] 休假 #off 🛫 2026-12-24 📅 2026-12-31`，它覆盖的每一天都算休息日。这样的事项留在原来的日子、不会被顺延到今天，也不算作工作量；休假后顺延到今天的过期事项不会把休假的日子计入 `[顺延::N]`。

  * **每日目标**：可选每天 1 至 10 项。今天卡片标题旁的小圆环随今天完成的顶层事项填充，达成时闭合；“我的一月”标记达成目标的日子，连续卡片显示“连续 4 天达成目标”。过去的日子按当前设置的目标判断。

* **极速新建与顺手好用的详情抽屉**：

  * 支持自然语言智能解析与实时预览（`[[链接]]`、`[文字](地址)` 与网址中的内容保持原样）；

  * 新建窗口内置 **「✓ 创建并完成」** 按钮，补录当天已完成事项一步到位；

  * 详情窗口将 **备注与子任务置顶**，备注框默认单行高度、随字数**自动伸缩**；左上角彩色清单胶囊点击即可直接切换所属清单；底部 **「完成 / 失败 / 打开文件 / 删除」** 固定吸底不随滚动消失；

  * 柔和低饱和色块区分日期、重复、标签与备注，视觉层次清爽不刺眼。

* **最近删除与活动记录**：在插件中删除的事项会保留在「最近删除」中（默认 30 天，可在 **设置 → 历史与备份** 中调整），可连同子事项与备注一起恢复；点击侧边栏底部齿轮旁的图标打开「活动记录」，可在其标题栏切换「更改」与「最近删除」；「活动记录」按天列出插件做过的每项更改（包括自动顺延），日期、状态与清单的更改可在重启后「还原」。两者都是可读的 Markdown 文件，默认位于插件文件夹中，也可移入库中。

* **子任务层级与 `#标签` 体系**：子任务带缩进与 `1.5px` 竖向引导线，未完成置顶、已完成折叠；展开后点击下方的「添加子任务」即可直接添加；侧边栏常驻「标签」总览与计数，点击即可跨视图筛选（自动递归匹配子任务标签）。

* **PC 与移动端双端深度打磨**：桌面端支持快捷键与拖拽；移动端配备 48px 单行顶栏、侧滑 `☰` 抽屉、40×40px 大触控圆圈、500ms 长按快捷菜单、手势滑闭与底部安全区避让。

* **界面语言**：可在设置中选择中文或 English；默认跟随 Obsidian 的语言设置——选择中文（简体 / 繁體）时显示中文界面，选择其他任何语言时显示英文界面（切换语言后需重启 Obsidian）。

### ⌨️ 快捷键与命令

在视图获得焦点时：`N` 新建事项、`Shift + N` 在卡片中添加事项（输入框中按 `Ctrl/Cmd + Enter` 添加后可接着输入子任务，再按一次回到添加事项）、`/` 或 `Ctrl/Cmd + F` 搜索、`↑` / `↓` 选择事项、`Alt + ↑` / `↓` 移动事项、空格完成、`F` 开始或暂停专注、`W` 打开「现在做什么？」、`Shift` 或 `Ctrl/Cmd` + 点击事项进入批量模式并选中该事项（点击卡片标题栏则选中其中全部事项）、`Ctrl/Cmd + X` / `C` / `V` 剪切、复制、粘贴事项、`Ctrl/Cmd + Z` 撤销、`Esc` 取消剪切、关闭详情或退出批量模式。其他按键可在 **设置 → 快捷键** 中为插件的命令绑定（搜索 `Quiet Tasks`）；所有命令默认不带快捷键，命令 ID 在后续版本中保持不变：

* **任何位置可用**：打开任务面板、今日面板或各视图（含待排期、重复、备忘录）、现在做什么？、快速新建事项、搜索事项、复制日报 / 周报 / 本月月报、暂停或继续专注、停止专注、对上一个事项开始专注；开启「将清单统计写入 frontmatter」时，还有更新清单统计与创建清单仪表盘。
* **Quiet Tasks 视图为当前标签页时**：在当前视图新建事项、下一个 / 上一个视图、切换侧边栏（桌面端隐藏侧边栏，左侧边缘的细条可将其恢复）、切换隐藏已完成、切换批量模式、切换列表 / 看板布局（全部、我的一天、我的一周）、粘贴事项、撤销上一步操作。
* **作用于详情抽屉中的事项**（批量模式下作用于所有勾选的事项）：完成或重新打开、改期到今天 / 明天（对已完成的事项，“今天”会设置其完成日期）、顺延一周、搁置或取消搁置、移动到清单…（带搜索的清单选择器）、上移 / 下移、剪切、复制、删除。批量模式下不可用：标记失败、切换重要 / 紧急、开始专注、在文件中打开。

### 📦 安装方式

1. **社区插件市场（推荐）**：打开 Obsidian `设置 → 第三方插件 → 浏览`，搜索 **Quiet Tasks** 并安装启用。

2. **手动安装**：前往 [Releases 页面](https://github.com/quiettasksmd/obsidian-quiet-tasks/releases/latest) 下载 `main.js`、`manifest.json`、`styles.css`，放入 `<你的库>/.obsidian/plugins/quiet-tasks/` 目录后重启 Obsidian 启用即可。

### 从 Shixu 升级

Quiet Tasks 原名 **Shixu（时序）**，新的插件 ID 为 `quiet-tasks`，Obsidian 会将其视为新插件。请先停用 Shixu，再安装并启用 Quiet Tasks（不要同时启用两者）。首次启动时会从 `.obsidian/plugins/shixu/` 复制设置、最近删除、活动日志和专注计时；清单文件保持原位。快捷键需重新绑定，`obsidian://shixu` 链接、脚本中的 `plugins["shixu"]`、CSS 片段中的 `sx-` 前缀以及 `shixu_…` 属性需手动改为 `obsidian://quiet-tasks`、`plugins["quiet-tasks"]`、`qx-` 和 `tasks-…`。

### 🧩 脚本 API

其他插件与脚本（QuickAdd、Templater、Dataview JS、开发者控制台）可以通过 `app.plugins.plugins["quiet-tasks"].api` 新建、查询、修改和打开任务。通过它做出的修改与在视图中操作一样保存：已打开的视图立即显示，在视图中按 **Ctrl/Cmd+Z** 即可撤销。

```js
const api = app.plugins.plugins["quiet-tasks"]?.api; // 插件未启用或尚未加载时为 undefined
await api.addTask("明天给 Anna 打电话 #电话", { list: "工作" });
const today = await api.tasks({ date: "today" });
```

除 `on` 外，所有函数都返回 Promise（包括只读的函数），请使用 **`await`**；若清单尚未读取，会先读取清单。

| 函数 | 作用 |
| --- | --- |
| `version` | `2`；只有已记载的调用行为改变时才会提高。版本 2 用状态 ID 表示状态（版本 1 的 `"done"` 现为 `"completed"`）。 |
| `ready()` | 清单读取完成后 resolve。 |
| `lists()` | 清单名称，按侧边栏顺序。 |
| `addTask(text, options?)` | 按「新建任务」的输入方式解析文本并新建任务；`options`：`list`（未指定时使用 **设置 → 新建与编辑事项 → 外部事项的清单** 中所选的清单）、`parent`（任务引用，新任务成为其最后一个子任务）、`defaults`（文本未给出时使用的字段）。 |
| `addTask(fields)` | 按字段新建任务：`title`（必填，原样使用）、`list`、`parent`、`date`、`startDate`、`deadline`、`time`、`repeat`、`important`、`urgent`、`tags`、`note`、`subtasks`（标题数组）。 |
| `tasks(query?)` | 返回满足 `query` 中所有条件的任务：`list`、`tag`、`status`（状态 ID、`"unknown"` 或 `"any"`；不给 `status` 和 `statusType` 时为所有算作未完成的任务）、`statusType`（状态类型）、`date`（`"today"`、`"tomorrow"`、`YYYY-MM-DD` 或 `{ from, to }`；只有截止日期的任务按截止日期）、`unscheduled`（没有日期、开始日期和截止日期）、`important`、`urgent`、`shelved`、`text`、`subtasks`（`true` 时子任务也单独匹配并返回）。默认只返回顶层任务（含 `subtasks`），按侧边栏与文件顺序。 |
| `get(ref)` | 单个任务，找不到时为 `null`。 |
| `complete(ref, done = true)` | 完成任务（重复任务生成下一次），`false` 时重新打开。 |
| `setStatus(ref, status)` | 设为该 ID 的状态：`"open"`、`"in-progress"`、`"waiting"`、`"scheduled"`、`"unclear"`、`"completed"`、`"failed"` 或在“设置 → 文件夹与文件 → 事项状态”中添加的状态。 |
| `update(ref, changes)` | 修改 `title`、`list`（移到该清单末尾）、`date`、`startDate`、`deadline`、`time`、`repeat`、`important`、`urgent`、`shelved`、`tags`、`note` 及下述时长与关联字段；`null` 删除日期、截止日期、时间、重复规则、预计或实际用时。 |
| `remove(ref)` | 删除任务及其子任务与备注。 |
| `pin(ref)` | 为任务写入块 ID（`^qx-k3m9q2`），使其 `ref` 在改名后仍然有效；除此之外，插件只会为在「受阻于」中选中的事项写入块 ID。 |
| `open(target?)` | 打开视图并显示 `{ section }`（`all`、`matrix`、`schedule`、`unscheduled`、`recurring`、`waiting`、`memos`、`day`、`week`、`month`、`goals`、`stats`）、`{ list }` 或 `{ task }`（在详情抽屉中显示该任务）。 |
| `on("change", callback)` | 任务或清单变化后（通过 API、在视图中、撤销、或清单文件在别处被编辑后）调用 `callback`，每个修改步骤调用一次；返回取消订阅的函数。 |

**任务对象**是不会随之变化的普通副本，字段：`id`、`ref`、`list`、`path`、`title`、`status`（状态 ID，如 `"open"`、`"in-progress"`、`"completed"`、`"failed"`；没有状态定义的勾选框为 `"unknown"`）、`statusType`（`"open"`、`"in-progress"`、`"waiting"`、`"completed"`、`"failed"`、`"other"` 或 `"unknown"`）、`date`、`startDate`、`deadline`、`completedAt`、`createdAt`、`time`、`repeat`、`important`、`urgent`、`shelved`、`postponed`、`estimate`、`spent`（分钟，无则为 `0`）、`goals`（目标名称）、`blockedBy`（受阻于的任务的 `ref`）、`waitingFor`（等待的人）、`waitingSince`、`links`（链接）、`tags`、`note`、`blockId`、`parent`、`subtasks`。

**截止日期、时长与关联**：`addTask`（字段或 `defaults`）与 `update` 还接受 `deadline`、`estimate` 与 `spent`（分钟数或 `"1h30m"`）、`goals`（已有目标的名称）、`blockedBy`（任务引用）、`waitingFor`（姓名或 `"[[Alice]]"`）、`waitingSince` 与 `links`（笔记链接或网址）。数组会替换原有的值，空数组则清除。

**引用任务**：可使用 `id`（到下一次变化事件前有效）、`ref`（有块 ID 时为 `工作#^qx-k3m9q2`，否则为 `工作#给 Anna 打电话`，改名后失效；需要长期保存的引用请先 `pin`）、`{ list, title }` 或 API 返回的任务对象。同名任务有多个时，取其中唯一未完成的那个；仍无法确定时，`get` 与 `open` 取文件中的第一个，修改任务的函数则以 `ambiguous` 拒绝。

**错误**：失败的调用以带 `code` 的 `Error` 拒绝：`not-found`、`ambiguous`、`unknown-list`（API 不会新建清单）、`invalid`（参数缺失或格式错误）；失败的调用不会修改任何文件。

**稳定性**：`api.version` 为 `2` 期间，以上函数、参数、字段、引用形式、视图名称与错误代码保持不变；以后的版本可能增加函数、可选参数、筛选条件、字段与取值。查询语言的函数是另一个对象 `app.plugins.plugins["quiet-tasks"].queries`（`parseQuery`、`serializeQuery`、`problemsOf`、`queryTasks`，见 [`docs/internals/search.md`](docs/internals/search.md)）。插件对象上的其他内容（`store`、`settings` 等）不属于 API。TypeScript 类型声明见 [`packages/plugin/src/plugin-api/api.ts`](packages/plugin/src/plugin-api/api.ts)；QuickAdd、Templater 与 Dataview JS 的示例见上方英文部分的 "Recipes"。

<div align="center">

If **Quiet Tasks** helps you stay calm and focused, consider giving it a ⭐ on [GitHub](https://github.com/quiettasksmd/obsidian-quiet-tasks)!

</div>
