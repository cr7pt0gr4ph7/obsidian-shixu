---
type: Concept
openspec: [task-statuses, what-now, task-file-format, task-lists, recurrence, memos, list-figures, task-dependencies, waiting-for, focus-timer, task-links, recently-deleted, activity-log, task-operations, task-rows, calendar-events, templates]
---
# Data model

The things Quiet Tasks manages and how each one appears in the vault. Every term here has one meaning across specs, code and tests.

All of it is plain Markdown in the user's vault; see [[decisions#Plain Markdown as the only data store]].

## List

A named collection of tasks, stored as one Markdown file in the task folder. Its name is the file path relative to that folder without `.md`, so `Work/Projects` is a list in a subfolder.

A list also has a color (one of 12 theme colors or a custom hex color), an icon (one of 48), a position in the list order and possibly a favorite pin. Color and icon come from the list file's frontmatter if the user turned that on (see [[data-model#List#List appearance]]), otherwise from the plugin settings; order and pin are kept in the settings, keyed by the list's name, and follow the list when it is renamed in the plugin. A list without a color or icon from either source gets one automatically. A list created in the plugin goes to the top of the order, or of its folder ([[decisions#New lists on top]]); lists only found in the vault follow the ordered ones by name.

When the vault has no list file at all, the plugin offers a placeholder "Inbox" whose file is only created with its first task.

- defines:: [[openspec:task-lists#List discovery]]
- defines:: [[openspec:task-lists#Placeholder inbox]]
- defines:: [[openspec:task-lists#List order]]
- defines:: [[openspec:task-lists#List color and icon]]
- defines:: [[openspec:task-lists#Default list icon]]

### List appearance

A list's color and icon as written in its file's frontmatter, e.g. `color: teal` or `color: "#2563eb"` and `icon: star`. The property names default to `icon` and `color` and can be changed in the settings.

The same setting keeps the list's layout and groupings as `layout: list`, `board` or `matrix`, and `list-group-by:` and `board-group-by:` with `status` or `list`. They are written as soon as they are switched; a missing or invalid value means the List layout, grouped by list in the List layout and by status in the Board layout ([[packages/shared/task-store/src/store.ts#TaskStore#listLayoutOf]], [[packages/shared/task-store/src/store.ts#TaskStore#setListLayout]]; [[decisions#Layout written to the frontmatter when switched]]). While it is off they are kept in `listLayouts` of the store settings ([[packages/shared/task-store/src/settings.ts#ListLayoutChoice]]), which follow renames and deletions of the list.

This applies only while the setting "Store list appearance in frontmatter" is on; it is off by default, and then color and icon live in the settings alone and these properties are ignored.

A valid value in the file wins over one saved in the settings; color and icon are resolved separately. Invalid values are ignored and left in the file. Only "Apply" in the "Edit list" dialog writes the two lines, each only if the user changed it there, and it removes the list's old entry for a written line from the settings ([[packages/shared/task-store/src/store.ts#TaskStore#saveListProperties]]). A theme color is shown with a `c-<name>` class, a hex color with an inline `--qx-c` ([[packages/shared/task-store/src/lists/appearance.ts#listColorClass]], [[packages/shared/task-store/src/lists/appearance.ts#listColorVar]]).

- defines:: [[openspec:task-lists#List appearance in the frontmatter]]
- defines:: [[openspec:task-lists#Writing the list appearance]]
- defines:: [[openspec:task-lists#List appearance dialog]]
- defines:: [[openspec:task-lists#Pages of icons]]
- defines:: [[openspec:task-lists#Swipes on the icons]]
- defines:: [[openspec:task-lists#Keyboard in the color and icon palettes]]
- defines:: [[openspec:task-lists#Layout and grouping in the frontmatter]]
- defines:: [[openspec:settings#Layout property names]]
- defines:: [[openspec:settings#List property names]]
- defines:: [[openspec:settings#Storing the list appearance]]

#### Custom list color

A list color outside the 12 theme colors, written as a quoted hex value (`color: "#2563eb"`). The "Edit list" dialog offers it as a "Custom color" swatch after the theme colors.

While the list appearance is not stored in the frontmatter, the hex value is kept in the settings instead.

The swatch shows "+" until the custom color is selected, then a check mark, and opens the system color picker. Picked values are saved as lowercase `#rrggbb` ([[packages/shared/task-store/src/lists/appearance.ts#normalizeHexColor]]); a hex value from the file that the user leaves alone is written back as it is. The dialog is `packages/plugin/src/view/modals/ListAppearance.svelte`. See [[decisions#Native color picker]].

- defines:: [[openspec:task-lists#Custom color in the list appearance dialog]]

#### Random list color

The "Randomize colors" button, an icon at the right edge of the "Color" heading, selects one of the other 11 theme colors at random, so every click changes the color ([[packages/shared/task-store/src/lists/appearance.ts#randomColor]]).

It is part of the picker shared by "Edit list" and the context dialog (`packages/plugin/src/view/modals/AppearancePicker.svelte`). Colors used by other lists or contexts are not left out, and a custom color stays on its swatch.

- defines:: [[openspec:task-lists#Random color in the list appearance dialog]]

### List figures

Five computed properties in a list file's frontmatter (`tasks-open`, `tasks-done`, `tasks-progress`, `tasks-next-due`, `tasks-last-done`), counted over its top-level tasks for Bases and Dataview.

They are written only while "Write list figures to frontmatter" is on.

Open and completed tasks are counted, failed tasks and subtasks are not; progress is done / (open + done) in whole percent; the next date is the earliest date of an open task that is not shelved, for a deadline-only task its deadline; the last completion is the latest `✅` date. A missing date leaves nothing after the colon. The figures never depend on today's date, and the plugin never reads them: the tasks are the only source. See [[decisions#Computed list figures in the frontmatter]].

The list dashboard is a `.base` file the plugin writes once, on request ([[packages/plugin/src/dashboard.ts#listDashboardBase]]): a table of all list files of the task folder and cards of the lists with open tasks. Its "Overdue" column is a Bases formula over `tasks-next-due` and `today()`.

- defines:: [[openspec:list-figures#List figures]]
- defines:: [[openspec:list-figures#Writing the list figures]]
- defines:: [[openspec:list-figures#Figures in all lists]]
- defines:: [[openspec:list-figures#List dashboard]]
### List defaults

What a new top-level task in a list starts with, kept in two properties of the list file's frontmatter: `default-date` (`today`, `tomorrow`, `in N days`, a weekday or a date `YYYY-MM-DD`) and `default-tags` (e.g. `[out, errand]`).

They are always read from and written to the file, whatever "Store list appearance in frontmatter" says. The date is resolved when a task is created; a weekday means the coming one, 1 to 7 days ahead, and a calendar date is used until it has passed. Other values are ignored and left in the file ([[packages/shared/task-store/src/lists/defaults.ts#parseDefaultDate]], [[packages/shared/task-store/src/lists/defaults.ts#parseDefaultTags]]).

The section "New tasks" of the "Edit list" dialog shows and edits them; "Apply" writes only a changed default and removes one set to "None" or left empty, together with the lines of a block-style list ([[packages/shared/task-parser/src/format/frontmatter.ts#replaceFrontmatterProp]]). How a new task gets them is described in [[task-lifecycle#Creating a task#Context defaults]]. See [[decisions#List defaults in the frontmatter]].

- defines:: [[openspec:task-lists#List defaults in the frontmatter]]
- defines:: [[openspec:task-lists#Writing the list defaults]]
- defines:: [[openspec:task-lists#List defaults in the list dialog]]
- defines:: [[openspec:settings#List property names]]

### List file

The Markdown file of a list: optional YAML frontmatter, a level-1 heading with the list's name, an optional preamble, then the task section.

The plugin keeps the frontmatter (apart from the appearance and default lines it writes on request, see [[data-model#List#List appearance]] and [[data-model#List#List defaults]]) and the preamble verbatim and rewrites the heading and the task section whenever it saves the list. The task section starts at the first task line outside a fenced code block. Runs of empty lines outside code blocks are collapsed into one on save.

- defines:: [[openspec:task-file-format#List file layout]]
- defines:: [[openspec:task-file-format#Reading the task section]]
- defines:: [[openspec:task-file-format#Repeated empty lines are collapsed]]

### Text outside tasks

Lines of the task section that belong to no task's list item: a paragraph after an empty line, a heading, a quote, a code block, a horizontal rule, and the empty lines between tasks.

The plugin keeps them verbatim, each run at its position among the top-level tasks (before the task that followed it when the list was read, or at the end). Reordering, deleting or moving tasks away leaves the text in place.

- defines:: [[openspec:task-file-format#Text outside tasks is kept]]

### Preamble

Free text between a list file's heading and its first task line. It belongs to the list, not to any task, and is written back unchanged.

- defines:: [[openspec:task-file-format#Reading the task section]]

### Task folder

The vault folder whose Markdown files, at any depth, are the lists. It defaults to `Projects/Tasks` (`项目/事项` in Chinese); `/` means the vault root.

If the memo folder lies inside the task folder, its files are memos, not lists, and the other way round. The [[data-model#Deleted tasks file]], the [[data-model#Activity log]] and the files of the [[data-model#Template#Template folder]] are neither lists nor memos, wherever they lie.

- defines:: [[openspec:task-lists#List discovery]]
- defines:: [[openspec:settings#Folder settings]]

## Task

One line of a list's task section, starting with `-` and an optional status box, followed by the title and attributes. Tasks nest: a task can hold subtasks and a note.

The title is what remains of the line after the plugin has removed every attribute it recognizes. A block id at the end of the line (`^id`, which links like `[[List#^id]]` point to) is kept apart from the title and always written last, so the links keep working. A task carries: status, title, tags, created date, start date, date, time, repeat rule, the important and urgent flags, completion date, postponed counter, manual order and the two time fields ([[data-model#Time fields]]).

- defines:: [[openspec:task-file-format#Task lines]]
- defines:: [[openspec:task-file-format#Date attributes in a task line]]
- defines:: [[openspec:task-file-format#Status and field attributes]]
- defines:: [[openspec:task-file-format#Writing task lines]]
- defines:: [[openspec:task-file-format#Block ids at the end of task lines]]
- defines:: [[openspec:task-file-format#Block ids written on request]]

The plugin writes a block id only when a script asks for one ([[api#Task reference]]) or the user picks a task without one as a blocker ([[data-model#Blocker]]); see [[decisions#Block ids only on request]] and [[decisions#Block ids only on blockers]].

### Top-level task

A task directly in the list, not a subtask. Boards, counts, quick filters, statistics, shelving and a card's "select all" work on top-level tasks; subtasks travel with their parent.

- defines:: [[openspec:planning-boards#Tasks on a day]]
- defines:: [[openspec:statistics-and-reports#KPI cards]]

Batch actions are the exception: subtasks can be selected one by one, see [[task-lifecycle#Batch actions#Subtasks in a selection]].

### Subtask

A task line indented deeper than the task line above it. Subtasks have the same attributes as tasks, are written one level deeper, and move, copy and delete together with their parent.

The setting "Subtask indentation" chooses what one level is: like Obsidian's editor by default (a tab or four spaces), or always a tab, two or four spaces (see [[decisions#Subtask indentation follows the editor]]). Any indentation is read.

- defines:: [[openspec:task-file-format#Subtasks and note lines]]
- defines:: [[openspec:task-file-format#Subtask indentation]]

### Note

Free text attached to a task: the lines a CommonMark parser puts into the task's list item, other than its subtasks, written as `>` lines right below the task line (before its subtasks).

That covers `>` lines and plain text indented to the task's content column (two spaces for `- [ ] a`), a lazy continuation line directly below the task line, and nested list items that are not tasks. Note lines are stored relative to the content column. The detail drawer saves the note by the same rule: each line becomes a note line, and a run of empty lines outside code becomes one empty line, so editing a note keeps its blocks apart.

An empty note line is written as an empty line (as `>` inside code), and a callout after other note text starts a new quote, so the note's blocks and callouts render as they did before the save.

- defines:: [[openspec:task-file-format#Subtasks and note lines]]
- defines:: [[openspec:task-detail#Title and note]]

## Task status

A task's box (the character between `[` and `]`) names its status: a status the user defines on the settings page "Task statuses", with an ID, boxes, a symbol, a label and a type.

The type decides what the plugin does with it. Open, In progress, Waiting/Blocked, Other and a box no status defines (Unknown) count as open; Completed (`[x]`, with a `✅` date) and Failed (`[-]`, with a `❌` date) are closed. Other is never overdue. A line of the type Non-task is kept in the file and shown nowhere. "Done" in progress bars and statistics means completed; failed tasks count as closed but not done.

The defaults are `[ ]` To do, `[/]` In progress, `[&]` Waiting, `[<]` Scheduled, `[?]` Unclear, `[x]`/`[X]` Completed and `[-]` Failed. In memory, `TaskNode.status` is the first box of the task's status, or the unknown box as written ([[packages/shared/task-parser/src/statuses.ts#canonicalBox]]); every question about a status goes through the helpers of [[packages/shared/task-parser/src/statuses.ts]].

Hiding completed tasks hides both completed and failed tasks.

- defines:: [[openspec:task-statuses#Status definitions]]
- defines:: [[openspec:task-statuses#Status types]]
- defines:: [[openspec:task-statuses#Default statuses]]
- defines:: [[openspec:task-statuses#Unknown boxes]]
- defines:: [[openspec:task-statuses#Tasks of the type Other]]
- defines:: [[openspec:task-statuses#Non-task lines]]

- defines:: [[openspec:task-file-format#Task lines]]
- defines:: [[openspec:task-operations#Completing, failing and reopening]]
- defines:: [[openspec:main-view#Hide completed tasks]]

## Task dates

A task has up to five dates: created (`➕`), start (`🛫`), date (`📅` or `⏳`), deadline (`🗓️`) and completion (`✅`/`❌`). The date is the one every board plans by; a time (`⏰`) refines it.

"The date" is the day the task is planned for, written with `📅` or `⏳` depending on the selected date emoji; both mean the same to the plugin. See [[decisions#Tasks plugin emoji syntax with inline fields]].

- defines:: [[openspec:task-file-format#Date attributes in a task line]]
- defines:: [[openspec:task-file-format#Selectable date emoji]]
- defines:: [[openspec:task-file-format#Created date]]

### Deadline

The day a task must be done by, written `🗓️ YYYY-MM-DD` after the date. Only editing it moves it: auto-postpone, the menu, quick dates, drops and batch actions change the date alone. See [[decisions#Deadline as a second date with its own emoji]].

A task with a deadline but neither a date nor a start date is a deadline-only task. It is placed, sorted, filtered and counted by its deadline ([[packages/shared/task-parser/src/taskDates.ts#planDate]], [[decisions#Deadline-only tasks sit on their deadline]]), is never auto-postponed and gets a date, without a postponement, as soon as it is moved to a day. For any other task the deadline places nothing.

Open rows show the deadline as a mark ("Due Fri"), highlighted "Warn N days before deadline" days before it or when the date is after it, and reading "Overdue N days" once it has passed ([[decisions#Deadline shown as a row mark only]]). A repeating task's next occurrence keeps the distance between date and deadline ([[decisions#Repeats keep the distance to the deadline]]).

With `⏳` selected, a `📅` next to the `⏳` date is read as the deadline, since the Tasks plugin writes the deadline that way ([[decisions#Due emoji beside the scheduled emoji is the deadline]]).

The two are labelled apart in every interface language: "Date" and "Deadline" in English, "日期" and "截止日期" in Chinese, where "截止日期" is only ever the deadline.

- defines:: [[openspec:task-file-format#Deadline attribute]]
- defines:: [[openspec:task-operations#Deadline-only tasks]]
- defines:: [[openspec:task-operations#Overdue by deadline]]
- defines:: [[openspec:task-operations#Deadline of the next occurrence]]
- defines:: [[openspec:task-rows#Deadline mark]]

### Proposed time

A time (`⏰`) that "Fit my day" chose, marked with `[proposed::yes]` after the shelved mark. It belongs to its day: the plugin may plan it again ("Re-fit") and removes it with its mark when the task's date changes.

A time the user sets by hand, in the drawer or by a drop on an hour slot, drops the mark and is the user's from then on. Completing, failing and reopening keep both; the next occurrence of a repeating task gets no proposed time. Without a time the mark means nothing and is not written. See [[decisions#Proposed times are marked in the task line]] and [[decisions#A proposed time belongs to its day]].

The rules live in [[packages/shared/task-store/src/tasks/edit.ts#dropProposedTime]], called by every operation that changes a date, and in [[packages/shared/task-store/src/tasks/edit.ts#applyPatch]], which drops the mark when a time is set (for a single task and for a batch), and in [[packages/shared/task-store/src/store.ts#TaskStore#edit]], which the plugin API uses.

- defines:: [[openspec:task-file-format#Proposed time marker]]
- defines:: [[openspec:task-operations#Proposed times belong to their day]]

### Multi-day task

A task with a start date and an equal or later date. It appears on every day of its range and shows its position, e.g. `12/8~12/10 · day 2/3`.

A task with only a start date appears on its start date alone.

Dropped in the timeline, a multi-day task keeps its length: its start date moves with its date ([[packages/shared/task-store/src/store.ts#TaskStore#dropInTimeline]]). A drop on a day card of the list layout changes only the date.

- defines:: [[openspec:planning-boards#Tasks on a day]]
- defines:: [[openspec:planning-boards#Multi-day progress badge]]

### Overdue task

An open task whose date is before today. Overdue tasks also appear on today on the planning boards, but not with the filter "Today" ([[decisions#Today and Overdue are separate filters]]); with auto-postpone on they are moved to today when Obsidian starts or the day changes, except those on the [[data-model#Shelf]].

A deadline-only task whose deadline is before today appears on today too, but keeps its deadline. Any open task whose deadline has passed counts as overdue in the "Overdue" and "Postponed" filters and in "Statistics" ([[packages/shared/task-parser/src/taskDates.ts#deadlinePassed]]).

- defines:: [[openspec:planning-boards#Tasks on a day]]
- defines:: [[openspec:task-operations#Automatic postponing of overdue tasks]]

### Day off

A day covered by a day-off task: a dated top-level task, open or completed, with exactly the day-off tag set in the settings (no tag set: no days off). Days off work like rest days for the streak.

A day-off task is a marker, not work: it is shown as a row on its days, but not on today when it is past, auto-postpone leaves it alone, and it counts neither in a day's open number, the day progress or "Day complete" nor as a completion for the streak, the records and the daily goal. See [[decisions#Days off as tagged tasks]] and [[packages/shared/task-parser/src/taskDates.ts#dayOffDates]].

- defines:: [[openspec:planning-boards#Days off]]

### Unscheduled task

A task with neither a date (`📅`/`⏳`), a start date (`🛫`) nor a deadline (`🗓️`). The "Unscheduled" board lists them for triage, its sidebar counts the open ones, and the matrix shows them under "No date".

A completed task without these dates appears on its completion date on the planning boards, and stays unscheduled ([[decisions#Completed tasks without a date sit on their completion date]]).

Deadline-only tasks are not unscheduled; the board lists them only with its toggle "Show deadline-only tasks".

- defines:: [[openspec:unscheduled-board#Unscheduled board]]
- defines:: [[openspec:sidebar#Section counts]]
- defines:: [[openspec:matrix-board#Dated and undated filter]]

All three use the one predicate [[packages/shared/task-parser/src/taskDates.ts#isUnscheduled]].

## Postponed counter

The number of days a task has been pushed back, kept in `[postponed::N]`. Moving a task to a later date adds the difference; giving it no date, or a date today or earlier, resets it.

Rows and the detail drawer show it as "Postponed N days"; the quick filter and matrix filter "Postponed" also include overdue tasks and tasks whose deadline has passed.

It counts moves of the date only: setting, changing or removing a [[data-model#Task dates#Deadline]] leaves it as it is.

Auto-postpone adds only the overdue days that are not days off, so a task left open through a vacation is not counted as postponed for it ([[decisions#Days off are not postponed days]]).

- defines:: [[openspec:task-operations#Postponed counter]]
- defines:: [[openspec:task-operations#Postponed counter on rescheduling]]
- defines:: [[openspec:task-detail#Priority and postponed badge]]

## Priority

Two independent flags, important and urgent, that place a task in one of the four Eisenhower quadrants. They are written as `[important::yes]` / `[urgent::yes]` fields or as `⏫` / `🔺` shorthands.

The quadrants are Ⅰ important and urgent, Ⅱ important only, Ⅲ urgent only and Ⅳ neither. "Priority first" sorting orders open tasks Ⅰ, Ⅱ, Ⅲ, Ⅳ.

- defines:: [[openspec:task-file-format#Status and field attributes]]
- defines:: [[openspec:task-file-format#Emoji or field per attribute]]
- defines:: [[openspec:matrix-board#Quadrants]]

## Shelf

Top-level tasks set aside from the days of "My day" and "My week", marked shelved with `[shelved::yes]` or the `📑` shorthand. They are shown in the "Shelved tasks" card below the days of both boards, whatever their date.

Shelving only adds or removes the mark: the date and every other attribute stay, and auto-postpone skips shelved tasks. Moving a shelved task to a day, also to a day or hour of the timeline, takes it off the shelf; the timeline never shows shelved tasks in its columns. Other boards show shelved tasks as usual. See [[decisions#Shelving keeps the date]].

- defines:: [[openspec:planning-boards#Shelved tasks card]]
- defines:: [[openspec:planning-boards#Shelving from My day and My week]]
- defines:: [[openspec:task-operations#Shelving tasks]]
- defines:: [[openspec:task-file-format#Shelved marker]]

## Blocker

A task that another task waits on. The blocked task links to the blocker's block id, `[blockedBy::[[Work#^inv1]]]` or `⛔[[Work#^inv1]]`; the blocker can be in any list or in any note of the vault.

Both forms are read, also on one line; the choice of the field picks the one written ([[decisions#Emoji or field is chosen per field]]), after `[order::N]`. A `⛔` without a link (the Tasks plugin's `⛔ abc123`) stays in the title. Links are kept as written. A blocker without a block id gets one when it is picked (`^` and six lowercase letters or digits). Whether a task is blocked is never written: an open task is blocked while one of its direct blockers is open, computed by [[packages/shared/task-store/src/blockers/dependencies.ts#DependencyIndex]] from the lists and, for other notes, from Obsidian's metadata cache. Links that lead nowhere, to a block that is no task, or name no block, are unknown blockers and never block. The next occurrence of a repeating task starts without blockers; deleting a blocker removes the links to it, moving it to another list rewrites them. See [[decisions#Blockers as Obsidian block links]] and [[decisions#Blocked state is derived]].

- defines:: [[openspec:task-dependencies#Blocked-by links in a task line]]
- defines:: [[openspec:task-dependencies#Writing blocked-by links]]
- defines:: [[openspec:task-dependencies#Blockers and blocked tasks]]
- defines:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]

## Waiting for a person

An open task that waits for one or more people: `[waiting::[[Alice]], Bob] [since::2026-12-10]`, each person a link to their note or a plain name, with the day the waiting began.

The fields are always written as fields, after the blockers. A `since` field without a person, or an empty `waiting` field, stays in the title. Entries name the same person when their links resolve to the same note or their names match without case ([[packages/shared/task-store/src/blockers/dependencies.ts#personOf]]). A completed task keeps the fields but is not waiting. See [[decisions#Waiting is a field, not a status]] and [[decisions#A person is a note or a name]].

- defines:: [[openspec:waiting-for#Waiting fields in a task line]]
- defines:: [[openspec:waiting-for#People]]

## Link

A note, web page or mail a task refers to: a wikilink, a Markdown link or a web address. A link has a type, which decides its icon and tooltip: `source`, the note a task was captured from ([[decisions#Source link as a link type]]), or `link`, any other.

Links have a place among the task's subtasks. Links before all subtasks are written on the task line, `[link::[[Plan]], https://example.com]` or `🔗[[Plan]]`, with source links first as `[source::[[Note]]]` or `↪️[[Note]]`; once one follows a subtask, every link is an indented line, `- [link::[[Plan]]]`. Each link remembers the subtasks before it ([[packages/shared/task-parser/src/taskLinks.ts#taskItems]]). See [[decisions#Links among the subtasks]].

A link to a mail is a Markdown link with a `mid:` address (RFC 2392), `[Invoice](mid:abc@example.com)`, as the apps send it. The address holds the mail's `Message-ID` and is kept as it is. A bare `mid:` address is no link: it may contain characters that end a field.

- defines:: [[openspec:task-links#Link types]]
- defines:: [[openspec:task-links#Links in a task line]]
- defines:: [[openspec:task-links#Links among subtasks]]

## Actionable task

An open task that is neither blocked nor waiting: one the user can work on now. The quick filter and the matrix toggle "Actionable" and the total of the day progress bar use this one rule.

- defines:: [[openspec:task-dependencies#Actionable tasks]]

## Tag

A `#tag` in a task's line, following Obsidian's tag rules: letters of any script, digits, `_`, `-` and `/`, but not purely numeric. `/` nests tags into a tree.

Tags are stored in the title text and written right after the title. A task matches a tag filter if it or one of its subtasks has the tag. The tag filter narrows the task boards and the figures of "Statistics" alike.

Case doesn't matter: `#Work` and `#work` are one tag. Compare tags with [[packages/shared/task-parser/src/text/tags.ts#sameTag]], or key maps by [[packages/shared/task-parser/src/text/tags.ts#tagKey]]. Where a tag stands for all tasks, it has the spelling from [[packages/shared/task-parser/src/tagSpellings.ts#tagSpellings]]; a task keeps its own. See [[decisions#Most used spelling of a tag]].

The sidebar sorts tags by open count, then by name. In tree display each level keeps that order, tags without children first; a group sits where its first tag would.

A `#` inside a link starts no tag, so `[[Note #Heading]]` keeps its heading ([[packages/shared/task-parser/src/text/links.ts#maskLinks]]). The same goes for every other attribute of a task line ([[decisions#Links are opaque to quick add and tags]]).

- defines:: [[openspec:task-file-format#Tag recognition]]
- defines:: [[openspec:main-view#Tag filter]]
- defines:: [[openspec:sidebar#Tags group]]
- defines:: [[openspec:sidebar#Tags in different cases]]
- defines:: [[openspec:sidebar#Tag tree display]]

## Skip

A note that the user set a task aside on the "What now?" screen with "Not now" or, until a time, "Later today". It lives in the settings, never in the task line, and lasts until the day ends.

Skips are saved as `whatNowSkips` in `data.json`: the day they belong to and, per skip, the task's list, title, date and created date, its block id if it has one, and the end time of "Later today" or none. A skip finds its task by the block id, otherwise by the other fields ([[packages/shared/task-views/src/whatNow.ts#skipMatches]]), so a renamed or moved task without a block id is offered again. The plugin writes no block id for a skip; see [[decisions#Skipped tasks found by content]] and [[decisions#Skips saved with the settings]].

Loading drops malformed skips and those of another day ([[packages/shared/task-views/src/whatNow.ts#validSkips]]), and the day rollover empties the list. A skip changes no task and is no undo step ([[decisions#Skipping never changes the task]]).

- defines:: [[openspec:what-now#Not now]]
- defines:: [[openspec:what-now#Later today]]
- defines:: [[openspec:what-now#Skips are remembered]]

## Duration tag

A tag the user declares as a task length, such as `#5min` for 5 minutes. The "What now?" time hint and "Fit my day" read it for tasks without an estimate.

The tags and their minutes are the setting `durationTags`, initially `#5min`, `#15min`, `#30min` and `#1h`. A task's length for both is its remaining estimate (at least 5 minutes), otherwise the minutes of its shortest duration tag, otherwise unknown ([[packages/shared/task-views/src/whatNow.ts#taskLength]]). "Fit my day" plans a task of unknown length with its default length. See [[decisions#Length from the estimate, then from duration tags]] and [[decisions#Timetable lengths from the estimate]].

- defines:: [[openspec:what-now#Time hint]]

## Repeat rule

The text after `🔁` that tells how a task recurs. A standard rule is `every [N] day|weekday|week|month|year[s]`; anything else is a custom rule, kept verbatim and treated as "next day".

A standard rule may be followed by the continuations of the Tasks plugin (`on the 15th`, `at 9`, `until June 30, 2027`, `for 10 times`, `when done`; see [[constraints#Tasks plugin task format]]). They are kept with the rule as written and shown with it, but not evaluated: the next date and the "Recurring" column follow the standard rule in front. Other words after a standard rule belong to the title. Code: [[packages/shared/task-parser/src/text/repeat.ts#leadingRepeatRule]].

A custom rule ends at the next attribute marker or at the first `#` that starts a [[data-model#Tag]], so a tag typed after the rule stays a tag; a `#` inside a word or before a number stays in the rule. The plugin writes tags before `🔁`.

Completing a repeating task inserts its next occurrence as a new open copy, so the completed one stays as history. See [[decisions#Next occurrence as a new copy]].

- defines:: [[openspec:task-file-format#Repeat rule syntax]]
- defines:: [[openspec:recurrence#Standard repeat rules]]
- defines:: [[openspec:recurrence#Human-readable rule names]]

### Next occurrence

The open copy of a repeating task created when it is completed. Its date is the old date advanced by whole periods of the rule until it lies after today, with month-end clamping.

- defines:: [[openspec:recurrence#Next occurrence date]]
- defines:: [[openspec:task-operations#Next occurrence of repeating tasks]]

## Manual order

The user's own order of tasks. Within a list it is the order of lines in the file; within a day it is the `[order::N]` field, one value per task shared by every day the task appears on.

Dragging a task into place switches the sort mode to "Manual". "Reset manual order" removes the order fields of a day.

- defines:: [[openspec:task-operations#Manual order within lists]]
- defines:: [[openspec:task-operations#Manual order within a day]]
- defines:: [[openspec:task-operations#Shared day order and reset]]

## Field names

The keys of the inline fields (important, urgent, shelved, proposed, postponed, order, goal, blocked-by, waiting, since, estimate, spent, link, source, the dates, time and repeat rule) and the word for "yes". Configurable.

`[scheduled::…]` is the date (`📅` or `⏳`) and `[due::…]` the deadline (`🗓️`), see [[decisions#Date fields are named as in Dataview]]. Each field with an emoji has a choice of the form that is written ([[decisions#Emoji or field is chosen per field]]).

The built-in English (`important`) and Chinese (`重要`) names are read too, unless taken. Fields with any other name stay in the title as written ([[decisions#Unread inline fields are opaque]]).

The names of the goal properties and the state words in [[goals#Goal]] notes are configurable the same way ([[decisions#Every name in a goal note is a setting]]).

- defines:: [[openspec:task-file-format#Configurable field names]]
- defines:: [[openspec:task-file-format#Date, time and repeat fields]]
- defines:: [[openspec:settings#Goal field and property name settings]]
- defines:: [[openspec:settings#Initial goal settings]]
- defines:: [[openspec:task-file-format#Field values and renaming]]
- defines:: [[openspec:task-file-format#Unknown fields are kept whole]]
- defines:: [[openspec:settings#Markdown field settings]]
- defines:: [[openspec:task-dependencies#Blocked-by field name]]
- defines:: [[openspec:waiting-for#Waiting field names]]

## Template placeholder

Text of the form `{{…}}` that is to be filled in later. Where an attribute's value is expected (`⏰ {{time+5m}}`), it is that attribute's placeholder: the attribute is unset, and the text is written back.

See [[decisions#Placeholders are kept beside the values]]. What the text between the braces means is defined by [[architecture#Architecture#Parsers#Template expressions]].

- defines:: [[openspec:task-file-format#Template placeholders]]

## Template

A Markdown file in the list file format in the [[data-model#Template#Template folder]], used to create tasks or lists. Templates are read when offered, never cached, and are edited, renamed and deleted as files.

The plugin fills in placeholders only when a template is used. Each holds an expression with the fields `date` (the template's day), `time` (now) and `title` (the list's name), after a date marker or `⏰` and in titles, notes and text. See [[decisions#Placeholders of templates are expressions]]. Code: [[packages/shared/task-templates/src/placeholders.ts#fillPlaceholders]], [[packages/shared/task-templates/src/templates.ts#useTemplateTask]].

- defines:: [[openspec:templates#Template files]]
- defines:: [[openspec:templates#Date placeholders]]
- defines:: [[openspec:templates#Text placeholders]]
- defines:: [[openspec:templates#Time placeholders]]
- defines:: [[openspec:templates#Placeholders without a value]]
- defines:: [[openspec:templates#Tasks made from a template]]
- defines:: [[openspec:templates#Opening a template]]

### Task template

A template in the task subfolder whose first top-level task, with its subtasks and note, becomes a new task. Other tasks and text in the file are ignored.

The given day (the dialog's date, the card's day) becomes the date of the template's task, and the other dates move with it ([[packages/shared/task-templates/src/templates.ts#taskFromTemplate]]).

- defines:: [[openspec:templates#Task templates hold one task]]
- defines:: [[openspec:templates#The template's day]]
- defines:: [[openspec:templates#Saving a task as a template]]
- defines:: [[openspec:templates#Template suggestions]]

### List template

A template in the list subfolder that becomes a whole new list: frontmatter, preamble, tasks and text.

Its color and icon are always in the frontmatter and are applied to the new list, into the settings while appearance is not kept in the frontmatter.

A list template with date placeholders asks for a "Start" day, which `{{date}}` stands for ([[packages/shared/task-templates/src/templates.ts#listStarter]]).

- defines:: [[openspec:templates#Saving a list as a template]]
- defines:: [[openspec:templates#New list from a template]]

### Template folder

The vault folder of the templates, `Projects/Templates` by default (`项目/模板` in Chinese), with the subfolders `Tasks` and `Lists` (`事项`, `清单`) whose names are saved on first launch.

Its files are never lists, memos or goals, even inside the task folder.

- defines:: [[openspec:settings#Folder settings]]
- defines:: [[openspec:task-lists#List discovery]]

## Time fields

A task's planned length, `[estimate::2h]`, and the time spent on it, `[spent::1h30m]`, both in whole minutes and written as hours and minutes; zero is not written.

Several ways to write a duration are read and one is written ([[packages/shared/utilities/src/duration.ts#parseDuration]], [[packages/shared/utilities/src/duration.ts#formatDuration]]); the drawer also takes pomodoros, converted with the focus length ([[packages/shared/utilities/src/duration.ts#parseDurationInput]]). A subtask has its own fields; rows and the planned time of a day show a task with its subtasks ([[packages/shared/utilities/src/duration.ts#taskTime]]). See [[decisions#Time fields as inline fields]] and [[decisions#Durations stored as time]].

The next occurrence of a repeating task keeps the estimate and starts with no spent time; the completed task keeps both.

- defines:: [[openspec:task-file-format#Time fields]]
- defines:: [[openspec:task-rows#Time on rows]]
- defines:: [[openspec:task-detail#Time in the drawer]]
- defines:: [[openspec:task-operations#Time fields when tasks are copied or moved]]
- defines:: [[openspec:planning-boards#Planned time of a day]]

## Calendar feed

A calendar the user subscribed to in the settings: a name, a source (an `https`, `http` or `webcal` address, or a `.ics` file in the vault), a color and an "Enabled" switch, saved in `calendarFeeds`.

An address may be kept in Obsidian's secret storage instead, under the secret name `quiet-tasks-calendar-<id>` ([[decisions#Feed addresses where the user chooses]]). Code: [[packages/shared/calendar/src/feeds.ts#CalendarFeed]], [[packages/shared/calendar/src/feeds.ts#sourceKind]].

- defines:: [[openspec:calendar-events#Calendar feeds]]
- defines:: [[openspec:calendar-events#Feed sources]]

### Calendar event

One occurrence of a feed's event on one day, read-only: title, location, description, start and end or an all-day range, shown on the planning boards in the feed's color but never a task.

A recurring event yields one occurrence per day it happens; an event that spans days appears on each with its part of the time ("until 01:00") or as all-day for the days in between ([[packages/shared/calendar/src/days.ts#eventsOnDay]]). Events whose identifier ends in `@quiet-tasks` are the plugin's own export and are skipped. See [[decisions#Calendar events are not tasks]].

- defines:: [[openspec:calendar-events#Events on a day]]
- defines:: [[openspec:calendar-events#Recurring events]]
- defines:: [[openspec:calendar-events#Events from the plugin's own export]]
- defines:: [[openspec:calendar-events#Events are not tasks]]

## Focus session

A stretch of focused work on one task, timed on one device: a countdown of the focus length or a stopwatch, which can be paused, followed by a short or long break after a countdown that ended at its time.

At most one session or break exists on a device. It belongs to a task, kept as a reference that finds the task again after a restart ([[packages/shared/task-store/src/store.ts#TaskRef]]). When it ends, its whole minutes are added to the task's spent time and appended to the focus log; less than a minute is recorded nowhere. See [[architecture#Focus timer]].

- defines:: [[openspec:focus-timer#Starting focus]]
- defines:: [[openspec:focus-timer#Timer modes]]
- defines:: [[openspec:focus-timer#One timer at a time]]
- defines:: [[openspec:focus-timer#Pausing and stopping]]
- defines:: [[openspec:focus-timer#Breaks]]
- defines:: [[openspec:focus-timer#Recording spent time]]

## Focus log

A Markdown file of the vault (`Projects/Focus log.md` by default) with one list line per recorded session: `- 2026-12-19 09:30 25m [[Work]] Write report [tags::client]`.

The plugin creates it with a heading and only ever appends to it; lines it cannot read are ignored and kept, so lines written by hand count too ([[packages/shared/task-store/src/focusLog.ts#parseFocusLog]]). It is never a list, even inside the task folder. See [[decisions#Total on the task line, sessions in a focus log]].

- defines:: [[openspec:focus-timer#Focus log]]
- defines:: [[openspec:task-lists#Focus log file is not a list]]
- defines:: [[openspec:settings#Focus log file setting]]

## Favorites

Lists and tags the user pinned to the sidebar's "My favorites" group, kept in pin order in the settings. The "Favorites" quick filter of "All" shows only pinned lists.

- defines:: [[openspec:task-lists#Pinning to favorites]]
- defines:: [[openspec:sidebar#My favorites]]

## Memo

A free-form Markdown note in the memo folder, edited in the "Memos" section. Memos are not tasks and have no syntax of their own.

The memo folder defaults to `Projects/Memos` (`项目/备忘录` in Chinese).

- defines:: [[openspec:memos#Memo files and categories]]

### Memo category

The folder a memo is in, relative to the memo folder. Memos directly in the memo folder are "Uncategorized"; moving a memo to another category moves its file.

A memo moves by dragging it onto a category or with the "Move to category…" selector below the editor; either way a notice names the new category.

- defines:: [[openspec:memos#Memo categories]]
- defines:: [[openspec:memos#Moving, opening and deleting memos]]

## Deleted tasks file

The Markdown file that keeps tasks deleted in the plugin for "Recently deleted": one entry per task, with the time of deletion, its list, for a subtask its parent's title, and its lines in a code block.

By default it is `deleted-tasks.md` in the plugin's own folder (`.obsidian/plugins/quiet-tasks/`); the setting "Deleted tasks file" moves it. Entries expire after the period of "Keep deleted tasks"; other text in the file is kept. See [[decisions#Deleted tasks in a Markdown file]] and [[decisions#Deleted tasks kept verbatim]]. Code: [[packages/shared/task-store/src/history/deleted.ts]], [[packages/shared/task-store/src/history/stores.ts#DeletedTasks]].

- defines:: [[openspec:recently-deleted#Deleted tasks file]]
- defines:: [[openspec:recently-deleted#Retention period]]
- defines:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin]]

## Activity log

The Markdown file of the changes the plugin made: a heading per day and a list item per change, with nested items for the tasks of a batch action or of auto-postpone.

By default it is `activity-log.md` in the plugin's own folder; the setting "Activity log file" moves it. Lines use fixed English words and inline fields, e.g. `- 14:02 reschedule "Send invoice" [list:: Work] [from:: 2026-12-18] [to:: 2026-12-21] [postponed:: 0 → 3]`. Days expire after the period of "Keep activity log". See [[decisions#Log lines in fixed English words]]. Code: [[packages/shared/task-store/src/history/log.ts]], [[packages/shared/task-store/src/history/stores.ts#ActivityLog]].

- defines:: [[openspec:activity-log#Activity log file]]
- defines:: [[openspec:activity-log#Log retention]]
