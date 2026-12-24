## Why

Tasks often come from web pages: something to read, to order or to answer. Today their text and address have to be copied into Obsidian by hand, and checking off a task means switching to Obsidian.

## What Changes

- A Chrome extension creates a task from the text selected on a page, or from the page itself: with the context menu, a keyboard shortcut or a button in the side panel. The task links back to the page, and to the selected passage where possible.
- Obsidian opens its own "New task" dialog, filled in, so the user finishes the task there.
- Chrome's side panel shows today's tasks or one list. Tasks can be completed and reopened there.
- While Obsidian is not running, new tasks wait in the extension and are sent later. The panel has a button that starts Obsidian.
- The extension is connected once, by confirming a code in Obsidian, and can be disconnected on both sides.

Not part of this change: a form for new tasks inside the extension, editing tasks in the panel, and other browsers.

## Capabilities

### New Capabilities

- `chrome-extension`: creating tasks from web pages, and showing, completing and reopening tasks in Chrome's side panel

### Modified Capabilities

None. The plugin's side is the change `external-apps`.

## Impact

- New package `packages/chrome-extension/`. The plugin itself is not changed.
- Needs the server and the client package of the change `external-apps`. Until the plugin has the server, the extension is tested with the client's mock server.
- Chrome 140 or later. Chrome warns at installation about access to `127.0.0.1` only, not to web pages.
