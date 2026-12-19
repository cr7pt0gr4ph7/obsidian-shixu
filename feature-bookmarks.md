# Bookmarked feature ideas

Feature ideas picked from a review of the plugin on 2026-12-19, in three groups. The numbers are those of the review. Ideas marked "chat" were fleshed out into a proposal in a Claude Code chat named "Shixu feature: <title>"; the others are one-line ideas so far. Notes in italics are conditions set when the idea was bookmarked. Remove an entry once it is implemented or dropped.

## For immediate implementation

| # | Idea | What it is |
|---|---|---|
| 4 | Capture tasks from notes and links (chat) | "Add to Shixu" turns selected text into a task that links back to its note. A file-menu entry and an `obsidian://shixu` link for phone shortcuts. |
| 7 | Richer repeat rules (chat) | Repeat counted from the completion date, "last day of month", several weekdays, an end to a series, skipping one occurrence. Also settles the auto-postpone bug in `bugs-to-fix.md`. |
| 12 | In-progress status and kanban columns by status (chat) | An "in progress" status (`- [/]`), and kanban columns by status, quadrant, date or tag group. |
| 13 | Focus timer and time tracking (chat) | A Pomodoro or stopwatch on a task, shown in the status bar. Time spent is saved on the task and shown in statistics and reports. |
| 16 | Today panel in the sidebar and status bar (chat) | A compact list of today's tasks docked in Obsidian's sidebar, and a "3/8 today" status bar item. |
| 20 | Commands for hotkeys and an API for other plugins (chat) | Commands for task and view actions, so they can get hotkeys. A small API for QuickAdd, Templater and scripts. |
| 22 | Blocked tasks and waiting for people (chat) | A lock on blocked rows and an "Actionable" filter. A "Waiting for" sidebar entry, by person and age. |
| 23 | "What now?" suggestions and a one-task focus view (chat) | One suggested task on a calm screen, with the reason it was picked. |
| 26 | Optional AI assistant (chat) | Off by default, with the user's own API key. Break down a task, turn pasted text into tasks, summarize a week. Always through a preview. |
| 27 | Automation rules (chat) | Small rules: urgent when due within 2 days, `#work` tasks go to the Work list, complete the parent when all subtasks are done. |
| 31 | First-run welcome and discoverability (chat) | A short welcome with example tasks, useful empty states, a "Shortcuts and tips" sheet on `?`, "What's new" after an update. |
| 32 | Daily goals and gentle rewards (chat) | A daily goal as a ring, a quiet "Day complete" moment, rest days that don't break a streak, a few milestones. |
| 33 | Paste many tasks at once (chat) | Pasting several lines or a Markdown list creates one task per line, with a preview. |
| 34 | Inline add row (chat) | A "+ Add task" line in each list and day card that takes quick-add text without the dialog. |
| 37 | Images on tasks (chat) | Paste a screenshot into a task's note, with a thumbnail in the drawer. |
| 41 | Deeper subtasks (chat) | More than one level, indent and outdent with the keyboard, turn a subtask into a task and back. |
| 42 | Per-list defaults (chat) | Defaults for each list. *Only date and tags; store them in the frontmatter of the list.* |
| 45 | Cut, copy and paste tasks, and move with the keyboard (chat) | Alt+↑/↓ to reorder, Ctrl+X/V between lists. |
| 46 | Deadline and do-date as two dates (chat) | "Work on it Tuesday, due Friday": the Tasks plugin's `⏳` and `📅` as two dates of one task. |
| 49 | Week timeline (chat) | The Schedule board for 3 or 7 days side by side. *Use the "list/board" toggle.* |
| 52 | Goals (chat) | Quarterly goals that tasks link to, with progress. |
| 53 | Project header for a list (chat) | A deadline, a progress bar and a "finished" state for a list. *Not all lists are projects: add a per-list flag, turn the icon/color dialog into a "Details" dialog and add the flag to it.* |
| 55 | Completion note (chat) | An optional line on completing a task ("what came of it?"), kept in the note and shown in reports. |
| 57 | Open tasks from links (chat) | Clicking a `[[List#^id]]` link anywhere opens the task in the Shixu drawer, with a hover preview. *Hidden behind a settings toggle.* |
| 59 | Project metadata in frontmatter (chat) | Open count, next due date and progress written to each list file, for Bases and Dataview dashboards. *Hidden behind a settings toggle.* |
| 62 | Swipe actions and a bottom bar on phones (chat) | Swipe right to complete, left to reschedule; a tab bar for the main sections. |

## Bookmarked

| # | Idea | What it is |
|---|---|---|
| 5 | Saved filters in the sidebar (chat) | A combination of filters saved as a named sidebar entry with a live count. *After implementing an advanced search syntax modeled after Obsidian's.* |
| 8 | Habit tracking on the Recurring board (chat) | Per-habit streaks, completion rate and a history strip, plus a habit grid. |
| 17 | Task and list templates (chat) | "Duplicate" in the task menu, reusable checklists with relative dates, new lists from a project skeleton. |
| 18 | Better memos (chat) | Search in memo text, pinning, tags, quick capture, links between memos and tasks. |
| 25 | Plan my day automatically (chat) | "Fit my day" proposes times for today's untimed tasks as ghost blocks, applied as one undo step. |
| 28 | Activity log and recently deleted tasks (chat) | Deleted tasks kept for 30 days. A log of what the plugin changed that survives a restart. |
| 30 | Share cards as images (chat) | A day, month or year as a clean picture to copy or save. *Building upon the advanced search syntax.* |
| 35 | Quick-add autocomplete | Suggestions while typing for `#tags`, lists, dates and repeat rules. |
| 36 | More languages | More interface and quick-add languages, and a simple way to contribute translations. |
| 39 | Close a finished project | Hide a list from the sidebar and boards without deleting it, by hand. |
| 40 | Tag management | Rename, merge, delete and color tags across all tasks. |
| 43 | More batch actions | Add or remove a tag, set priority, pick any date, duplicate. |
| 44 | More ways to sort and group | By created date, alphabet, list or due date, chosen per board. |
| 47 | Snooze | Hide a task until a chosen day, after which it reappears in My day. |
| 48 | Day capacity | Warn when a day has too many tasks, with a "spread over the week" action. |
| 51 | Routines | A morning or evening checklist that resets every day without filling the list files with completed copies. |

An advanced search syntax modeled after Obsidian's is a precondition of idea 5 and has no number of its own.

## For the future

| # | Idea | What it is |
|---|---|---|
| 1 | Task reminders (chat) | Notices or system notifications for tasks with a `⏰` time, with snooze and complete. |
| 2 | Time blocks with a duration in Schedule (chat) | Tasks get a length. Events show it, can be resized, snap to 15-minute steps and sit side by side when they overlap. |
| 3 | Embed task lists in notes (chat) | A `shixu` code block in any note shows a live list of tasks that can be checked off. |
| 14 | Guided weekly review (chat) | "Plan my day" and "Weekly review" flows with one decision per task. |
| 19 | Deeper statistics and a year in review (chat) | Time range picker, year heatmap, breakdowns by tag and weekday, a yearly report. |
| 21 | Timeline (Gantt) board for multi-day tasks (chat) | Days as columns and tasks as bars that can be dragged. |
| 24 | Countdowns and anniversaries (chat) | Birthdays, anniversaries and launches as countdown cards, with yearly repeats on solar or lunar dates. |
| 29 | Turn a task into a note, and tasks on the Canvas (chat) | A note created from a task and linked both ways. A task dragged onto a Canvas as a card. |
