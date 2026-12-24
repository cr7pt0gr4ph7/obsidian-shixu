# Quiet Tasks for Chrome

A Chrome extension that creates tasks in Obsidian from text on web pages, and shows and completes tasks in Chrome's side panel.

It needs the server of the plugin, which is not in the plugin yet. Until then it can be tried with the mock server of `packages/app-client`.

## Try it

1. Run `npm ci` in the root of the repository, then `npm run build -w packages/chrome-extension`.
2. Open `chrome://extensions` in Chrome 140 or later and turn on "Developer mode".
3. Choose "Load unpacked" and the folder `packages/chrome-extension/dist`.

4. Run `npm run mock -w packages/app-client`, click the toolbar button of the extension and press "Connect".

Then select text on a page and choose "New task from selection" in the context menu, or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>Q</kbd>. The mock prints what Obsidian would show, and has keys for what the user would do there (`h` lists them). Chrome does not assign the shortcut if another extension has it; the settings in the panel show the current one.

In a PDF, or in a frame from another website, use the context menu: Chrome does not let the shortcut read the text there.

## Development

`npm run dev -w packages/chrome-extension` rebuilds on every change; reload the extension in `chrome://extensions` afterwards. `npm test -w packages/chrome-extension` runs the tests.

`src/backend/backend.ts` has the interfaces between the extension and Quiet Tasks, and `src/backend/obsidian.ts` implements them with the shared client. How the parts work together is described in `lat.md/chrome.md`.
