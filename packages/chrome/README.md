# Quiet Tasks for Chrome

A Chrome extension that creates tasks in Obsidian from text on web pages, and shows and completes tasks in Chrome's side panel.

It is not connected to Obsidian yet: it shows sample tasks, and new tasks go to them.

## Try it

1. Run `npm ci` in the root of the repository, then `npm run build -w packages/chrome`.
2. Open `chrome://extensions` in Chrome 116 or later and turn on "Developer mode".
3. Choose "Load unpacked" and the folder `packages/chrome/dist`.

Then select text on a page and choose "New task from selection" in the context menu, or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>Q</kbd>. A click on the toolbar button opens the side panel. Chrome does not assign the shortcut if another extension has it; the settings in the panel show the current one.

In a PDF, or in a frame from another website, use the context menu: Chrome does not let the shortcut read the text there.

## Development

`npm run dev -w packages/chrome` rebuilds on every change; reload the extension in `chrome://extensions` afterwards. `npm test -w packages/chrome` runs the tests.

`src/backend/backend.ts` has the interfaces between the extension and Quiet Tasks, and `src/backend/index.ts` chooses what is behind them. How the parts work together is described in `lat.md/chrome.md`.
