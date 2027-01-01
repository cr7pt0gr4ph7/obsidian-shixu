---
type: Constraint
---
# Constraints

Rules Quiet Tasks has to live with because they come from Obsidian, other plugins, browsers or file systems. Each names its source and what it binds.

## Vault files change outside the plugin

The list and memo files belong to the user's vault: the Markdown editor, other plugins, sync tools and other devices can change, rename or delete them at any time. Source: Obsidian vault model.

The plugin can never assume its in-memory lists are the latest state, and cannot store hidden ids in the files without cluttering them.

- constrains:: [[openspec:task-lists#Sync with external changes]] {strength: must, source: "Obsidian vault events"}
- constrains:: [[openspec:task-lists#Stable task identity across reloads]] {strength: must}
- constrains:: [[openspec:task-operations#Locating a task in its file]] {strength: must}
- constrains:: [[openspec:external-apps#Tasks for apps]] {strength: must}
- constrains:: [[decisions#Plain Markdown as the only data store]] {strength: must}
- constrains:: [[openspec:list-figures#Writing the list figures]] {strength: must, note: "figures cannot be assumed current"}
- constrains:: [[openspec:task-clipboard#Cutting tasks]] {strength: must, note: "a pending cut ends when one of its tasks can no longer be found"}
- constrains:: [[decisions#A cut changes nothing until it is pasted]] {strength: must}
- constrains:: [[openspec:focus-timer#Recording spent time]] {strength: must, note: "the list in memory can be stale when a session ends"}
- constrains:: [[openspec:focus-timer#Finding the focused task]] {strength: must}
- constrains:: [[openspec:planning-boards#Timetable preview]] {strength: must, note: "an open preview is computed again from the re-read lists"}
- constrains:: [[openspec:templates#Template files]] {strength: must}

## Browsers replace files only as a whole

A web page that may change a folder can write a file only through a copy, which the browser puts in its place at the end, without looking at what is there by then.

- constrains:: [[decisions#Checks right before the file is exchanged]] {strength: must}

Tried in Chrome 159 on Linux with real folders:

- Until the end the old file is untouched, also if the page is closed. Meanwhile there is a file `name.crswap` beside it.
- A file that another program changed or deleted meanwhile is overwritten or made again without an error.
- Moving a file replaces one of that name without asking. Folders can't be moved at all.
- Some names are neither listed nor opened, among them `desktop.ini`, names with `?` or `:`, and those that end in `.lnk`. The same goes for symbolic links.
- Names come as they are on the disk. macOS often stores `ü` as `u` with a separate accent, and puts a narrow space into the names of screenshots, while Obsidian's paths have one form.
- There is a time of the last change, but none of the creation. Sorting goals by when they were made uses the former.
- The permission for a folder outlives a reload. A renamed folder keeps its permission, but its files are gone for the page.

Source: https://fs.spec.whatwg.org and https://wicg.github.io/file-system-access/

## Obsidian tag syntax

Obsidian decides what counts as a tag: `#` at the start or after whitespace, no punctuation, not purely numeric. Quiet Tasks' tags must match, or the sidebar and Obsidian's tag pane would disagree. Source: Obsidian's tag rules.

Obsidian also ignores the case of tags: its tag pane, search and suggestions treat `#Work` and `#work` as one.

- constrains:: [[openspec:task-file-format#Tag recognition]] {strength: must, source: "Obsidian help: Tags"}
- constrains:: [[openspec:task-detail#Tags in the drawer]] {strength: must}
- constrains:: [[openspec:sidebar#Tags in different cases]] {strength: must, note: "tags are compared without case"}
- constrains:: [[openspec:search-query#List and tag operators]] {strength: must, note: "the value of tag: is a tag by the same rule"}
- constrains:: [[openspec:task-lists#List defaults in the frontmatter]] {strength: must, note: "default tags that are not valid tags are skipped"}
- constrains:: [[openspec:settings#Streak settings]] {strength: must}

## Tasks plugin task format

The Obsidian Tasks plugin defines the common emoji format for task lines: `📅` due, `⏳` scheduled, `🛫` start, `➕` created, `✅` done, `❌` cancelled, `🔁` recurrence, `⏫`/`🔺` priority. Source: Tasks plugin documentation.

Quiet Tasks should stay readable by the Tasks plugin and by users who know it.

- constrains:: [[openspec:task-file-format#Date attributes in a task line]] {strength: should, source: "Obsidian Tasks plugin"}
- constrains:: [[openspec:task-file-format#Selectable date emoji]] {strength: should}
- constrains:: [[openspec:task-file-format#Emoji or field per attribute]] {strength: should}
- constrains:: [[decisions#Tasks plugin emoji syntax with inline fields]] {strength: should}

<exception id="deadline-with-due-emoji">

With "📅 Date" selected, a task with a date and a deadline (`📅 2026-12-08 🗓️ 2026-12-11`) has two dates that the Tasks plugin reads as due dates: it shows the first and drops the deadline when it rewrites the task. The description of "Date emoji" recommends "⏳ Scheduled date" for vaults that also use the Tasks plugin; see [[decisions#The date follows the date emoji next to a deadline]].

</exception>

## Inline field syntax

Dataview's inline fields are written `[key::value]`, so a field name cannot contain `[`, `]`, `::` or a line break. Source: Dataview inline field syntax.

- constrains:: [[openspec:task-file-format#Status and field attributes]] {strength: must, source: "Dataview inline fields"}
- constrains:: [[openspec:settings#Validating field names]] {strength: must}
- constrains:: [[openspec:search-query#Fields in square brackets]] {strength: must, note: "[name::value] in a query splits at the first colon"}
- constrains:: [[openspec:task-file-format#Time fields]] {strength: must}
- constrains:: [[openspec:task-file-format#Unknown fields are kept whole]] {strength: must}

## Obsidian keymap runs first

Obsidian handles hotkeys on the window before a view sees them: Escape switches away from non-navigation tabs, and Ctrl/Cmd+Enter and Alt+Enter are bound to commands. The view must claim those keys through its own scope. Source: Obsidian app.

- constrains:: [[openspec:main-view#Escape key]] {strength: must, source: "Obsidian keymap"}
- constrains:: [[openspec:main-view#Keyboard shortcuts]] {strength: must}
- constrains:: [[openspec:main-view#Focusing the search with Ctrl+F]] {strength: must, note: "Ctrl/Cmd+F is Search current file in Obsidian"}
- constrains:: [[openspec:task-detail#Keyboard saving]] {strength: must}
- constrains:: [[openspec:inline-add-row#Adding a task]] {strength: must, note: "Ctrl/Cmd+Enter is claimed through the view's Scope"}
- constrains:: [[openspec:inline-add-row#Adding a task as done]] {strength: must}
- constrains:: [[openspec:inline-add-row#Handing over to the dialog]] {strength: must, note: "Alt+Enter is Follow link in Obsidian"}
- constrains:: [[decisions#Keys of the add field]] {strength: must}
- constrains:: [[openspec:main-view#Search operator list]] {strength: must, note: "Enter and the arrow keys stay with the input method"}
- constrains:: [[packages/plugin/src/view/header/searchQuery.ts#shownProblem]] {strength: must, note: "the search box reads nothing while a character is composed"}
- constrains:: [[openspec:task-operations#Moving tasks with the keyboard]] {strength: must, note: "Alt+↑/↓ are often bound to Move line up/down; the view's Scope claims them"}
- constrains:: [[openspec:task-operations#Indenting tasks with the keyboard]] {strength: must, note: "the view's Scope claims Alt+→/← as well"}
- constrains:: [[decisions#Carrying the add field]] {strength: must, note: "the Today panel's Scope claims the keys too"}
- constrains:: [[decisions#Clipboard events instead of key handlers]] {strength: must}
- constrains:: [[openspec:what-now#Keys on the screen]] {strength: must, note: "Escape on the screen must not switch tabs"}

## Input method editors

Chinese and other input methods send key events while a character is being composed. Those keys must not trigger shortcuts or submit forms. Source: browser composition events.

The view's key handler checks this before any shortcut, Escape included, so leaving batch mode or closing the drawer with Escape never cancels a composition by accident.

- constrains:: [[openspec:main-view#Keyboard shortcuts]] {strength: must, source: "DOM composition events"}
- constrains:: [[packages/plugin/src/view/keyboard.ts#onGlobalKey]] {strength: must}
- constrains:: [[openspec:inline-add-row#Input method editors in the field]] {strength: must}
- constrains:: [[decisions#Keys of the add field]] {strength: must}
- constrains:: [[openspec:task-operations#Moving tasks with the keyboard]] {strength: must}
- constrains:: [[openspec:task-clipboard#Browser clipboard keys kept]] {strength: must}
- constrains:: [[openspec:what-now#Keys on the screen]] {strength: must}
- constrains:: [[decisions#A slash opens the template suggestions]] {strength: should}

## Obsidian language is read at load

Obsidian exposes its interface language to plugins when they load; a change only reaches the plugin after a restart. Source: Obsidian app behavior.

- constrains:: [[openspec:localization#Interface language]] {strength: must}

## Touch devices and small screens

Obsidian runs on phones and tablets, where HTML drag and drop does not work with touch and the window can be under 400 pixels wide. Source: Obsidian mobile app.

- constrains:: [[openspec:mobile#Phone layout]] {strength: must, source: "Obsidian mobile"}
- constrains:: [[openspec:mobile#Touch gestures]] {strength: must}
- constrains:: [[openspec:task-rows#Dragging tasks]] {strength: must}
- constrains:: [[openspec:inline-add-row#Add task line on phones]] {strength: must}
- constrains:: [[openspec:main-view#Search problems]] {strength: must, note: "the problem line hangs below the single-row header"}
- constrains:: [[openspec:main-view#Search operator list]] {strength: must, note: "chosen by tap, without hover"}
- constrains:: [[openspec:task-clipboard#Clipboard controls]] {strength: must, note: "no keys on phones: cut and copy in batch mode, paste in the menus"}
- constrains:: [[openspec:task-rows#Task menu]] {strength: must, note: "opened by a long press, without key names"}
- constrains:: [[decisions#Paste lands after the selected task]] {strength: must}
- constrains:: [[openspec:statistics-and-reports#Trend chart]] {strength: must}
- constrains:: [[openspec:list-boards#Status groups]] {strength: must, note: "no dragging cards on touch; the status menu sets the status"}
- constrains:: [[openspec:statistics-and-reports#Year heatmap]] {strength: must}
- constrains:: [[openspec:statistics-and-reports#Log selection]] {strength: must}
- constrains:: [[openspec:mobile#Focus timer on phones]] {strength: must}
- constrains:: [[openspec:planning-boards#Adjusting the timetable preview]] {strength: must, note: "every adjustment is also a menu item; the bar fits 360 pixels"}

- constrains:: [[openspec:planning-boards#Timeline drops]] {strength: must}
- constrains:: [[openspec:planning-boards#Timeline in narrow panes]] {strength: must}
- constrains:: [[openspec:what-now#What now on phones]] {strength: must, note: "long press for the task menu, buttons above the mobile toolbar"}
- constrains:: [[openspec:mobile#Swipe to complete]] {strength: must, note: "no hover: the strip shows what the release does"}
- constrains:: [[openspec:mobile#Swipe tray]] {strength: must}
- constrains:: [[openspec:mobile#Swipe recognition]] {strength: must}
- constrains:: [[openspec:mobile#Where swipes apply]] {strength: must, note: "by pointer, since dragging is off on touch"}
- constrains:: [[openspec:task-operations#Undo notice on touch devices]] {strength: must, note: "no Ctrl/Cmd+Z on phones"}
- constrains:: [[decisions#A slash opens the template suggestions]] {strength: must}
## System clipboard access

A web view may read the clipboard freely only inside a `paste` event. Reading it from a menu click needs the asynchronous clipboard API, which can be refused and, on iOS, asks the user. Source: the Clipboard API and the mobile web views.

Writing is limited the same way outside a `copy` or `cut` event. So the keys go through the clipboard events, and the menu entries and buttons through the asynchronous API, whose refusal is reported instead of hidden.

- constrains:: [[openspec:task-clipboard#Clipboard failures]] {strength: must, source: "Clipboard API"}
- constrains:: [[openspec:task-clipboard#Clipboard controls]] {strength: must}
- constrains:: [[decisions#Clipboard events instead of key handlers]] {strength: must}

## Writes to the vault can be slow

Saving a file can take seconds: large files, vaults in synced or network folders, phones with slow storage and other plugins reacting to the change. The plugin cannot speed it up. Source: Obsidian vault API, user reports.

- constrains:: [[openspec:main-view#Progress indicator for slow saves]] {strength: must, source: "Obsidian vault.modify"}

## Trash follows Obsidian

Deleted files go to the trash chosen in Obsidian's "Files and links" settings (system trash, vault `.trash` or permanent). Source: Obsidian file manager.

- constrains:: [[openspec:task-lists#Deleting lists]] {strength: must, source: "Obsidian fileManager.trashFile"}
- constrains:: [[openspec:task-lists#Deleting folders]] {strength: must, source: "Obsidian fileManager.trashFile"}
- constrains:: [[openspec:memos#Moving, opening and deleting memos]] {strength: must}

## On-screen keyboard scrolls clipped containers

When the on-screen keyboard opens on Android, the WebView scrolls every ancestor of the focused input to reveal it, including boxes with `overflow: hidden`. Source: Chromium on Android.

A box with `overflow: hidden` is still a scroll container that code and the browser can scroll; only `overflow: clip` cannot be scrolled at all. So on phones the view's root, `.qx-main`, `.qx-body` and the detail drawer clip instead of hiding: otherwise focusing the drawer's title (and its other fields) emptied the view on a Galaxy A50 until the keyboard closed, the board and drawer having been scrolled out of sight. A clipped flex item also needs `min-height: 0`, which a scroll container gets implicitly.

- constrains:: [[openspec:mobile#Detail drawer on phones]] {strength: must, source: "Chromium on Android"}
- constrains:: [[openspec:mobile#Phone layout]] {strength: must}

## Portable file names

The characters `\ / : * ? " < > |` are not allowed in file names on every system a vault may sync to. Names typed by the user or imported must be cleaned. Source: Windows, macOS and mobile file systems.

- constrains:: [[openspec:task-lists#Creating lists]] {strength: must, source: "file system rules"}
- constrains:: [[openspec:memos#Creating memos and categories]] {strength: must}
- constrains:: [[openspec:import#Lists]] {strength: must}
- constrains:: [[openspec:import#Memos]] {strength: must}
- constrains:: [[openspec:templates#Saving a task as a template]] {strength: must}
- constrains:: [[openspec:templates#Saving a list as a template]] {strength: must}

## Shiguangxu export format

The import tool reads whatever JSON the Shiguangxu app exports; its file names and fields are defined by that app and can change without notice. Source: Shiguangxu (时光序) app.

- constrains:: [[openspec:import#Invocation]] {strength: must, source: "Shiguangxu export"}
- constrains:: [[openspec:import#Task conversion]] {strength: must}

## Wikilink target syntax

In a wikilink, `#` starts a heading, `^` a block reference and `|` an alias, and `[` or `]` end the link, so a note whose name contains them cannot be linked by name. Source: Obsidian internal links.

- constrains:: [[openspec:goals#Goal names]] {strength: must, source: "Obsidian help: Internal links"}

## Settings tab rendering by Obsidian version

Obsidian 1.13 and later render a settings tab from `getSettingDefinitions()` and skip `display()` while it returns items; older versions only call `display()`. Quiet Tasks supports 1.7.2 and later. Source: Obsidian API (`SettingTab`).

Obsidian also skips a definition that has no name, control, render or action, and on `update()` keeps each row's element, clearing only its controls before rendering it again.

A `page` definition opens as an element of its own: while it is shown, the tab's `containerEl` is not in the document, so code that looks for a row there finds nothing. `update()` shows the open page again, found by its `id`, and keeps its scroll position. The settings search also finds what is on a page. Checked with Obsidian 1.15.1.

It reads the definitions when the tab is added and on `update()`, not when the tab opens, so a state shown in them that changes while the settings are closed needs an `update()` too. Checked with Obsidian 1.15.1.

- constrains:: [[decisions#Settings tab from setting definitions]] {strength: must, source: "Obsidian API 1.13"}

## Obsidian's icon set varies by version

Obsidian ships its own copy of Lucide and renames or drops icons between versions, so an icon name that `setIcon()` draws in one release can draw nothing in another. Quiet Tasks supports 1.7.2 and later. Source: Obsidian API (`setIcon`, `getIcon`).

Icons added with `addIcon()` are drawn inside an `<svg viewBox="0 0 100 100">` with the `svg-icon` class, whose style sets the stroke width from `--icon-stroke`; `removeIcon()` takes an added icon out again.

- constrains:: [[decisions#Bundled Lucide icons]] {strength: must, source: "Obsidian API"}

## User hotkeys are not in Obsidian's public API

Obsidian's public API has no way to read the hotkeys a user bound to a command. Source: Obsidian API.

Only the private `app.hotkeyManager` has them (`getHotkeys(id)` for the user's, `getDefaultHotkeys(id)` for defaults), and it may change in any update.

- constrains:: [[openspec:main-view#Shortcuts in tooltips]] {strength: should, note: "only the fixed keys when the hotkey manager is missing"}
- constrains:: [[decisions#User hotkeys named after the fixed key]] {strength: must}

## Editor settings are not in Obsidian's public API

Obsidian's public API has no way to read the user's Editor settings, such as "Indent using tabs". Source: Obsidian API.

Only the private `vault.getConfig("useTab")` has it, with Obsidian's default (on) filled in, and it may change in any update. Checked in Obsidian 1.15.1, whose editor indents with four spaces while the setting is off.

- constrains:: [[openspec:task-file-format#Subtask indentation]] {strength: should, note: "a tab when the setting cannot be read"}
- constrains:: [[decisions#Subtask indentation follows the editor]] {strength: must}

## Obsidian search syntax

Obsidian's search reads words, `"phrases"`, `OR`, `-`, parentheses, `/regex/`, `name:value` and `[property:value]`; users guess Quiet Tasks' search from it. Source: Obsidian help, Search.

The help page is https://obsidian.md/help/plugins/search.

Where Obsidian matches a note, Quiet Tasks matches a task; `tag:#work` there includes nested tags.

- constrains:: [[openspec:search-query#Combining terms]] {strength: should, source: "Obsidian help: Search"}
- constrains:: [[openspec:search-query#Operators]] {strength: should}

## Hotkeys are stored per command id

Obsidian saves the hotkeys a user binds in its own `hotkeys.json`, keyed by the command id (`quiet-tasks:open-list`). A renamed command loses its hotkeys without a warning. Source: Obsidian API (`addCommand`).

Commander, Advanced URI and scripts run commands by the same id. Obsidian lists a command in the palette, and runs it on its hotkey, only while its `checkCallback(true)` returns true.

The plugin's `data.json` is also synced between devices that may run different plugin versions, so a value written by one version must stay readable for the others.

- constrains:: [[decisions#Readable section names]] {strength: must, source: "Obsidian API"}
- constrains:: [[openspec:commands#Commands and their ids]] {strength: must, source: "Obsidian hotkey settings"}
- constrains:: [[openspec:commands#Command availability]] {strength: must, note: "checkCallback decides what the palette offers"}
- constrains:: [[decisions#Stable command ids with prefixes]] {strength: must}

## Obsidian notices are short-lived

An Obsidian `Notice` disappears after a timeout, or stays until dismissed, always at a fixed place of the window. A click anywhere on it closes it. Source: Obsidian API (`Notice`).

It can hold links and buttons, such as "Undo": the message may be a `DocumentFragment` whose elements keep their click handlers. A click on one also closes the notice, unless the handler stops the event. This was checked in Obsidian 1.15.1 on Linux.

A hint is placed in the view or in the dialog it is about, and stays open while the user tries "Show me". It can't be a notice because of the fixed place and because a stray click closes it, not because of its buttons.

- constrains:: [[openspec:usage-hints#Hint card]] {strength: must, source: "Obsidian API Notice"}
- constrains:: [[openspec:task-operations#Undo notice on touch devices]] {strength: must, note: "the button is added to the message; the notice disappears after 6 seconds"}
- constrains:: [[openspec:inline-add-row#Notice for a task the board does not show]] {strength: must, note: "a click beside the link closes it too, so the whole notice leads to the task"}

## Obsidian's workspace owns view placement

Obsidian's workspace decides where a view sits and restores it with the layout when Obsidian starts; the plugin only chooses the first place of a new view. Source: Obsidian API (`Workspace`).

A plugin that detached its views on unload would lose the place the user gave them.

- constrains:: [[openspec:today-panel#Opening the Today panel]] {strength: must, source: "Obsidian API"}

## Block id syntax

An Obsidian block id is `^` followed by letters, digits and `-` at the end of a block, and must be unique in its file for links like `[[List#^id]]` to find it. Source: Obsidian link syntax.

- constrains:: [[openspec:task-file-format#Block ids written on request]] {strength: must}
- constrains:: [[openspec:task-file-format#Block ids at the end of task lines]] {strength: must}

## No background execution on phones

Obsidian's mobile app is suspended when the screen is locked or another app is in front: timers do not fire, no sound can be played and a plugin cannot schedule a notification. Source: Obsidian mobile app.

Obsidian mobile also shows no status bar. A desktop that sleeps behaves the same way for the duration of its sleep.

- constrains:: [[openspec:focus-timer#Return after a missed end]] {strength: must, source: "Obsidian mobile"}
- constrains:: [[openspec:focus-timer#End of a countdown]] {strength: must}
- constrains:: [[openspec:focus-timer#Status bar item]] {strength: must}
- constrains:: [[openspec:mobile#Focus timer on phones]] {strength: must}

## Plugin settings sync as one file

`data.json` is synced as a whole and the last writer wins, so state that changes often on one device can be overwritten by a settings change on another. Source: Obsidian Sync and file-based sync tools.

- constrains:: [[openspec:focus-timer#Timer kept per device]] {strength: must, source: "Obsidian Sync"}
- constrains:: [[openspec:what-now#Skips are remembered]] {strength: must, note: "a skip lost to another device's write only offers the task again"}

## Plugin folder is per device

Obsidian removes a plugin's folder when the plugin is uninstalled, and Obsidian Sync syncs only fixed files of it. Files the plugin keeps there are lost on uninstall and not shared between devices. Source: Obsidian plugin and Sync behavior.

- constrains:: [[openspec:recently-deleted#Deleted tasks file]] {strength: must}
- constrains:: [[openspec:settings#History settings]] {strength: must, note: "the path descriptions say so"}
- constrains:: [[openspec:activity-log#Activity log file]] {strength: must}

## Manifest at the repository root

Obsidian's community plugin directory reads `manifest.json` and `versions.json` from the root of the plugin's repository, and `main.js`, `manifest.json` and `styles.css` from the GitHub release. Source: Obsidian plugin submission and release rules.

- constrains:: [[decisions#One pnpm workspace for all packages]] {strength: must}

## Fixed overlays are not placed against the window

In Obsidian an ancestor of the view can be the containing block of `position: fixed` elements, so such an element placed with window coordinates lands offset. Source: Obsidian workspace layout.

The drop area hints are placed with the row's window coordinates and then shifted by the difference between where they should be and where they landed.

- constrains:: [[openspec:task-rows#Drop area hints]] {strength: must, source: "Obsidian workspace"}
- constrains:: [[packages/plugin/src/view/task/splitRow.ts#showDropHints]] {strength: must}
- constrains:: [[openspec:calendar-events#Event details]] {strength: must, note: "the details panel measures where it landed once and corrects for it"}

## Obsidian URIs come from anywhere

Any app or web page can open `obsidian://<action>?…`; Obsidian picks the vault from `vault` (or the last one opened) and passes the other parameters, URL-decoded, to the handler without saying who opened the link. Source: Obsidian URI.

- constrains:: [[openspec:obsidian-links#Link action]] {strength: must, source: "Obsidian help: Obsidian URI"}
- constrains:: [[openspec:obsidian-links#Adding without asking]] {strength: must}
- constrains:: [[openspec:obsidian-links#Text from links]] {strength: must, note: "parameters are untrusted text"}

## Editor menu on phones

Whether Obsidian mobile shows plugin entries in the editor's long-press menu has not been checked on a device; commands work either way, also from the mobile toolbar. Source: Obsidian mobile.

- constrains:: [[openspec:task-capture#Capture on phones]] {strength: should, source: "Obsidian mobile"}

## Calendar feed format

Calendar feeds are iCalendar (RFC 5545) text in the variations of each provider: Google, Outlook and iCloud differ in time zone names, recurrence exceptions and what they put in a feed. Source: RFC 5545 and the providers' exports.

The plugin reads leniently: an event it cannot read is skipped, the others are shown ([[packages/shared/calendar/src/ics.ts#parseFeed]]).

- constrains:: [[openspec:calendar-events#Events on a day]] {strength: must, source: "RFC 5545"}
- constrains:: [[openspec:calendar-events#Recurring events]] {strength: must}
- constrains:: [[openspec:calendar-events#Event times]] {strength: must}

## Secret storage per device and version

Obsidian's secret storage (`app.secretStorage`) exists only since Obsidian 1.11.4, while the plugin supports 1.7.2, and its secrets stay on the device: they are not synced. Source: Obsidian API.

- constrains:: [[openspec:calendar-events#Feed URLs as secrets]] {strength: must, source: "Obsidian 1.11.4 API"}
- constrains:: [[decisions#Feed addresses where the user chooses]] {strength: must}

## Obsidian Mobile's sidebar swipe

Obsidian Mobile opens its left and right sidebars on a horizontal swipe, and the system uses swipes from the screen edges to go back. Source: Obsidian Mobile; not yet checked on a device.

What Obsidian does with a horizontal swipe that starts inside a view, away from the edges and outside sideways-scrolling elements, is not known: the comments in `packages/plugin/src/styles/_sidebar.scss` and `_toolbar.scss` suggest it leaves swipes inside sideways-scrolling elements alone. An Android test build is to confirm it; iOS is unverified.

- constrains:: [[openspec:mobile#Swipe recognition]] {strength: must, note: "unconfirmed until tested on a device"}
- constrains:: [[openspec:mobile#Where swipes apply]] {strength: must, note: "unconfirmed until tested on a device"}

## Web pages can reach local servers

Any web page can send requests to `127.0.0.1`, directly or through a name that points there (DNS rebinding). CORS hides the answers but does not stop simple requests. Source: Fetch standard; tried in Chromium 159.

A page's request has `Sec-Fetch-Site: cross-site` or `same-site`, also a GET without `Origin`; a request through another name has that name in `Host`. Extensions with a permission for the address send `none` (Chromium) or `same-origin` (Thunderbird 162).

- constrains:: [[decisions#Web pages refused by what browsers send]] {strength: must, source: "Fetch Metadata Request Headers"}
- constrains:: [[openspec:external-apps#No access for web pages]] {strength: must}
- constrains:: [[packages/integrations/app-client/src/mock/server.ts#MockServer]] {strength: must}

## Any program can take a local port

A port belongs to whichever program listens first, so an app cannot tell from the port that Obsidian answers, and a fixed port may be taken, also by another vault. Source: TCP on every system.

- constrains:: [[decisions#Server proves itself before the token is sent]] {strength: must}
- constrains:: [[openspec:external-apps#Recognizing the server]] {strength: must}
- constrains:: [[decisions#Ports in a fixed range]] {strength: must}

## Timers of hidden windows run slowly

Chromium may run the timers of a window that has been hidden for minutes only once a minute, which slows whatever the plugin does regularly. Source: Chromium's timer throttling.

It did not happen in Obsidian 1.15.1 on Linux with X11: in a window minimized for nine minutes, timers of five seconds stayed on time. In 1.16.2, a window minimized for ten minutes sent its signs of life every 20 seconds and a change within 0.3 seconds. Windows, macOS and Wayland were not tried.

Clients of the server for apps therefore take a silent stream for dead only after 90 seconds, although the server aims at a sign every 20.

- constrains:: [[packages/integrations/app-client/src/contract.ts#STREAM_DEAD_MS]] {strength: must, note: "longer than a slowed-down timer"}
- constrains:: [[openspec:external-apps#Change stream for apps]] {strength: must}

## Node only in desktop Obsidian

Desktop Obsidian's window has Node (`window.require`), so a plugin can listen on a port; Obsidian on phones has none, and a plugin that requires a Node module while loading fails there.

- constrains:: [[decisions#Node modules loaded only on desktop]] {strength: must, source: "Obsidian 1.15.1"}
- constrains:: [[openspec:external-apps#Local server for apps]] {strength: must}

Checked with Obsidian 1.15.1 on Linux:

- Each open vault is a process of its own and needs a port of its own: a second vault gets `EADDRINUSE`.
- "Reload app without saving" does not call `onunload`, but ends the connections and frees the port.
- `server.close()` alone waits for open change streams; `closeAllConnections()` ends them.
- `electronWindow.focus()` brings Obsidian to the front, after `restore()` also when minimised (X11 only; Wayland, Windows and macOS were not checked).
- While Obsidian emulates a phone (`app.emulateMobile(true)`), `Platform.isDesktopApp` stays true and `window.require` exists; only `Platform.isMobile` tells (1.16.2).
