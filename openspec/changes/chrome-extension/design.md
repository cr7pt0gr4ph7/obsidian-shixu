## Context

The plugin's server on `127.0.0.1`, pairing, the client and the queue for waiting tasks belong to the change `external-apps`. This change is the extension that uses them. What Chrome allows was tried out in Chrome for Testing 140 and 159 on Linux; the results are in `lat.md/chrome.md`.

## Goals / Non-Goals

**Goals:** capture on as many pages as Chrome allows, with as few permissions as possible; never lose a captured task; no copy of the plugin's rules, such as which tasks belong to today.

**Non-Goals:** a form for new tasks in the extension, editing in the panel, Firefox and Safari.

## Decisions

- **Two interfaces instead of the client itself.** `TaskBackend` (panel) and `Outbox` (worker) in `src/backend/backend.ts` say what the extension needs. `src/backend/obsidian.ts` implements them with the shared client; the tests of panel and worker use a fake.
- **The panel owns the connection, the worker owns the waiting tasks.** Chrome stops the worker after 30 seconds even while a stream delivers data, and the panel lives as long as it is open. Only the worker changes the queue, so nothing is sent twice.
- **Access through `activeTab` only.** The toolbar button, the context menu and the shortcut give access to the one page they are used on. Access to all pages would show a warning at installation. The price: the button in the panel works only after a click on the toolbar button on that page, and says so.
- **The panel is opened by the extension, not by Chrome.** With `openPanelOnActionClick`, a click on the toolbar button gives no access to the page.
- **The page is read by script, the context menu's text is the fallback.** The menu gives the text without line breaks, but also in PDFs and in frames of other sites, where no script can run.
- **Chrome 140 as the minimum.** Earlier versions cannot close the local storage, which has the token, to scripts in web pages.
- **Reopening is an undo where possible.** It also removes the next occurrence that completing a repeating task has added. The panel also offers it as "Undo", because a completed overdue task leaves today.
- **Obsidian is opened with a plain link or `tabs.update`.** Both leave the page where it is; `tabs.create` and `target="_blank"` leave an empty tab.

## Risks / Trade-offs

- A shortcut pressed while the text is selected in a frame of another site creates a task from the page: Chrome shows neither the text nor that there is some. The context menu works there.
- Chrome's documentation does not say whether its question for access to local networks applies to extensions. It did not appear in the tests.
- A later form in the extension needs the `NewTask` that captures already build, and a new method in `Outbox`.
