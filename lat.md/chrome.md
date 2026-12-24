---
type: [Concept, Decision, Constraint]
---
# Chrome extension

The Chrome extension in `packages/chrome/` (`@quiet-tasks/chrome`) creates tasks from web pages and shows and completes tasks in Chrome's side panel.

Its behavior is specified in the change `chrome-extension`: [[openspec:chrome-extension#Task from a page]], [[openspec:chrome-extension#Tasks wait for Obsidian]], [[openspec:chrome-extension#Tasks in the side panel]].

## Parts of the extension

The extension has two parts, the background worker and the side panel, which both reach Quiet Tasks through interfaces of their own.

- The worker ([[packages/chrome/src/worker.ts#createWorker]]) handles the context menu, the shortcut and the toolbar button, and is the only place that changes the waiting tasks. Chrome stops it at any time, so it keeps nothing in memory.
- The panel (`packages/chrome/src/panel/`) shows tasks and holds the connection. It asks the worker for everything about new tasks, with the messages in `packages/chrome/src/messages.ts`.
- [[packages/chrome/src/backend/backend.ts#TaskBackend]] is what the panel needs, [[packages/chrome/src/backend/backend.ts#Outbox]] what the worker needs. Only [[packages/chrome/src/backend/demo.ts#DemoBackend]] implements them so far, with sample tasks and a strip in the panel that says so.

The build writes `packages/chrome/dist/`, which Chrome can load as an unpacked extension, and in it `quiet-tasks-chrome.zip` for the Chrome Web Store.

## How a selection becomes a task

[[packages/chrome/src/capture/captureTab.ts#captureTab]] reads the selection of every frame it may read, chooses the one the user means, and [[packages/chrome/src/capture/newTask.ts#toNewTask]] makes title, note and link of it.

Each frame keeps its selection after the user has gone on to another, so the frame with the focus or the clicked one counts. [[packages/chrome/src/capture/textFragment.ts#linkToPassage]] builds the `#:~:text=` part, which leads to the passage: whole words only, and each part within one paragraph.

## Chrome stops the background worker

Chrome stops an extension's worker after 30 seconds without events, even while a stream is delivering data to it. An alarm, at most every 30 seconds, starts it again. Source: Chrome's extension documentation, and tests with Chrome 159.

- constrains:: [[chrome#The panel holds the connection]] {strength: must, source: "Chrome extension service worker lifecycle"}
- constrains:: [[openspec:chrome-extension#Tasks wait for Obsidian]] {strength: must}

## Chrome gives access to one page at a time

With `activeTab`, a click on the toolbar button or a menu item, or a shortcut, gives access to the current page until it is left. Source: Chrome's extension documentation, and tests with Chrome 159.

It covers frames of the same site, but not of other sites, PDFs or Chrome's own pages. There, only the context menu gives the selected text, without line breaks. The click gives no access if Chrome itself opens the panel (`openPanelOnActionClick`).

- constrains:: [[openspec:chrome-extension#Selected text]] {strength: must, source: "Chrome permission activeTab"}
- constrains:: [[openspec:chrome-extension#Ways to capture]] {strength: must}

## Links to other apps can leave empty tabs

Chrome asks before it opens an `obsidian://` link. A plain link and `tabs.update` keep the page in the tab and offer "Always allow"; `target="_blank"` and `tabs.create` leave an empty tab. Source: tests with Chrome 159.

- constrains:: [[openspec:chrome-extension#Starting Obsidian]] {strength: must, source: "Tests with Chrome 159 on Linux"}
- constrains:: [[openspec:chrome-extension#Tasks wait for Obsidian]] {strength: must}

## The panel holds the connection

The open side panel follows the changes in Obsidian, and the background worker only sends new tasks.

<option id="worker-stream" outcome="rejected">

A stream in the worker: Chrome stops it after 30 seconds, and nobody sees the tasks while the panel is closed.

</option>

- motivated_by:: [[chrome#Chrome stops the background worker]] {weight: primary}

## Access only to the page in use

The extension asks for `activeTab` and `127.0.0.1`, not for access to all web pages, so Chrome shows no warning about the user's browsing at installation.

<option id="all-pages" outcome="rejected">

Access to all pages: the button in the panel would always work and frames of other sites could be read, but Chrome would warn that the extension can read and change everything on every website.

</option>

<consequence kind="bad">

The button in the panel needs a click on the toolbar button first, on each page.

</consequence>

- motivated_by:: [[chrome#Chrome gives access to one page at a time]] {weight: primary}
