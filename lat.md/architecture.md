---
type: Concept
openspec: [search-query, calendar-events, template-expressions]
---
# Architecture

The parts of the plugin's code and what each one is responsible for. Use it to find where a concept from the other files is realized.

Three layers: the parsers turn text into tasks, the task store owns the lists and every change to their files, and the view renders the store and calls it on user input.

Logic that belongs to one feature is in a folder of its own in `packages/plugin/src/features/`, such as `packages/plugin/src/features/capture/`.

What concerns a task or list, without the store, is in `packages/shared/task-parser/`, `packages/shared/task-store/src/tasks/` and `packages/shared/task-store/src/lists/`; see [[architecture#Task store#Task modules]].

## Plugin entry

The plugin class loads and resolves the settings, creates the task store, registers the view, the commands and the settings tab, and forwards vault events for the task and memo folders. It shows the [[view#Saving indicator]] notice while the store's writes take long.

It also runs the flows of the list figures: the confirmations to write them to or remove them from all lists, and the prompt that creates the list dashboard ([[packages/plugin/src/dashboard.ts#createListDashboard]]); see [[decisions#Computed list figures in the frontmatter]].

Most commands come from the table in [[packages/plugin/src/commands.ts#COMMANDS]]; see [[view#Commands]].

Before anything else it adds the bundled Lucide icons that Obsidian lacks ([[packages/plugin/src/icons.ts#registerMissingIcons]]) and removes them again on unload; see [[decisions#Bundled Lucide icons]].

Before it loads the settings it runs the temporary [[packages/plugin/src/features/migration/shixu.ts#migrateFromShixu]] ([[decisions#Shixu migration in one removable module]]).

Loading the settings also cleans the saved contexts ([[packages/shared/task-views/src/contexts.ts#normalizeContexts]]) drops a choice that no longer applies ([[packages/shared/task-views/src/contexts.ts#validChoice]]) and reads their sort order ([[packages/shared/task-views/src/contexts.ts#validContextSort]]).

It registers a second view type, the [[view#Today panel]], and owns the [[view#Status bar item]]; the commands, the ribbon icon (with a right-click menu) and the status bar item open views only through [[packages/plugin/src/main.ts#QxPlugin#activate]] and [[packages/plugin/src/main.ts#QxPlugin#openTodayPanel]]. Saving the settings redraws the status bar item and open Today panels.

Its `queries` field offers the query functions to other plugins as `app.plugins.plugins["quiet-tasks"].queries` ([[packages/shared/task-query/src/api.ts#createQueryApi]]), over the loaded lists, today and the saved contexts.

It owns the [[architecture#Focus timer]]: it creates the timer with its device-local storage, hooks it into the store, adds its commands and, on desktop, its status bar item, and restores it once the lists are loaded.

It also loads the lists once the workspace is ready and owns the day rollover: a timer checks for a new day every minute, tells open views through the store's `day-change` event and runs auto-postpone, so both work without the view. See [[decisions#Day rollover in the plugin]].

Code: [[packages/plugin/src/main.ts#QxPlugin]]; initial settings in [[packages/plugin/src/settings/index.ts#resolveInitialSettings]]; the settings tab in [[packages/plugin/src/settings/view.ts#QxSettingTab]], drawn by Obsidian from its setting definitions or, before Obsidian 1.13, by [[packages/plugin/src/settings/compat.ts#renderSettingPages]] and [[packages/plugin/src/settings/compat.ts#renderSettingDefinitions]].

It loads the [[architecture#Extension system]] before the view is registered, runs the sub-plugins' `onReady` once the lists are loaded, and names a sub-plugin that fails in a notice.

It creates the [[api#API object]] as `plugin.api` and removes its change callbacks on unload, and rebuilds open Quiet Tasks views that an earlier instance of the plugin made, so that they use its store ([[decisions#One store for the view and the API]]).

Realizes: [[openspec:main-view#Opening the view]], [[openspec:main-view#Day rollover]], [[openspec:task-operations#Automatic postponing of overdue tasks]], [[openspec:settings#Initial values of unsaved settings]].

### Features of the host

[[packages/plugin/src/hostFeatures.ts#setHostFeatures]] sets which features the program running the plugin supports; Obsidian supports all. The plugin leaves out the others.

The plugin asks [[packages/plugin/src/hostFeatures.ts#hostSupports]] where it registers a command, handler or timer, builds a menu or a settings page, or shows a link to a note. A command names its feature in `needs`. Stores of missing features are `null`: `plugin.calendar`, `plugin.externalApps`; `plugin.api` and `plugin.queries` are undefined.

Realizes: [[decisions#Host names the features it supports]].

## Extension system

Features add their parts to the plugin through typed extension points, so that a feature can be loaded and unloaded while the plugin runs, in any order. So far the core's own sections and sidebar groups use it; no feature can be switched off yet.

A sub-plugin declares its extensions in `setup()`. [[packages/plugin/src/extensions/host.ts#SubPluginHost]] sets up all sub-plugins, publishes their extensions in one step in [[packages/plugin/src/extensions/registry.ts#ExtensionRegistry]] and removes them again when a sub-plugin is unloaded. See [[decisions#Extensions are collected and published at once]].

The points are the keys of [[packages/plugin/src/extensions/types.ts#ExtensionMap]]: `section` (a page of the view with its sidebar entry) and `sidebar-group` (a collapsible group below the sections). The core reads them with [[packages/plugin/src/extensions/index.ts#extensions]] whenever it needs them and never keeps an extension; the plugin redraws open views when a point changes.

The core registers its own parts through the same points ([[packages/plugin/src/view/coreExtensions.ts#CORE]]). What the header, the keys and the clipboard may do in a section comes from its traits ([[packages/plugin/src/view/sections.ts#sectionTraits]]), see [[decisions#Sections describe themselves with traits]].

Calls into an extension go through [[packages/plugin/src/extensions/guard.ts#guarded]], and its components are drawn in an error boundary: an error leaves out only that part and is logged once.

## Task store

The in-memory model of all lists and the only code that writes list files. It offers every task and list operation, each saving the affected files and recording an undo step.

It reads the task folder, parses each file, keeps ids stable across re-reads and tracks its own writes so vault events for them are ignored. Code: [[packages/shared/task-store/src/store.ts#TaskStore]], which knows the vault, but not the view. The plugin uses its subclass [[packages/plugin/src/store.ts#TaskStore]], which has the plugin's settings and hands the events `"undone"` and `"pinned"` to the usage hints.

Its lists are also the cache between the files and the view: an operation updates them and the view at once and queues the file writes, which run in the background, one per file at a time. A write that fails or finds its file changed rolls that list back to the file; see [[decisions#Optimistic saves with rollback]]. A completion from the circle can be held back from the view while it is already saved, see [[decisions#Completing at the start of the checking animation]].

Each list also holds the text of its task section that belongs to no task, as text blocks anchored to positions among its top-level tasks. Task operations change only the task trees, so every save writes that text back in place.

Every file write goes through its [[packages/shared/task-store/src/writeActivity.ts#WriteActivity]], which triggers `"writing"` once writes take longer than a second; see [[view#Saving indicator]].

Its list of all tags can count only inside the top-level tasks a predicate accepts, which the view uses for the chosen context ([[view#Contexts]]); every tag is still listed.

It also keeps the text each list file had when the store last read or wrote it. Undo snapshots are that text, so undoing restores a file exactly, also one edited by hand.

While "Write list figures to frontmatter" is on, each save first sets the list figures in the list's frontmatter, so they are part of the same write ([[packages/shared/task-store/src/store.ts#TaskStore#persist]]). The bulk actions for all lists edit only the frontmatter of each file's last read text and write the files that change, outside the undo history ([[packages/shared/task-store/src/store.ts#TaskStore#updateAllListFigures]], [[packages/shared/task-store/src/store.ts#TaskStore#removeAllListFigures]]). See [[decisions#Computed list figures in the frontmatter]].

It also reads the goal notes of the goal folder, resolves goal links through Obsidian's link resolution and writes goal notes and the goals of list files; the goal-specific parsing lives in [[packages/shared/task-store/src/goals.ts]]. See [[goals]].

It reads and appends the focus log ([[packages/shared/task-store/src/store.ts#TaskStore#readFocusLog]], [[packages/shared/task-store/src/store.ts#TaskStore#appendFocusLog]]) and adds a session's minutes to a task after reading the lists again ([[packages/shared/task-store/src/store.ts#TaskStore#addSpent]]); see [[decisions#Spent time written once, after a fresh read]]. Completing, failing and deleting tasks call the hooks the focus timer sets (`onClose`, `onRemove`), so the time of a focused task is saved with its status change.

Realizes: [[task-lifecycle]], [[decisions#Undo by file snapshots]], [[decisions#Ignore own writes when syncing]], [[decisions#Optimistic saves with rollback]], [[decisions#Computed list figures in the frontmatter]], [[openspec:task-lists#Saving in the background]], [[openspec:task-lists#Failed saves]], [[openspec:list-figures#Writing the list figures]], [[openspec:list-figures#Figures in all lists]].

### History files

The task store also owns the [[data-model#Deleted tasks file]] and the [[data-model#Activity log]]: [[packages/shared/task-store/src/history/stores.ts#DeletedTasks]] and [[packages/shared/task-store/src/history/stores.ts#ActivityLog]] resolve their paths from the settings, read them through the vault adapter on every use and drop expired entries with the next write; [[packages/shared/task-store/src/history/deleted.ts]] and [[packages/shared/task-store/src/history/log.ts]] are their codecs.

Deleting keeps the tasks first, undo steps carry hooks that change the deleted tasks file by entry, and every operation logs its change. The view reads both files into `ctx.deletedEntries` and `ctx.logDays` ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#loadHistory]]).

### Task modules

The task store is one class. Its types, and everything that works on given tasks or text without the store, are modules of their own, grouped by what they are about.

- `packages/shared/task-parser/` and `packages/shared/task-store/src/tasks/`: the task itself. [[packages/shared/task-parser/src/model.ts]] has the types of tasks and lists, [[packages/shared/task-parser/src/tree.ts]] finds and removes tasks in a tree, [[packages/shared/task-parser/src/taskDates.ts]] says what a task's dates mean, [[packages/shared/task-store/src/tasks/edit.ts]] applies an edit or a drop to one task, and [[packages/shared/task-parser/src/statuses.ts]] says what each status box means (its type, the statuses the user defined). The labels of statuses are in [[packages/shared/task-store/src/statusLabels.ts]], which needs the interface language, and their SVG symbols in [[packages/plugin/src/statuses.ts]], which needs the DOM; that module passes on the other two, so the plugin imports statuses from one place.
- `packages/shared/task-parser/src/format/`: tasks as text, see [[architecture#Task store#List file codec]].
- `packages/shared/task-store/src/lists/`: what belongs to a list as a whole: its folder and name ([[packages/shared/task-store/src/lists/folders.ts]]), its color and icon ([[packages/shared/task-store/src/lists/appearance.ts]]) and its figures ([[packages/shared/task-store/src/lists/figures.ts]]).

They never import the store as a value, so the parsers and features can use them alone.

Realizes: [[decisions#Store split by subject]].

### List file codec

Pure functions that split a list file into frontmatter, preamble and task section, parse task lines into task trees and write them back.

The current Markdown format settings (field names, emojis, indentation) are module state set from the settings, in [[packages/shared/task-parser/src/format/options.ts]].

The task section is read by the CommonMark list item rules: a task's list item becomes its note, everything else becomes text blocks, and fenced code blocks are skipped. Writing it interleaves the tasks with the text blocks and collapses runs of empty lines. A task's note is written as `>` lines with empty lines kept apart, so the blocks and callouts of the note render as before. A block id at the end of a task line is read before the attributes and written after them, so links to it keep working.

Frontmatter is kept as raw text. Single top-level lines are set or removed in place ([[packages/shared/task-parser/src/format/frontmatter.ts#setFrontmatterProps]], [[packages/shared/task-parser/src/format/frontmatter.ts#removeFrontmatterProps]]), so every other line stays byte for byte; the list figures are computed from the top-level tasks by [[packages/shared/task-store/src/lists/figures.ts#listFigures]].

Code: [[packages/shared/task-parser/src/format/listFile.ts#splitListFile]], [[packages/shared/task-parser/src/format/listFile.ts#parseTaskSection]], [[packages/shared/task-parser/src/format/taskLine.ts#parseTaskLine]], [[packages/shared/task-parser/src/format/taskLine.ts#serializeTask]], [[packages/shared/task-parser/src/format/taskLine.ts#noteLines]], [[packages/shared/task-parser/src/format/listFile.ts#serializeTaskSection]], [[packages/shared/task-parser/src/format/listFile.ts#collapseBlankLines]]; tags in [[packages/shared/task-parser/src/text/tags.ts#extractTags]].

Realizes: [[decisions#Read leniently, write canonically]], [[decisions#Notes follow Markdown list items]], [[decisions#Text outside tasks stays in place]].

## Parsers

Text-to-value functions without Obsidian dependencies. The quick-add parser turns a new task's text into title and attributes; the date module formats dates and computes repeat occurrences.

The quick-add keywords are tables per parsing language; the date words among them (relative days, weekdays, weekends, end of month) live in a shared module that also resolves one such word, so the search's date values read the same words. Date words such as `weekend` resolve through the date module, so quick add and the detail drawer's date buttons pick the same day. `next friday` and `next weekend` count in Monday-to-Sunday weeks, like the weekly statistics.

Language-specific time and date formats (`3pm`, `下午3点`, `15 Uhr`, `9.12.`) are patterns gated by the enabled languages. The German and English times run before the generic `HH:MM`, so `9:30 Uhr` and `3:30 pm` are taken whole.

Before any of this, [[packages/shared/task-parser/src/text/links.ts#maskLinks]] replaces each link with one character that no pattern matches, and the links are put back into the finished title.

Code: [[packages/shared/task-parser/src/quickAdd/quickAdd.ts#parseSmartInput]], [[packages/shared/task-parser/src/quickAdd/dateWords.ts#resolveDayWord]], [[packages/shared/task-parser/src/quickAdd/dateWords.ts#resolveWeekday]], [[packages/shared/task-parser/src/text/repeat.ts#nextOccurrence]], [[packages/shared/task-views/src/dateLabels.ts#humanRepeat]].

Realizes: [[task-lifecycle#Creating a task#Quick add]], [[data-model#Repeat rule#Next occurrence]].

### Query language

The package `packages/shared/task-query/` reads a query into a plain-data tree, writes a tree as its canonical text, and compiles a tree to match tasks.

It has no view or Obsidian imports, so the search box, other plugins and later features share it.

The core syntax is read by the package `packages/shared/query-parser/` ([[packages/shared/query-parser/src/parse.ts#createQueryParser]]), which gets the operators as definitions and returns a syntax tree with positions. `parseQuery` interprets that tree: it knows what each operator, field and value means and makes the `error` nodes. See [[decisions#Core query syntax in its own package]].

A term that cannot be read becomes an `error` node in its place; the view matches the tree without them, `queryTasks` refuses such a tree. `context:` holds a context's name; compiling looks the contexts up, so the view and `queryTasks` pass the saved contexts along. `date` holds the planned days and `deadline` the deadline, with `scheduled:` and `due:` as other names ([[decisions#Due means the deadline in queries]]); goals, people and blockers come from the caller as facts ([[decisions#Query facts come from the store]]). `tag` and `context` nodes carry a reach; compiling tracks whether a node stands under an odd number of `not` nodes, where `auto` looks at the task alone. `scope` nodes (`is:(…)`, `has:(…)`) test their term on the top-level task, which `matches` receives as the root, or on the task and each task below it. Square-bracket field names follow the configured field names, which the task store passes on. Rules and edge cases: `docs/internals/search.md`.

Code: [[packages/shared/task-query/src/parse.ts#parseQuery]], [[packages/shared/task-query/src/serialize.ts#serializeQuery]], [[packages/shared/task-query/src/match.ts#compileQuery]], [[packages/shared/task-query/src/match.ts#matchesDeep]], [[packages/shared/task-query/src/dateValue.ts#resolveDateValue]], [[packages/shared/task-query/src/api.ts#queryTasks]].

- defines:: [[openspec:search-query#Query tree]]
- defines:: [[openspec:search-query#Canonical query text]]
- defines:: [[openspec:search-query#Query round trip]]
- defines:: [[openspec:search-query#Query problems]]
- defines:: [[openspec:search-query#Query functions for other plugins]]

### Template expressions

The package `packages/shared/expression-parser/` turns the text inside `{{…}}` into a syntax tree and evaluates the tree with the fields it is given. Templates fill in their placeholders with it in [[packages/shared/task-templates/src/placeholders.ts#fillPlaceholders]].

[[packages/shared/expression-parser/src/parser/parser.ts#parseExpression]] reads the tokens of [[packages/shared/expression-parser/src/parser/lexer.ts#tokenize]]; every node keeps its position. [[packages/shared/expression-parser/src/eval/evaluate.ts#evaluateExpression]] computes the value. Both throw an `ExpressionError` with a sentence for the user and the part of the text it is about.

The entry for templates is [[packages/shared/task-templates/src/expressions.ts#evaluateTemplateExpression]], which passes along the setting "Week starts on" and a function that writes dates with Obsidian's Moment.js. See [[decisions#Template expressions in their own package]] and [[decisions#Durations in expressions have two parts]].

- defines:: [[openspec:template-expressions#Literals]]
- defines:: [[openspec:template-expressions#Operator precedence]]
- defines:: [[openspec:template-expressions#Arithmetic with dates, times and durations]]
- defines:: [[openspec:template-expressions#Comparisons]]
- defines:: [[openspec:template-expressions#Rounding functions]]
- defines:: [[openspec:template-expressions#Start and end functions]]
- defines:: [[openspec:template-expressions#Field names]]
- defines:: [[openspec:template-expressions#Error messages]]
- defines:: [[openspec:template-expressions#Formats]]
- defines:: [[openspec:template-expressions#Evaluation without side effects]]
- defines:: [[openspec:template-expressions#Fields as the only input]]

## Task views

The package `packages/shared/task-views/` decides which tasks a view shows, in which order and with which figures. It has no components and needs neither Obsidian nor Svelte.

- Tasks: those of a day and its progress ([[packages/shared/task-views/src/today.ts#rowsOnDay]], [[packages/shared/task-views/src/today.ts#dayProgress]]), those of a context ([[packages/shared/task-views/src/contexts.ts#matchesChoice]]) and those "What now?" suggests ([[packages/shared/task-views/src/whatNow.ts#candidates]]).
- Order: the sort modes and the manual order of a day ([[packages/shared/task-views/src/order.ts]]), the orders of the sidebar ([[packages/shared/task-views/src/sidebarSort.ts#sortItems]]) and the group headers between rows ([[packages/shared/task-views/src/grouping.ts#groupRows]]).
- Figures: [[architecture#View#Statistics and reports]] and [[architecture#View#Goal figures]].

The wording of dates is there too ([[packages/shared/task-views/src/dateLabels.ts]]). The functions are given the lists, the settings and today's date, so they are tested without a view.

Realizes: [[decisions#Task views in their own package]].

## View

The Obsidian view and everything drawn in it, written as Svelte 5 components. A reactive view context holds the view state (section, selection, filters, per-board state) and is passed to every component.

The view context extends the row host [[packages/plugin/src/view/host.svelte.ts#TaskHost]], the narrow part that task rows, the day rows, the task menu, the "Add task" line and the detail component take: the store, the revision counter, the expanded sets, and answers such as whether batch mode is on or rows may be dragged. The Today panel and the details dialog are hosts too; see [[decisions#Row host instead of the view context]].

Batch mode keeps its selection in the context as well: the selected task ids and the anchor of range clicks, changed only through [[packages/plugin/src/view/task/batchSelect.ts#batchClick]] and [[packages/plugin/src/view/task/batchSelect.ts#setBatchMode]].

The context also answers how the rows of a card are grouped ([[packages/plugin/src/view/host.svelte.ts#TaskHost#rowGrouper]]: by context, by list or by the grouping rules, as chosen with the header's "Groups" button), so boards can insert group headers with [[packages/shared/task-views/src/grouping.ts#groupRows]]; it returns null for no headers.

It also gives the chosen context or "Unassigned" (see [[view#Contexts]]): [[packages/plugin/src/view/host.svelte.ts#TaskHost#inActiveContext]] tells filters and counts whether a task is in it, using the pure matching in [[packages/shared/task-views/src/contexts.ts#matchesChoice]]; [[packages/plugin/src/view/context.svelte.ts#QxViewContext#orderedContexts]] gives the contexts in their sidebar order with their counts.

It also holds the search: the query's tree, the tree without its problems and the compiled query, compiled again when the text, the day or the contexts change, and whether the search shows closed tasks (see [[view#Filters]]).

It also answers whether task rows show tags, list names and dates (the header's tags, lists and dates buttons), which the task row component (`packages/plugin/src/view/task/TaskRow.svelte`) reads.

Every way of closing the detail drawer (the backdrop, the phone's "‹ Back" button, the swipe gesture, and actions that hide it: turning batch mode on, switching to memos or statistics) goes through [[packages/plugin/src/view/host.svelte.ts#TaskHost#closeDetail]], which saves the drawer's pending edits first and clears the selection, so a hidden drawer doesn't come back when batch mode ends or the board is shown again.

The context also tells the commands whether the sidebar is a drawer (`railDrawer`, set by the header's layout fit) and saves the drawer's pending edits before a task command acts, leaving the drawer open ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#savePendingEdits]]); see [[view#Commands]].

The context also knows which card's "Add task" field is open and keeps the text typed into the fields per card until the board is left; [[packages/plugin/src/view/host.svelte.ts#TaskHost#openAddRow]] opens one and focuses it. Ctrl/Cmd+Enter and Alt+Enter in a field reach it through the view's own Scope in [[packages/plugin/src/view/view.ts#QxView]], which Obsidian's keymap consults before the field's own key handler.

The header's tooltips name the hotkeys users bound to the view's commands. The context keeps a separate revision for them (`hotkeysRev`), bumped by [[packages/plugin/src/view/context.svelte.ts#QxViewContext#refreshHotkeys]] only when one changed, so a hotkey check when the tab becomes active or the pointer enters the header redraws no task rows; see [[view#Keyboard#Shortcut tooltips]].

The view mounts one root component into its content element. A change bumps the context's revision, every component re-derives its data from the store, and Svelte patches the DOM in place, so scroll positions and focus survive without being restored. Components are compiled by `esbuild-svelte`; the CSS stays in `packages/plugin/src/styles/` and is not part of the components.

Code: [[packages/plugin/src/view/view.ts#QxView]], [[packages/plugin/src/view/context.svelte.ts#QxViewContext]]; the root component is `packages/plugin/src/view/QxApp.svelte`.

Realizes: [[view#Quiet Tasks view]].

### View components

The view is built from Svelte components, one folder per area of the screen; small helper modules next to them hold the logic that is not markup.

The sidebar is in `packages/plugin/src/view/rail/`, the header and filter bars in `packages/plugin/src/view/header/`, one component per board in `packages/plugin/src/view/boards/` ("Recently deleted" and "Activity log" in `packages/plugin/src/features/history/boards/`), task rows, groups, drag and drop and the detail drawer in `packages/plugin/src/view/task/`, shared controls in [[architecture#Packages#Interface packages]], those that need the store or the parser (the quick-add preview, the goal picker) in `packages/plugin/src/view/controls/`, and modals in `packages/plugin/src/view/modals/`.

Entry points: `packages/plugin/src/view/rail/Rail.svelte`, `packages/plugin/src/view/header/Header.svelte`, `packages/plugin/src/view/Body.svelte` (draws the board of the section's extension), `packages/plugin/src/view/task/TaskRow.svelte` and `packages/plugin/src/view/task/TaskDetail.svelte`. tg cannot link to `.svelte` files, so the links go to the helper modules: [[packages/plugin/src/view/rail/rail.ts#sectionCount]], [[packages/plugin/src/view/header/actions.ts#cycleSortMode]], [[packages/plugin/src/view/task/row.ts#taskMeta]], [[packages/plugin/src/view/task/dragDrop.ts#taskDrag]], [[packages/plugin/src/view/modals/addTask.ts#AddTaskModal]].

Sidebar badges count with the same predicates as the boards they open, e.g. [[packages/shared/task-parser/src/taskDates.ts#isUnscheduled]] for "Unscheduled", and only tasks in the chosen context. Drag and drop is an attachment per task row: it adds its listeners directly, removes them on cleanup and does nothing on touch screens; drop targets share one way of marking where a drop would land, see [[decisions#One drop mark, on the innermost target]].

Realizes: [[view#Section]].

### Shared view helpers

What several parts of the view do in the same way exists once: touch and tooltip attachments, menu entries, suggestion inputs and small components.

- [[packages/shared/ui-controls/src/attach.ts#longPress]] opens every menu that a long press opens. Of nested elements only the innermost takes the touch, and a row swipe cancels the press.
- [[packages/shared/ui-obsidian/src/menu.ts]] shows menus and adds submenus. [[packages/shared/ui-controls/src/keys.ts#onButtonKey]] gives elements with the role of a button their Enter and Space keys.
- [[packages/shared/ui-obsidian/src/suggest/picker.ts#PickerSuggest]] is the base of the inputs that pick a list, tag, goal, blocker, person or link: while the suggestions are open, Enter and Escape belong to them. [[packages/shared/ui-obsidian/src/suggest/picker.ts#suggester]] ties a suggester to its input; [[packages/shared/ui-obsidian/src/suggest/path.ts#PathSuggest]] is the base for paths in the settings.
- [[packages/shared/ui-controls/src/popover.ts]] places a popover next to its button and closes it on a press outside.
- [[packages/plugin/src/view/task/fields.ts]] has the choices of the task fields for the new task dialog, the detail drawer and the batch details.
- Buttons (`IconButton`, `LabelButton`, `Segmented`, `PillGroup`), `Checkbox`, `RemovablePill`, `ProgressBar` and `CollapseToggle` are components of [[architecture#Packages#Interface packages]]. Task rows, goal rows and the entries of the history keep their own markup, since they are mounted by the hundred.
- Components: `packages/plugin/src/view/DayProgress.svelte` (day cards), `packages/plugin/src/view/boards/ListSections.svelte` ("All" and "Unscheduled"), `packages/plugin/src/view/task/TaskCircle.svelte` ("Schedule" and the timeline) and `packages/plugin/src/view/rail/RailMore.svelte` (sidebar entries).

The memo editor and the detail drawer each leave a function on the context that saves their pending edits. Code that leaves them calls it; the memo editor takes its own away when it closes.

### Modals

The new task, list appearance and context dialogs are Obsidian modals that mount a Svelte component; the confirmation and text prompt dialogs are built once with Obsidian's DOM helpers, because they have no state to keep in sync.

Code: [[packages/shared/ui-obsidian/src/modals/svelteModal.ts#SvelteModal]], [[packages/plugin/src/view/modals/appearance.ts#ListAppearanceModal]], [[packages/plugin/src/view/modals/context.ts#ContextModal]] (it shares the color and icon picker with "Edit list"), [[packages/shared/ui-obsidian/src/modals/confirm.ts#ConfirmModal]], [[packages/shared/ui-obsidian/src/modals/prompt.ts#TextPromptModal]].

### Statistics and reports

The statistics board and the Markdown report builders read the store and compute counts over top-level tasks. The figures of the board are computed apart from its markup, so they can be tested without a DOM.

`computeStats` takes one options object: the period, the switches, the log selection and a predicate that keeps only the tasks of the chosen context and the tag and list filters. It stays a pure function of the store. The reports always cover all tasks. The board's state (period, switches, tab, selection) lives on the view context for the session.

The "Focused time" card and the focused time of the reports come from the sessions of the focus log ([[packages/shared/task-views/src/stats.ts#computeFocusStats]]).

Code: [[packages/shared/task-views/src/stats.ts#computeStats]] (shown by `packages/plugin/src/view/boards/StatsBoard.svelte` and its parts in `packages/plugin/src/view/boards/stats/`), [[packages/shared/task-views/src/stats.ts#completionDay]], [[packages/shared/task-views/src/stats.ts#comparisonRange]], [[packages/shared/task-views/src/stats.ts#buildDailyMarkdownReport]], [[packages/shared/task-views/src/stats.ts#buildWeeklyMarkdownReport]], [[packages/shared/task-views/src/stats.ts#buildMonthlyMarkdownReport]], [[packages/shared/task-views/src/stats.ts#buildYearReviewMarkdown]], [[packages/plugin/src/view/header/actions.ts#copyYearReview]].

Realizes: [[view#Report]].

### Goal figures

The "Goals" section's figures are computed apart from its markup too: work items, progress or target figures, next and repeating tasks and the neglected mark, for every goal in one pass.

Code: [[packages/shared/task-views/src/goalStats.ts#goalWorkItems]] and [[packages/shared/task-views/src/goalStats.ts#goalFigures]] (shown by `packages/plugin/src/view/goals/GoalCard.svelte`).

Realizes: [[goals#Goals section]].

## Usage hints

A module apart from the view and the store, in `packages/plugin/src/features/hints/`, that reads the events feature code reports and decides when to show a hint about a faster way of doing things. The plugin creates it on load as `plugin.hints`.

The events are typed in [[packages/plugin/src/features/hints/events.ts#HintEventMap]] and reach [[packages/plugin/src/features/hints/manager.ts#HintManager]] through `plugin.hints.events`, or [[packages/plugin/src/features/hints/index.ts#hintEvents]] from code without the plugin (the view, the store), which does nothing while no plugin is loaded. Hints are defined in [[packages/plugin/src/features/hints/definitions.ts#HINTS]] with detectors from `packages/plugin/src/features/hints/detectors.ts`; their saved statuses are in the `hints` setting ([[packages/plugin/src/features/hints/state.ts#HintSettings]]). The view's part is `packages/plugin/src/view/hints/`: the card and its hosts, and the helpers that report task changes and choices of lists and tags.

Realizes: [[view#Usage hints]].

## Focus timer

The service that runs focus sessions and breaks, owned by the plugin rather than the view. It keeps its state in the device's local storage and ticks once a second.

On a tick it ends a countdown or break that reached zero, or notices a missed end or a long suspension and waits for the "While you were away" dialog ([[packages/plugin/src/focus/away.ts#AwayModal]]). It follows its task through the store's updates, records ended sessions through the store and tells the views of every change; only the chip and the drawer follow its ticks.

Code: [[packages/plugin/src/focus/timer.ts#FocusTimer]], the status bar item [[packages/plugin/src/focus/statusBar.ts#FocusStatusBar]], sound and notification in [[packages/plugin/src/focus/effects.ts#defaultEffects]]; the chip `packages/plugin/src/view/header/FocusChip.svelte` and the drawer's `packages/plugin/src/view/task/FocusControls.svelte` read it through the view context.

Realizes: [[decisions#Timer owned by the plugin]], [[decisions#Running timer kept on the device]], [[decisions#One status bar item for Quiet Tasks]], [[decisions#Always ask after a missed end]], [[decisions#Only the header chip ticks]], [[openspec:focus-timer#Timer outside the view]], [[openspec:focus-timer#Timer kept per device]], [[openspec:focus-timer#Status bar item]].

## Calendar store

The plugin-owned store of calendar feeds: it fetches each feed with `requestUrl` (or reads its vault file), parses it, keeps a cache file per feed and tells the views when events change.

The parsing is in the package `packages/shared/calendar/` ([[packages/shared/calendar/src/ics.ts#parseFeed]], [[packages/shared/calendar/src/ics.ts#occurrencesBetween]], time zones in [[packages/shared/calendar/src/zones.ts]]), the per-day placement in [[packages/shared/calendar/src/days.ts#eventsOnDay]]. The plugin refreshes it at start after the cache was read, at "Refresh interval" while a view is open and on becoming visible ([[packages/plugin/src/calendar/refreshInterval.ts]]), by the command "Refresh calendars" and on a change of a vault feed file ([[packages/plugin/src/main.ts#QxPlugin]]). Errors are kept per feed as translated texts without the address. Requests send `Cache-Control: no-cache`: Electron's HTTP cache otherwise answered for a feed that sends `Last-Modified`, even with the server down.

Code: [[packages/plugin/src/calendar/store.ts#CalendarStore]]; the view reads it as `ctx.calendar`.

Realizes: [[decisions#Calendar events are not tasks]], [[decisions#Feeds are settings, events a disposable cache]], [[decisions#Parse feeds with ical.js]], [[decisions#Event times in the device's time zone]], [[decisions#Refresh without background work]], [[openspec:calendar-events#Refreshing feeds]], [[openspec:calendar-events#Event cache]], [[openspec:calendar-events#Feed errors]], [[openspec:calendar-events#Event times]].

## Local server

An HTTP server on 127.0.0.1 through which the [[external-apps]] use the tasks, on desktop only and off by default. The part that knows no tasks is `packages/integrations/app-server/`, the rest `packages/plugin/src/features/external-apps/`.

- [[packages/plugin/src/features/external-apps/externalApps.ts#ExternalApps]] ties it to the plugin: started when the workspace is ready, stopped with the plugin, turned on and off by the settings.
- [[packages/integrations/app-server/src/server.ts#LocalServer]] knows HTTP and nothing of tasks: ports, the checks of each request ([[packages/integrations/app-server/src/guard.ts#senderOrigin]]), bodies, errors and the change streams.
- [[packages/plugin/src/features/external-apps/appApi.ts#AppApi]] answers the requests. What apps send is checked and cleaned in `input.ts`.
- [[packages/plugin/src/features/external-apps/views.ts#viewOf]] gives the views with the functions of the panel and the lists, and [[packages/plugin/src/features/external-apps/tasks.ts#AppTasks]] turns tasks into the interface's form and finds them by id.
- [[packages/plugin/src/features/external-apps/captures.ts#CaptureQueue]] shows one dialog after another, [[packages/integrations/app-server/src/requestKeys.ts#RequestKeys]] recognizes repeated requests, [[packages/integrations/app-server/src/changeFeed.ts#ChangeFeed]] numbers and announces changes.
- [[packages/integrations/app-server/src/connectedApps.ts#ConnectedApps]] and [[packages/integrations/app-server/src/pairing.ts#Pairings]] decide who gets in. Everything kept goes through [[packages/plugin/src/utilities/deviceStorage.ts#deviceStorage]], which the focus timer uses as well.

Realizes: [[decisions#Own local server for external apps]], [[decisions#Web pages refused by what browsers send]], [[decisions#Access of other applications kept on the device]], [[decisions#Node modules loaded only on desktop]], [[decisions#Mock server checks requests on its own]].

## Localization

i18next with English and Chinese resources in `packages/shared/i18n/src/locales/`; the language is resolved once from Obsidian's locale. Code: [[packages/shared/i18n/src/index.ts#resolveLang]].

Realizes: [[settings#Interface language]].

## Utilities

Small helpers that have no Quiet Tasks concepts of their own and can be used by any part of the code. Those that need no DOM are the package `packages/shared/utilities/`.

### Collections, paths and text

Moving and toggling members of a collection, the parts of a vault path, and escaping text for regular expressions.

Code: [[packages/shared/utilities/src/collections.ts]], [[packages/shared/utilities/src/paths.ts]], [[packages/shared/utilities/src/text.ts]]. Dates and times are formatted by [[packages/shared/utilities/src/dates.ts]].

### HTML fragments

The `html` tagged template builds a DocumentFragment from HTML markup, such as a setting description with `<code>` in it. Interpolated values are escaped unless wrapped as `html.Raw`.

Only `html.raw()` (an HTML string) and `html.fragment()` (a DocumentFragment) create `html.Raw` values; the class itself is not exported and its constructor refuses other callers, so escaping can only be skipped on purpose. A fragment's nodes are moved into the result, keeping their event listeners. Code: [[packages/plugin/src/utilities/html-fragments.ts#html]]. The settings tab uses it for descriptions with `<code>` in their translations.

## Import tool

A standalone Node script outside the plugin bundle: `tools/import-shiguangxu.cjs`.

Realizes: [[import]].

## Packages

The repository is a pnpm workspace with its packages in `packages/`, `packages/shared/` and `packages/integrations/`, and the [[architecture#Packages#Website]] in `docs/website/`. The paths in these files start at the repository root.

The plugin is in `packages/plugin/`, next to what replaces Obsidian for it:

- `packages/obsidian-browser/`: takes the place of the `obsidian` module in tests and on web pages, see [[architecture#Packages#Obsidian in a browser]]

The packages the plugin is built from are in `packages/shared/`, see [[decisions#Packages of the plugin in packages/shared]]. Like all but the plugin and the apps, they have no build of their own. They are imported by their name, such as `@quiet-tasks/i18n`, which doesn't contain the folder:

- `packages/shared/calendar/`: calendar feeds and their events, see [[architecture#Calendar store]]
- `packages/shared/expression-parser/`: template expressions
- `packages/shared/i18n/`: interface texts, see [[architecture#Localization]]
- `packages/shared/query-parser/`: the core query syntax
- `packages/shared/task-parser/`: tasks as Markdown and quick add, see [[architecture#Task store#List file codec]]
- `packages/shared/task-query/`: the search query language, see [[architecture#Parsers#Query language]]
- `packages/shared/task-store/`: reads, changes and saves the lists in the vault, see [[architecture#Task store]]
- `packages/shared/task-templates/`: tasks and lists made from templates, and templates saved from them, see [[decisions#Templates in their own package]]
- `packages/shared/task-views/`: which tasks a view shows, in which order and with which figures, see [[architecture#Task views]]
- `packages/shared/ui-controls/`: controls of the interface, see [[architecture#Packages#Interface packages]]
- `packages/shared/ui-obsidian/`: dialogs, menus and suggestion inputs that need Obsidian, see [[architecture#Packages#Interface packages]]
- `packages/shared/utilities/`: helpers for dates, durations, paths and text, see [[architecture#Utilities]]

These, for the apps outside Obsidian, are in `packages/integrations/` with the apps themselves:

- `packages/integrations/app-client/`: the contract of the interface, a client and a mock server, see [[external-apps#Client package]]
- `packages/integrations/app-server/`: the local server for those programs, without what it answers, see [[architecture#Local server]]
- `packages/integrations/webextension-client/`: what the extensions for Chrome and Thunderbird share, see [[external-apps#Browser extension package]]

A package only imports packages listed in its `package.json`, and none imports the plugin. The apps are also in `packages/integrations/`, each a package that is built on its own: [[chrome]] in `packages/integrations/chrome-extension/`, [[thunderbird]] in `packages/integrations/thunderbird-addon/` and [[gnome]] in `packages/integrations/gnome-extension/`.

`pnpm-workspace.yaml` lists the folders of the packages; the root `package.json` forwards `dev`, `dev:web` and `test:watch` to the plugin; `test` is explained in [[testing#Testing#One test run for all packages]]. `check` and `build` run the scripts `check:types`, `check:svelte` and `bundle` of the packages as a pipeline of pnpm, see [[decisions#Build steps at the same time, with TypeScript 7]]. One lockfile serves all packages, and each package can only import what its `package.json` lists. Each package extends the compiler options of `packages/tsconfig.base.json` in its own `tsconfig.json`, and the root `tsconfig.json` lists the packages as project references for the editor. A package that `tsc -b` checks also lists the packages it imports as `references`; keep them equal to its `package.json`. The build writes `main.js`, `styles.css` and a copy of `manifest.json` into `packages/plugin/`. The apps are built into the `dist/` folder of their package. The other packages have no build output: their `build` only checks types, for which `tsc -b` keeps declarations in `dist/types/`, and the packages that use them bundle their TypeScript source.

The address of the GitHub repository is the `repository` field of `packages/plugin/package.json`. The plugin imports that file and builds its links into the repository from it, such as [[packages/plugin/src/view/header/searchQuery.ts#SEARCH_SYNTAX_URL]].

Within the plugin, `#obsidian-plugin/view/sections` stands for `src/view/sections.ts`, and other packages use their own name in the same way, through the `imports` field of each `package.json`.

Realizes: [[decisions#One pnpm workspace for all packages]], [[decisions#Build steps at the same time, with TypeScript 7]], [[decisions#Unchanged build steps from a cache]], [[decisions#Apps outside Obsidian in packages/integrations]], [[decisions#Packages of the plugin in packages/shared]], [[decisions#Packages without Obsidian below the plugin]], [[decisions#Imports start at the package's source folder]].

### Website

The site at `https://quiet-tasks.md` is an Astro project in `docs/website/`: plain HTML for a landing page with two small demos, and for the docs, made from the Markdown files in `docs/`.

[[docs/website/src/quickAdd.ts#readQuickAdd]] reads and writes the visitor's text with the plugin's own `packages/shared/task-parser`, also for the line of a task checked off in the box, so the box can't promise something the plugin doesn't do. Its checkbox "Use emoji shorthands" switches the emoji of important and urgent, on at first like in the plugin; dates stay emojis. A selector sets the language that quick add reads (English, German or Chinese), apart from the language of the page: it changes the samples and the text in the box, but not a text the visitor typed. In `src/components/Files.astro`, a click on a task or on the box of its line checks it off on both sides, and a field and the detail made from it light up together; its rows are fixed texts, not read by the parser. The texts are in `src/i18n/`, one file per language, the addresses in `src/links.ts`. [[docs/website/src/logo.ts#logoSvg]] draws the logo for the page, the favicon and the picture that apps show with a link. Fonts are served from the site itself: opening the page contacts no other server.

`docs/website/example-vault/` is a vault with made-up tasks. `pnpm website:screens` opens it with the plugin's own components in the setup of the UI tests, and writes the HTML and the rules of the stylesheet that apply to it to `src/screens/`: these are the views on the page, which `src/components/Screen.astro` scales to their place. The code is in `packages/plugin/test/website/`. `docs/website/README.md` says how to open it, and how to add a language.

The docs start at `/docs/`, and `docs/<name>.md` is shown at `/docs/<name>/`. `src/docs/pages.ts` lists the pages with their groups, titles and descriptions; [[docs/website/src/docs/index.ts#PAGES]] keeps those whose file exists, and the page list, the start page, the links to the previous and next page and the search all use it. [[docs/website/src/docs/render.ts#renderDoc]] turns a file into the HTML of its page: quotes with a bold title become boxes, a paragraph that is only a bold link a button, and headings between two comments tabs. Tables with the same headings get the same column widths. [[docs/website/src/docs/app.ts#drawApp]] draws the `app` code blocks, boxes in which quick add can be tried, and [[docs/website/src/docs/highlight.ts#highlight]] gives TypeScript and JavaScript three colors with Shiki, at build time. `src/components/docs/QuickAddDemos.astro` makes the boxes work. [[docs/website/src/docs/index.ts#resolveLink]] leads links between the files to the pages, and others to GitHub; a target that doesn't exist fails the build. The search runs in the page on a list of pages and sections that the page contains. `docs/website/README.md` says how to write a page.

`src/components/DemoNudge.astro` offers the demo after three clicks, taps or drags on these views, see [[decisions#Demo offered after clicks on the pictures]].

The demo at `/demo/` is the plugin on a copy of the example vault. [[packages/plugin/dev/build.mjs#buildDemo]] bundles `packages/plugin/dev/demo.ts`, and `docs/website/astro.config.mjs` offers the result as `virtual:demo-app`, which `src/pages/demo/[file].ts` writes to files named after their content. `src/pages/demo/index.astro` is the page around it, with the bar and what it says while the app loads or if it can't start. A content security policy forbids requests to other servers. `docs/website/test/demo.test.ts` opens the built page.

[[packages/plugin/dev/demoState.ts#DemoState]] keeps the demo in the browser: it saves the snapshot of a `MemoryStorage` together with what the app puts into `localStorage`, which `demoStorage.ts` replaces before anything else is loaded. The inline script of the page resets the demo and keeps the keys from the app while a dialog of the page is open. The export is a script of its own, made from [[packages/obsidian-browser/src/vault/zip.ts#zipVault]].

The web app at `/app/` is built in the same way by [[packages/plugin/dev/build.mjs#buildVaultApp]], as `virtual:vault-app`. `packages/plugin/dev/vaultApp.ts` runs the start page and opens the vault; `src/pages/app/index.astro` has the elements it fills. Beside it in `packages/plugin/dev/`:

- `vaultCheck.ts` reads the version and settings in the vault and says whether it may be opened or changed.
- `guardedStorage.ts` lies over the folder and refuses changes to a read-only vault.
- `vaultPlugin.ts` is the plugin with its own way to read and save settings.
- `vaultList.ts` remembers the opened folders and allows one tab per vault.

The root `build`, `check` and `test` leave the site out. `.github/workflows/website.yml` builds and tests it on pull requests that touch it, the docs, or the plugin and its packages, and publishes it to GitHub Pages when they reach `v2`.

Realizes: [[decisions#Website as a package of the workspace]], [[decisions#Website screens rendered by the plugin]], [[decisions#Demo of the plugin on the website]], [[decisions#Demo keeps its state in one entry]], [[decisions#Demo exports the visible files as ZIP]], [[decisions#Web app on a folder]], [[decisions#Web app keeps settings usable for the installed version]], [[decisions#Demo offered after clicks on the pictures]], [[decisions#Website docs from the Markdown files]], [[decisions#Parts of the app in the docs]].

### User guides

The Markdown files in `docs/` describe the plugin for its users: a guide per topic, such as `docs/quick-add.md`, and reference pages, such as `docs/file-format.md`. They are read on GitHub and are the text of the docs pages on the website.

So they are plain GitHub Markdown, without frontmatter, and without HTML except `<br><br>` between two paragraphs and `<pre>` for code in a table cell: one title, then the introduction as the first paragraph, and relative links to other pages. Five forms have a meaning for the website: a quote that starts with bold text is a callout, `title="…"` after the language of a code block is its caption, a paragraph that is only one bold link is a button, the headings between `<!-- tabs: … -->` and `<!-- /tabs -->` are tabs, and a code block with the language `app` is a part of the app to try out. Names of settings, views and buttons are the English ones of `packages/shared/i18n`.

The pictures in `docs/images/` are the website's screens from `docs/website/src/screens/` (see [[architecture#Packages#Website]]), taken with a browser at twice their size. They show the example vault, and no command renews them.

### Obsidian in a browser

`packages/obsidian-browser/` provides what the plugin and its packages import from `obsidian`, with real behavior on an ordinary web page.

Only tests, the development page, and the demo and web app of the website use it; the plugin's bundle keeps `obsidian` external.

- `src/index.ts` is the module for a page and brings all Lucide icons; `src/module.ts` is the same without them, which loads faster in tests.
- `src/ui/` has menus, dialogs, notices, suggestion popups and settings; `src/workspace/` the app, the tabs, the hotkeys and the settings window.
- `src/vault/` has the vault, its adapter and the metadata cache. They read and write through [[packages/obsidian-browser/src/vault/storage.ts#VaultStorage]], and [[packages/obsidian-browser/src/vault/memory.ts#MemoryStorage]] keeps the files in memory and can be saved and restored as a snapshot. [[packages/obsidian-browser/src/vault/zip.ts#zipVault]] packs the files of any storage; nothing else imports it, so a page can load it on demand.
- `src/app.css` has the package's own look, light and dark, under the names of Obsidian's CSS classes and variables. Its text has a contrast of at least 4.5, its controls of 3.

[[packages/obsidian-browser/src/vault/folder.ts#FolderStorage]] keeps them in a folder on the computer instead, see [[decisions#Checks right before the file is exchanged]]. Both pass the same tests: [[testing#Vault storages]]. The storage is asynchronous and reports changes made by others. The vault knows its own writes from foreign ones, and `process` reads again if the file changed in between.

`pnpm dev:web` builds and serves the page in `packages/plugin/dev/`: the plugin on a copy of `docs/website/example-vault/`. `packages/plugin/dev/webApp.svelte.ts` sets the plugin up as an app of its own and takes the storage; `page.ts` only adds the example vault. Each page names the features it has, see [[decisions#Host names the features it supports]]: the development page has notes, the files of the vault and notifications, the web app too, the website's demo only notes. Missing are splits, further windows, a command palette and secret storage.

`App.mount()` shows Obsidian's frame, with ribbon, tabs, sidebars and status bar, or with `frame: false` the plugin's view alone. A note then lies over the view, with a button that leads back.

`mount()` also starts the tooltips (`src/ui/tooltip.ts`), marks phones and tablets with Obsidian's classes on the body, and keeps the height of the on-screen keyboard in `--keyboard-height` (`src/workspace/viewport.ts`). On phones menus come up from the lower edge, the settings fill the screen, and the page fills the bar at the bottom through `App.setNavBar()`.

Realizes: [[decisions#One module in place of Obsidian for tests and web pages]], [[decisions#Web page without Obsidian's frame]], [[decisions#Bottom bar with four sections on web pages]].

### Interface packages

The controls the views share are Svelte components and attachments in `packages/shared/ui-controls/`. They know neither Obsidian nor the interface texts nor any other package.

Texts, tooltips and shortcuts are props. Icons are drawn by a function the plugin sets when it loads ([[packages/shared/ui-controls/src/attach.ts#setIconRenderer]]); the tests of the plugin set their stub in `packages/plugin/test/setup.ts`.

`packages/shared/ui-obsidian/` holds what needs Obsidian or the interface texts, but no task store, view context or settings object: the base of the dialogs with the confirmation and the text prompt, menu helpers, shortcuts in tooltips and the bases of the suggestion inputs. Settings reach it by a call such as [[packages/shared/ui-obsidian/src/suggest/placement.ts#setStableSuggestPopups]]. Inputs that suggest lists, tags, goals or tasks read the store and stay in the plugin.

The styles of both packages, with their `qx-` classes, stay with all others in `packages/plugin/src/styles/`.

Realizes: [[decisions#Controls in a package without dependencies]], [[decisions#Icon renderer set by the host]], [[decisions#Interface packages in layers]].

## Tests

Vitest unit tests in `packages/plugin/test/` for the store, parsers and settings, and UI tests against a fake Obsidian in its `ui/` folder, one file per capability. See [[testing]].

The other packages have their own unit tests in their `test/` folder. `pnpm test` runs all of them at once, `pnpm test:affected` those a change is likely to break: [[testing#Affected tests]].

A unit test is in the same folder below `packages/plugin/test/` as its module below `packages/plugin/src/`, so the tests of `packages/plugin/src/features/capture/` are in `packages/plugin/test/features/capture/`.

File change fixtures are in `packages/plugin/test/file-changes/`, quick-add fixtures in `packages/shared/task-parser/test/quick-add/`, task syntax fixtures in `packages/shared/task-parser/test/task-syntax/`.
