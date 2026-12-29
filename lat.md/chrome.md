---
type: [Concept, Decision, Constraint]
source: "Chrome's extension documentation, and tests with Chrome 116 to 159"
openspec: [chrome-extension]
---
# Chrome extension

The Chrome extension in `packages/integrations/chrome-extension/` (`@quiet-tasks/chrome-extension`) creates tasks from web pages and shows and completes tasks in Chrome's side panel.

Its behavior is specified in the specification `chrome-extension`: [[openspec:chrome-extension#Task from a page]], [[openspec:chrome-extension#Tasks wait for Obsidian]], [[openspec:chrome-extension#Tasks in the side panel]].

## Parts of the extension

The extension has two parts, the background worker and the side panel, which both reach Quiet Tasks through interfaces of their own.

- The worker ([[packages/integrations/chrome-extension/src/worker.ts#createWorker]]) handles the context menu, the shortcut and the toolbar button, and is the only place that changes the waiting tasks. Chrome stops it at any time, so it keeps nothing in memory.
- The panel (`packages/integrations/chrome-extension/src/panel/`) shows tasks and holds the connection. It asks the worker for everything about new tasks, with the messages in `packages/integrations/chrome-extension/src/messages.ts`.
- [[packages/integrations/chrome-extension/src/backend/backend.ts#TaskBackend]] is what the panel needs, [[packages/integrations/chrome-extension/src/backend/backend.ts#Outbox]] what the worker needs. [[packages/integrations/chrome-extension/src/backend/obsidian.ts#ObsidianBackend]] and [[packages/integrations/chrome-extension/src/backend/obsidian.ts#ObsidianOutbox]] implement them with the shared client ([[external-apps#Client package]]); the connection and the queue are in `chrome.storage.local`, see [[external-apps#Browser extension package]].

The build writes `packages/integrations/chrome-extension/dist/`, which Chrome can load as an unpacked extension, and in it `quiet-tasks-chrome.zip` for the Chrome Web Store.

## How a selection becomes a task

[[packages/integrations/chrome-extension/src/capture/captureTab.ts#captureTab]] reads the selection of every frame it may read, chooses the one the user means, and [[packages/integrations/chrome-extension/src/capture/newTask.ts#toNewTask]] makes title, note and link of it. The text is untrusted: hidden characters are taken out.

Each frame keeps its selection after the user has gone on to another, so the frame with the focus or the clicked one counts. [[packages/integrations/chrome-extension/src/capture/textFragment.ts#linkToPassage]] builds the `#:~:text=` part, which leads to the passage: whole words only, and each part within one paragraph.

## Chrome stops the background worker

Chrome stops an extension's worker after 30 seconds without events, even while a stream is delivering data to it. An alarm, at most every 30 seconds, starts it again. Source: Chrome's extension documentation, and tests with Chrome 159.

- constrains:: [[chrome#The panel holds the connection]] {strength: must, source: "Chrome extension service worker lifecycle"}
- constrains:: [[openspec:chrome-extension#Tasks wait for Obsidian]] {strength: must}

## Chrome gives access to one page at a time

With `activeTab`, a click on the toolbar button or a menu item, or a shortcut, gives access to the current page until it is left. Source: Chrome's extension documentation, and tests with Chrome 159.

It covers frames of the same site, but not of other sites, PDFs or Chrome's own pages. There, only the context menu gives the selected text, without line breaks. The click gives no access if Chrome itself opens the panel (`openPanelOnActionClick`).

- constrains:: [[openspec:chrome-extension#Selected text]] {strength: must, source: "Chrome permission activeTab"}
- constrains:: [[openspec:chrome-extension#Ways to capture]] {strength: must}

## Storage closed to scripts in pages from Chrome 140

An extension's local storage is open to its scripts in web pages unless `storage.local.setAccessLevel` closes it, which Chrome has from version 140. Source: tests with Chrome 116 to 159.

- constrains:: [[chrome#Chrome 140 or later]] {strength: must, source: "Tests with Chrome 138, 139 and 140 on Linux"}

## Links to other apps can leave empty tabs

Chrome asks before it opens an `obsidian://` link. A plain link and `tabs.update` keep the page in the tab and offer "Always allow"; `target="_blank"` and `tabs.create` leave an empty tab. Source: tests with Chrome 159.

- constrains:: [[openspec:chrome-extension#Starting Obsidian]] {strength: must, source: "Tests with Chrome 159 on Linux"}
- constrains:: [[openspec:chrome-extension#Tasks wait for Obsidian]] {strength: must}

## Choice of icon

The extension's settings offer a square, a circle and a calendar for the toolbar button. The square stays the default. Asked for by the user on 2026-12-25.

- constrains:: [[openspec:chrome-extension#Choice of the toolbar icon]]
- motivated_by:: [[decisions#Bundled Lucide icons]] {weight: secondary, note: "the plugin draws the tab icon from the same set"}

The calendar is Lucide's `calendar-check`, the icon of the Quiet Tasks tab in Obsidian; the other two are the project's own drawings. [[packages/integrations/chrome-extension/src/toolbarIcon.ts#showIcon]] sets the icon whenever the worker starts, as Chrome forgets it.

The choice was a submenu of the button's context menu at first; the user moved it to the settings on 2026-12-29, as in Thunderbird. The menu needs no entry of its own for them: Chrome adds "Options", which opens them in a tab.

Only the toolbar button changes: `chrome://extensions` shows the icon of the manifest. Chrome takes no SVG: `calendar-*.png` and `circle-*.png` are rendered from the SVG files next to them, which are not packed. The calendar has a drawing of its own for 16 pixels, `calendar-16.svg`, as its check mark was too faint when scaled down. The user chose it on 2026-12-25.

Lucide's ISC License allows this if its notice comes with every copy: `LUCIDE-LICENSE.txt`, the `LICENSE` file of the `lucide` package, lies next to the icons and is packed with the extension.

## The panel holds the connection

The open side panel follows the changes in Obsidian, and the background worker only sends new tasks.

<option id="worker-stream" outcome="rejected">

A stream in the worker: Chrome stops it after 30 seconds, and nobody sees the tasks while the panel is closed.

</option>

- motivated_by:: [[chrome#Chrome stops the background worker]] {weight: primary}

## Chrome 140 or later

The extension requires Chrome 140, so that the token and the waiting tasks are always out of reach for scripts in web pages.

<option id="older-chrome" outcome="rejected">

Chrome 116, the first with a side panel that an extension can open: the storage would stay open there without a word.

</option>

- motivated_by:: [[chrome#Storage closed to scripts in pages from Chrome 140]] {weight: primary}

## Reopening takes the completion back

The button of a task completed in the panel first asks Obsidian to undo the completion, so the next occurrence of a repeating task goes away too.

Obsidian only undoes the last change. After any later one, or for a task completed elsewhere, the task is just reopened.

## Notification about a waiting task

A notification says when a new task has to wait. [[packages/integrations/chrome-extension/src/notice.ts#tellWaiting]] shows it only for the task just added, not when an alarm tries again.

- motivated_by:: [[chrome#Chrome stops the background worker]]

Chrome opens the side panel only for a window, and only while it handles the click. The worker may have been stopped since, so the id of the notification holds the window's id. If that window is closed, the panel opens in a tab.

See [[openspec:chrome-extension#Notification about a waiting task]].

## Undo for a completed task

After completing a task, the panel names it and offers "Undo", since a completed task leaves the panel's list of open tasks at once.

"Undo" works like the button of the completed task. The panel remembers every task completed in it until it is closed, so that after one "Undo" it offers the completion before that.

## Access only to the page in use

The extension asks for `activeTab` and `127.0.0.1`, not for access to all web pages, so Chrome shows no warning about the user's browsing at installation.

<option id="all-pages" outcome="rejected">

Access to all pages: the button in the panel would always work and frames of other sites could be read, but Chrome would warn that the extension can read and change everything on every website.

</option>

<consequence kind="bad">

The button in the panel needs a click on the toolbar button first, on each page.

</consequence>

- motivated_by:: [[chrome#Chrome gives access to one page at a time]] {weight: primary}
