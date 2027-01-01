---
type: Concept
openspec: [task-statuses, shixu-migration, what-now, settings, localization, task-dependencies, waiting-for, recently-deleted, activity-log, calendar-events, templates]
---
# Settings and language

What the user can configure, where it is kept, and how the interface language and first-launch defaults are chosen.

Settings live in the plugin's `data.json`; besides them, the plugin's folder holds only the [[settings#Settings and language#Settings#Backups]] of that file and, by default, the [[data-model#Deleted tasks file]] and the [[data-model#Activity log]]. See [[decisions#Plain Markdown as the only data store]].

## Settings

The plugin's options in Obsidian's settings tab: general behavior (language, default view, auto-postpone, folders), Markdown format and field names, quick-add languages, input customizations and workarounds of Obsidian quirks.

The tab is described by setting definitions, which Obsidian 1.13 and later render and search themselves; older versions get the same rows from a compatibility rendering. See [[decisions#Settings tab from setting definitions]].

The tab itself holds "General" and "Quirks & workarounds". "More settings", after "General", links to the pages with everything else ([[decisions#One page per settings area]]): "Accessibility", "Folders & files", "History & backups", "Adding & editing tasks", "Planning, focus & motivation", "Task groups", "Hidden tags", "External apps" and "External calendars".

- defines:: [[openspec:settings#Settings pages]]

"Quick add languages", in "General" right after "Language", opens a page with a toggle per language, each listing its keywords; the link shows the names of the languages turned on and, on a second line, how many more there are ([[packages/plugin/src/settings/view.ts#QxSettingTab#quickAddLanguagesPage]]).

"Accessibility" repeats the settings of "Adding & editing tasks" that can get in the way of screen readers or the keyboard; [[packages/plugin/src/settings/view.ts#QxSettingTab#interactionSetting]] builds them for both pages. The page starts with the description its link shows ([[decisions#Accessibility settings are shown twice]]).

- defines:: [[openspec:settings#Accessibility page]]

"Date chips", on the page "Adding & editing tasks" after "Adding tasks from the outside", links to a page each for the chips of "New task" and of the task details, whose links name the chips turned on ([[packages/plugin/src/settings/chips.ts#dateChipPages]]). They are chosen separately from one set ([[packages/plugin/src/dateChips.ts#DATE_CHIPS]]). `newTaskDateChips` and `detailDateChips` hold the names of the chosen ones; without a saved value each dialog shows its default chips.

"Week starts on", after "Default view" (`weekStartsOn`, the English name of a weekday, Monday by default) is the first day of the week in template expressions only ([[packages/shared/task-templates/src/expressions.ts#evaluateTemplateExpression]]). Boards and statistics count weeks from Monday.

"Swipe actions", first under "Task rows" (`swipeActions`, on by default, also for settings saved before it existed) turns [[view#Phone layout#Row swipes]] on or off; open views follow at once, since the change triggers the store's update.

"Folders", first on the page "Folders & files", holds the task, memo, goal and template folder; the link to the page shows all four, one per line. "Template folder" must differ from the task, memo and goal folders; a clash is refused with a notice. See [[data-model#Template#Template folder]].

"Special files", after "Folders", holds the paths of the files the plugin writes itself: "Focus log file" ([[data-model#Focus log]]), "Activity log file" ([[data-model#Activity log]]) and "Deleted tasks file". The first is kept among the notes, the other two in the plugin's folder by default; how long those keep their entries is chosen on "History & backups". Each path is also under "Focus timer" or "History" ([[decisions#Paths of special files are shown twice]]). Each tooltip shows the whole path or placeholder, often wider than the input; `aria-labelledby` keeps the setting's name as the accessible name.

Every change is saved at once. Changing a folder re-reads the lists from the new place; changing the Markdown format re-reads them without rewriting any file. See [[decisions#Settings never rewrite list files]].

- defines:: [[openspec:settings#General settings]]
- defines:: [[openspec:settings#Special files]]
- defines:: [[openspec:settings#Folder settings]]
- defines:: [[openspec:settings#Markdown format settings]]
- defines:: [[openspec:settings#Quick add settings and help]]
- defines:: [[openspec:settings#Working with tasks]]
- defines:: [[openspec:settings#Date chip settings]]
- defines:: [[openspec:settings#Markdown field settings]]
- defines:: [[openspec:settings#Quirks and workarounds]]
- defines:: [[openspec:settings#History settings]]
- defines:: [[openspec:settings#Focus settings]]
- defines:: [[openspec:settings#Motivation settings]]
- defines:: [[openspec:settings#Streak settings]]
- defines:: [[openspec:settings#Daily goal setting]]
- defines:: [[openspec:settings#Day planning settings]]

"General" ends with "Usage hints" ([[view#Usage hints]]): a toggle, on by default, and next to it a "Reset hints" button that asks for confirmation and then makes every hint new again without changing the toggle. Both are kept in the `hints` setting with what is saved about each hint ([[packages/plugin/src/features/hints/state.ts#normalizeHintSettings]] cleans it on load). See [[decisions#Setting row with a toggle and a reset button]].

- defines:: [[openspec:settings#Usage hint settings]]

Right before "Usage hints", "One-time questions" opens a page of the one-time dialogs, showing "None yet" or how many were answered; there each answer is chosen in a dropdown, and this answer alone decides ([[decisions#One-time dialogs on their own page]]). "Adding tasks from the outside", first on the page "Adding & editing tasks", holds "Default list for incoming tasks" ([[task-lifecycle#Task lifecycle#Creating a task#Default list for incoming tasks]]) and "Replace selection with link" (off), which the dialog's toggle changes too.

- defines:: [[openspec:settings#Capture settings]]
- defines:: [[openspec:settings#One-time questions page]]

"Warn N days before deadline", in "Reminders", the first group of the page "Planning, focus & motivation", is the number of days before a [[data-model#Task dates#Deadline]] from which its row mark is highlighted: 2 by default, 0 turns the warning off. Only whole numbers from 0 to 30 are saved; other input is reset with a notice ([[packages/plugin/src/settings/index.ts#validDeadlineWarnDays]] checks a loaded value). A change redraws an open view.

The description of "Date emoji" says that the date is the day a task is planned for, that the deadline is always `🗓️`, and that with `📅` the Tasks plugin reads both as its due date, so `⏳` is the choice for vaults that also use it (the exception under [[constraints#Tasks plugin task format]]).

- defines:: [[openspec:settings#Deadline warning setting]]
- defines:: [[openspec:settings#Date emoji hint for deadlines]]

On the page "Folders & files", the group "Markdown format" after "Special files" holds the links "Task statuses" and "Field names". The latter opens a page of its own like Obsidian's "Excluded files": the field names under "Task fields" (including blocked-by, waiting and since, see [[data-model#Blocker]] and [[data-model#Waiting for a person]]), the goal field, goal property names and state words under "Goals", the list property names under "List properties" and "Reset to defaults". The link shows "Default" or the number of custom names. Each field with an emoji has a toggle beside its name that chooses the emoji or the name for writing, and "Use emoji shorthands" at the top switches all toggles ([[decisions#Emoji or field is chosen per field]]). Two more groups follow on "Folders & files" itself: "Task lines" with how a line is written (the date emoji, the space after date emojis, "Subtask indentation" and "Add creation date to new tasks") and "List files" with what is kept in frontmatter ("Store list appearance in frontmatter" and "Write list figures to frontmatter" with its buttons).

Above "Field names", the link "Task statuses" opens a page with one row per status, in their order: its symbol and label, how many tasks use it, and inputs for the label, the ID, the boxes (a space shown as `␣`), the type and the symbol (an icon name, pasted SVG, or an SVG file loaded with the upload button), with buttons to move it up or down and to delete it. To do, Completed and Failed keep their ID and type and cannot be deleted. An empty or repeated ID, no boxes, a box of more than one character and a box of another status are refused with a notice, and the input gets its old value back ([[packages/shared/task-parser/src/statuses.ts#statusProblem]]). SVG is sanitized before it is saved and again before it is shown ([[packages/plugin/src/statuses.ts#sanitizeSvg]]). Labels left empty follow the interface language.

A change saves `taskStatuses` and reads the lists again without writing them: a deleted status's box becomes unknown and stays as written ([[decisions#Settings never rewrite list files]]). [[packages/shared/task-parser/src/statuses.ts#normalizeTaskStatuses]] repairs a saved list on load, and `onExternalSettingsChange` picks up a list changed on another device.

The symbol before a status's name looks like the circle of a task row in the accent color, filled for the types Completed and Failed. The buttons stand beside the name and the inputs on the line below. Every row is a grid of its own, so its columns have widths that don't depend on the values: they line up between the rows, and a long value never squeezes the buttons. Where a row is at most 540px wide, as on phones, the inputs stand in pairs. The buttons are outside the row's control element, which is all Obsidian empties when it renders a row again, so `render` returns a cleanup that removes them.

- defines:: [[openspec:task-statuses#Task statuses page]]

"Subtask indentation" ("Like Obsidian", "2 spaces", "4 spaces" or "1 tab") defaults to "Like Obsidian": a tab or four spaces, whichever Obsidian's editor uses (see [[decisions#Subtask indentation follows the editor]]). Installs without a saved value get it as well, but no file changes until the plugin saves its list (see [[decisions#Settings never rewrite list files]]).

Descriptions show literal syntax as code, such as `[name::yes]`, `📅 2026-12-09`, `icon: star` or a field's default name. The locale strings mark it with `<code>`; only settings descriptions may contain it, and `<b>`, `<p>` and `<br>` for descriptions with several parts. The tab renders them through [[architecture#Utilities#HTML fragments]] with interpolated values escaped.

The page "Adding & editing tasks" ends with how the view reacts to input, in the groups "Task rows", "Task rows: Drag and drop" and "Task rows: Batch mode":

- "Open task details by double-click" ("Off" by default) chooses where a click on a task row only selects the task (see [[decisions#Selecting without opening the details]]).
- "Edit task titles by double-click" ("On" by default) chooses where a double-click edits a title in its row, for which a single click on the title waits a moment; elsewhere every click opens the details at once (see [[decisions#Title clicks wait for a double-click]]).
- "Animate completing a task" ("On" by default) turns off the checking animation of [[decisions#Completing at the start of the checking animation]] for users who want a checked task to leave its row at once.
- "Tab and Shift+Tab indent tasks" (`tabIndents`, "Off" by default) chooses where they act as Alt+→ and Alt+← (see [[decisions#Tab indents only when turned on]]).
- "Drop on the right half to make a subtask" ("On" by default) chooses where top-level task rows are split while a task is dragged over them, with drop hints over the line: the right half nests the dragged task, the left half of the line places it as a top-level task (see [[decisions#Nest a task on the right half of a row's line]]). It is read during the drag. "Ask before subtasks become top-level tasks" is a toggle next to it.
- "Click selects a single task in batch mode" turns a plain click in batch mode into Nautilus's "select only this" (see [[task-lifecycle#Task lifecycle#Batch actions#Range selection]]).
- "Batch selection" ("Per view" by default, or "All views") chooses whether each view keeps its own batch selection or all views share one (see [[task-lifecycle#Task lifecycle#Batch actions#Global selection]]); changing it clears the selection of an open view.

Except for the toggles and "Batch selection" they are `PlatformChoice` selectors ("On", "Desktop only", "Mobile only", "Off"), so each can apply to one kind of device only. The batch click, the checking animation and the title click are read at click time, so they apply without reopening the view.

The batch click is a `PlatformChoice` ([[packages/shared/ui-obsidian/src/platform.ts#PlatformChoice]]): "On", "Desktop only" (the default, since phones have no Ctrl key to add single tasks), "Mobile only" or "Off". "Mobile" means Obsidian's mobile app (`Platform.isMobile`), not a narrow window, as a narrow desktop window still has a keyboard. The setting used to be a toggle, as did "Tab and Shift+Tab indent tasks": [[packages/plugin/src/settings/index.ts#toPlatformChoice]] reads a saved `true` as "On" and `false` as "Off" when the plugin loads. Since the plugin saves every setting, existing installs keep "Off" on purpose: the new default only reaches installs without a saved value, so nobody's click behavior changes on update.

"Focus timer", on the page "Planning, focus & motivation", holds the default mode, the focus length, the short and long break, how many countdowns come before a long break, starting breaks automatically, the sound, and on desktop the system notification and the status bar item, then the focus log file. Numbers are checked against their ranges when their input is left; changes apply to the next session.

"What now?", "Focus timer", "Goals" and "Streak" each start with a description of what they are about.

"What now?", on the same page before "Focus timer", holds "Manual order" ("Only as a tie-breaker" by default, or "Always first"; see [[decisions#Manual order as a setting]]) and the list "Duration tags": rows of a tag, with tag suggestions, and its minutes from 1 to 480, which can be added with the button beside "Duration tags" and moved and deleted like the grouping rules. A row whose tag is not a tag, is repeated or has minutes out of range is marked and not used ([[packages/shared/task-views/src/whatNow.ts#durationTagProblem]]). The skips of [[data-model#Skip]] are also in `data.json` but not in the tab. Changes redraw an open view; a change of the manual order makes an open screen pick its task again.

- defines:: [[openspec:settings#What now settings]]

"Goals", after "Focus timer" on the page "Planning, focus & motivation", holds optional encouragement in the view: "Show daily goal" (off, or 1 to 10 tasks a day), 'Show "Day complete" line' (on) and "Mark goals as neglected after N days". "Streak", after it, holds "Rest days" (a link naming the chosen weekdays, to a page with one toggle per weekday, Monday to Sunday), "Day-off tag" (empty), "Allow one missed day a week" (off) and "Evening streak reminder" (on). The figures they steer are always derived from the lists with the current settings, also for past days, so nothing else is stored. The day-off tag is saved without `#` and must be a tag by [[constraints#Obsidian tag syntax]]; a value that is not is refused with a notice. Changes redraw an open view and rewrite no list file. A saved daily goal that is not a whole number from 1 to 10 is read as off ([[packages/plugin/src/settings/index.ts#toDailyGoal]]).

"Quirks & workarounds", before the help, holds toggles for the plugin's workarounds of Obsidian behavior, so a user can turn one off if it misbehaves with their Obsidian version or theme. Its one entry, "Keep suggestion popups in place", chooses the devices where [[view#Suggestion popups]] keep their place; elsewhere Obsidian places them. It is a `PlatformChoice` like the batch click setting, "On" by default. The plugin hands it to [[packages/shared/ui-obsidian/src/suggest/placement.ts#setStableSuggestPopups]] when it loads and when the setting changes, and every placement checks it against `Platform.isMobile`.

### Day planning

"Day planning", after "Reminders", holds the settings of "Fit my day" ([[view#The Quiet Tasks view#Section#Planning boards#Fit my day]]): "Working hours" (`09:00-12:30, 14:00-18:00`), "Default task length in minutes" (30) and "Break duration between tasks in minutes" (10).

The default length is for tasks without an estimate or duration tag ([[decisions#Timetable lengths from the estimate]]).

Each is a text input committed when it is left. [[packages/plugin/src/features/planning/planning.ts#parseWorkingHours]] accepts periods `H:MM-HH:MM` separated by commas that end after they start and do not overlap, and the input shows them normalized; an invalid value or a number out of range is refused with a notice and the previous value restored, and empty means the default. A saved value that is invalid anyway (an edited `data.json`) falls back to the default when used. Changing them changes no file ([[decisions#Settings never rewrite list files]]).

- defines:: [[openspec:settings#Day planning settings]]

### History

"History", on the page "History & backups", holds "Keep deleted tasks" and "Keep activity log" ("7 days", "30 days" by default, "90 days", "∞" — "永久" in Chinese — and "Off") and the paths "Deleted tasks file" and "Activity log file".

The link to the page shows both periods and the number of backups, one per line.

A path is saved when its input is left or Enter is pressed; empty means the default file in the plugin's folder, shown as placeholder, and `.md` is appended when missing ([[packages/shared/task-store/src/history/file.ts#normalizeFilePath]]). Changing a path or a period writes no file: the old file stays as it is. Older installations get "30 days" and empty paths.

- defines:: [[openspec:settings#History settings]]

### Backups

`data.json.backup1` to `data.json.backup9` in the plugin's folder are copies of `data.json`, the newest first. "Backups of the settings file" under "Backups", on the same page after "History", sets how many are kept (2 by default, or "Off").

[[packages/plugin/src/main.ts#QxPlugin#saveSettings]] calls [[packages/plugin/src/settings/backups.ts#SettingsBackups#update]] after every save, which deletes backups above the chosen number and adds one if the newest is at least 3 hours old. Turning on "Keep addresses out of the settings file" replaces all backups by a new one ([[packages/plugin/src/settings/backups.ts#SettingsBackups#replaceAll]]), or the addresses would stay in them. On start, before [[settings#Settings and language#Initial settings#Data of the former plugin]], [[packages/plugin/src/settings/backups.ts#SettingsBackups#restore]] brings the newest readable backup back if `data.json` is missing or holds no settings. A change by another program while Obsidian runs restores nothing: the settings in memory are newer than any backup, see [[settings#Settings and language#Settings#Settings changed outside the plugin]]. To start over with the defaults, delete the backups together with `data.json`.

- defines:: [[openspec:settings#Settings backups]]
- defines:: [[openspec:settings#Restoring the settings from a backup]]

### List property names

The names of the frontmatter properties that hold a list's icon, color, goals, default date and default tags, on the "Field names" page.

They default to `icon`, `color`, `goal`, `default-date` and `default-tags` in every language, are committed when the input is left, and are reset with the field names.

A name must not contain `:` or a line break, start with `#` or `-`, or equal another list property name; otherwise the old name is restored with a notice. Renaming does not rewrite files. See [[data-model#List#List appearance]] and [[data-model#List#List defaults]].

- defines:: [[openspec:settings#List property names]]

### Storing the list appearance

The toggle "Store list appearance in frontmatter", first under "List files" on the page "Folders & files", off by default. It decides whether list appearance lives in the list files or in the settings only.

That covers colors, icons, layouts and groupings; the setting's description names all four. Switching it rewrites no file and moves no value. It does not cover the list defaults for new tasks, which always live in the list file; its description says so. See [[decisions#List appearance in the frontmatter]] and [[decisions#List defaults in the frontmatter]].

- defines:: [[openspec:settings#Storing the list appearance]]

### List figures setting

The toggle "Write list figures to frontmatter" right after "Store list appearance in frontmatter", off by default, and the row "List figures in all lists" under it with "Update all lists", "Create list dashboard" and "Remove from all lists".

The first two buttons, and the commands "Update list figures" and "Create list dashboard", are offered only while the toggle is on. Turning it on asks whether to write the figures to all lists now ("Write now" / "Later"); turning it off asks whether to remove them ("Remove" / "Keep"), unless no list has any. Only a confirmed answer changes files, which is the one exception to [[decisions#Settings never rewrite list files]]. See [[data-model#List#List figures]].

- defines:: [[openspec:settings#List figures setting]]

### Grouping rules

The settings page "Task groups": an ordered list of rules, each a header, a match expression (`#tag` for now) and an "Enabled" switch, saved as `groupingRules`. Its link shows how many rules there are.

The match field suggests the tasks' tags and their parent tags while typing. Rules can be added with "Add group" above them, and moved and deleted (in Obsidian 1.13 and later with the list's drag handle and delete button, before that with buttons; see [[decisions#Settings tab from setting definitions]]); a match that is not a tag is marked by turning the field and the row's hint red, which leaves the row's layout as it was. The view applies them only while "Groups" in its header is set to "Group by grouping rules"; "Edit rules" in that button's menu opens this page. See [[view#Section#List boards#Group headers]].

- defines:: [[openspec:settings#Grouping rule settings]]

### Hidden tags

The settings page "Hidden tags", right after "Task groups": a list of tags, each with an "Include sub-tags" toggle, that the sidebar's "Tags" and the task rows leave out, saved as `hiddenTags`.

[[packages/shared/task-views/src/hiddenTags.ts#isTagHidden]] matches like the tags of a context, so case is ignored. Rows with an invalid or repeated tag stay in the setting, so that the page can mark them, but [[packages/shared/task-views/src/hiddenTags.ts#validHiddenTags]] drops them for the view and for the number on the page's link. That link always shows a number, also "0 hidden tags" (asked for by the user). Order means nothing here, so rows can't be moved. See [[decisions#Hidden tags stay usable]].

- defines:: [[openspec:settings#Hidden tag settings]]

### External calendars

The settings page "External calendars", whose link shows how many there are: a row per [[data-model#Calendar feed]] with its status and controls, then "Refresh calendars", "Refresh interval" and the "Keep addresses out of the settings file" toggle.

"Refresh interval" (`calendarRefreshInterval`, "30 min" by default) chooses when feeds refresh by themselves: never ("Manual"), "At startup", or also every 30 seconds to 24 hours ([[packages/plugin/src/calendar/refreshInterval.ts#CALENDAR_REFRESH_INTERVALS]]). The description of "Refresh calendars" names the choice, so a change draws the page again. Its button shows only an icon, with "Refresh" as its tooltip and accessible name. See [[decisions#Refresh without background work]].

A row shows the calendar's status, name, host or path, "Change", color and "Enabled". "Add calendar" opens a dialog that checks the source and suggests vault `.ics` files.

A new or changed source is fetched once and the row shows "42 events · Updated 10:00" or the error; an address the device has no secret for reads "Enter the address on this device". Deleting a feed asks first and removes its secret and its cache file. Code: `calendarDefinitions` in [[packages/plugin/src/settings/view.ts#QxSettingTab]], the dialog [[packages/plugin/src/view/modals/calendarFeed.ts#CalendarFeedModal]].

- defines:: [[openspec:calendar-events#Calendar feeds]]
- defines:: [[openspec:calendar-events#Checking a new feed]]
- defines:: [[openspec:calendar-events#Refresh interval]]
- defines:: [[openspec:calendar-events#Feed URLs as secrets]]
- defines:: [[openspec:calendar-events#Feed URLs stay private]]

### External apps

The page "External apps", on desktop only, whose link shows "On" or "Off" and the number of connected apps: the switch "Allow external apps" with the server's address or why it does not run, and below it the connected apps with "Disconnect".

- defines:: [[openspec:settings#External apps settings]]

The switch is off at first and applies to this vault on this device; it is not part of the plugin settings (see [[decisions#Access of other applications kept on the device]]). While it is on, a line names the list for new tasks from apps and where to change it. Each app shows the days it was connected and last used. "Disconnect" revokes its token and ends its change streams at once, without asking, because the app can be connected again.

Apps are connected from the app, see [[external-apps#App connection]].

### Contexts

The contexts of "My contexts" are saved in their manual order as `contexts` (name, color, icon, tags with `includeSubtags`, optional `defaultList`), and the choice as `activeContext`: `{kind: "context", name}`, `{kind: "unassigned"}` or null.

With several or hidden contexts, `activeContext` is a list of these entries, each with `negated` ([[decisions#Several contexts in one saved choice]]).

How the sidebar orders them is `contextSort`: `manual`, `name` or `count`; anything else loads as `manual` ([[packages/shared/task-views/src/contexts.ts#validContextSort]]).

Loading drops malformed entries, repeated names and invalid tags, gives a context without a valid color the next free theme color and one without a known icon the `layers` icon ([[packages/shared/task-views/src/contexts.ts#normalizeContexts]]), and reads the choice with [[packages/shared/task-views/src/contexts.ts#validChoice]]: a bare name from older versions still loads, and a choice of a context that no longer exists, or "Unassigned" without contexts, is forgotten. `defaultList` holds a list name and follows the plugin's own renames and deletions of lists ([[packages/shared/task-store/src/store.ts#TaskStore]]); a name without a list is kept, since its file may not be synced yet. They are edited in the view, not in the settings tab; see [[view#Contexts]] and [[decisions#Contexts stored in the settings]].

### View preferences

View choices saved as settings to survive restarts: sort mode, "Hide completed", the layouts and groupings of "All", the layouts of "My day" and "My week", the span of "My day", tree display, collapsed groups, sidebar width, list order and pins.

Whether "Toggle sidebar" hid the sidebar is saved too (`sidebarHidden`, see [[view#Sidebar]]).

The settings also keep automatic list colors, and colors and icons saved by earlier versions as a fallback (see [[data-model#List#List appearance]]).

The layouts of "My day" and "My week" are `dayLayout` and `weekLayout` (list or board), each on its own and independent of the "All" layout.

The grouping chosen with the "Groups" button is saved the same way (`groupTasks`: `none`, `context`, `list` or `rules`; the on/off value of earlier versions is read by [[packages/shared/task-views/src/grouping.ts#toTaskGrouping]]), and so are the header's tags, lists, dates and events buttons (`showRowTags`, `showRowLists`, `showRowDates`, `showEvents`), one value each for all boards, and the toggle "Show deadline-only tasks" of "Unscheduled" (`showDeadlineOnly`).

The orders of "My lists" and "Tags" in the sidebar are `listSort` (`manual`, `name` or `count`; `manual` at first) and `tagSort` (`name` or `count`; `count` at first). A value the group doesn't offer loads as its initial order ([[packages/shared/task-views/src/sidebarSort.ts#validSort]]). Sorting never changes `listOrder`.

- defines:: [[openspec:settings#View preferences]]

### Today panel and status bar

"Status bar", the last group of the page "Planning, focus & motivation", holds `statusBarProgress` (show the status bar item, on by default) and `statusBarClick` (open the Today panel, the default, or "My day"; only where the host has sidebars).

On phones both are disabled with a note. The panel's day span is saved as `todayPanelDaySpan`, apart from the span of "My day".

Saving any setting redraws the status bar item and the Today panel ([[packages/plugin/src/main.ts#QxPlugin#saveSettings]]); invalid saved values fall back to the defaults on load.

- defines:: [[openspec:settings#Status bar settings]]

### Section names

"Default view" is saved under the readable section names `all`, `matrix`, `schedule`, `unscheduled`, `recurring`, `waiting`, `memos`, `day`, `week`, `month`, `goals` and `stats`, which are also the view's internal section keys.

[[packages/plugin/src/view/sections.ts#toSectionName]] reads a name saved by an earlier version (`list`, `quadrant`, `undated`, `repeat`, `memo`) as its new name when the settings are loaded, and an unknown name as unset ("My day"). The new name reaches `data.json` with the next save of the settings; loading alone writes nothing. See [[decisions#Readable section names]].

- defines:: [[openspec:settings#Section names in saved settings]]

### Settings changed outside the plugin

When a sync service or another device changes `data.json`, Obsidian calls the plugin's `onExternalSettingsChange` hook and the plugin loads the file again without a restart.

[[packages/plugin/src/main.ts#QxPlugin#onExternalSettingsChange]] reads the file through the same `loadSettings()` as startup, so defaults and initial values are filled in alike, but nothing is saved: writing back while the file is being synced could undo the synced change. A file that cannot be read keeps the current settings instead of falling back to defaults. That includes an empty or half-written file, which another program may still be writing: Obsidian's `loadData()` does not throw for it but logs the error and returns `undefined` (`null` without a file), and defaults taken then would replace all settings on disk with the next save. Once the file is complete, Obsidian calls the hook again. Deleting the file while Obsidian runs does not call the hook: the settings stay, and the next save writes the file again. The lists are read again only when a setting that changes how they are read differs (task or memo folder, field names, the emoji choices of the fields, date emoji); a changed language re-labels the commands and remounts open views as the Language setting does; every change refreshes the open view, and [[packages/plugin/src/settings/view.ts#QxSettingTab#refreshIfShown]] redraws the settings tab while it is open.

- defines:: [[openspec:settings#Settings changed outside the plugin]]

## Initial settings

The values the plugin picks and saves on first launch for settings that have no saved value: task folder, memo folder, field names, quick-add languages and the focus log file.

They are chosen so that an existing vault keeps reading its data and a new vault gets defaults in the interface language. Once saved they never change by themselves. See [[decisions#Freeze defaults on first launch]].

- defines:: [[openspec:settings#Initial values of unsaved settings]]
- defines:: [[openspec:settings#Initial folders]]
- defines:: [[openspec:settings#Initial field names]]
- defines:: [[openspec:settings#Completing partly saved field names]]
- defines:: [[openspec:settings#Initial and saved quick-add languages]]
- defines:: [[openspec:settings#Focus log file setting]]

### Older installation

A vault that used Quiet Tasks before its English defaults existed: the settings file holds other settings, or `时序/事项` or `时序/备忘录` exists. Such vaults keep the Chinese folder and field names.

- defines:: [[openspec:settings#Initial field names]]
- defines:: [[openspec:settings#Initial folders]]

### Data of the former plugin

On its first start the plugin copies the settings, history files and focus timer of its former id `shixu`, before the initial settings are chosen. Temporary, see [[decisions#Shixu migration in one removable module]].

- defines:: [[openspec:shixu-migration#Data of the former plugin]]

## Interface language

By default Chinese when Obsidian's language starts with `zh`, English otherwise, decided once when the plugin loads. It sets all texts, date formats and the defaults for folders, field names and the "Inbox" list.

The quick-add languages are a separate setting: a user with an English interface can still type Chinese keywords.

- defines:: [[openspec:localization#Interface language]]
- defines:: [[openspec:localization#Complete translations]]
- defines:: [[openspec:localization#Language-dependent defaults]]
- defines:: [[openspec:localization#Language-aware text measures]]
- defines:: [[openspec:quick-add-parsing#Recognized languages]]

### Language setting

"Language", the first entry under "General", overrides Obsidian's language: "Same as Obsidian (English)" (the default, naming the language it stands for), "English" or "中文", each language named in itself.

It is saved as `language` (`obsidian`, `en` or `zh`) and applied in [[packages/plugin/src/main.ts#QxPlugin#onload]] before any setting default is read and before the saved contexts and their order are checked. A change applies at once through [[packages/plugin/src/main.ts#QxPlugin#setLanguage]]: the commands are registered again under their new names, the ribbon button gets its new tooltip, open views are rebuilt by [[packages/plugin/src/view/view.ts#QxView#remount]] on the same board, and the settings tab renders itself again. See [[decisions#Plugin language applies at once]].

Switching never moves data: the folders and field names saved on first launch stay (see [[decisions#Freeze defaults on first launch]]). Only placeholders and "Reset to defaults" use the new language's defaults.

Tables of texts that modules build once (sidebar sections, quick filters, list icons) are made with [[packages/shared/i18n/src/index.ts#translatedTable]], which rebuilds them on a language change; the localized defaults in `DEFAULT_SETTINGS` and weekday names are translated when read.

- defines:: [[openspec:localization#Language setting]]
- defines:: [[openspec:settings#General settings]]
