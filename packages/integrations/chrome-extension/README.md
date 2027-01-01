# Quiet Tasks for Chrome

A Chrome extension that creates tasks in Obsidian from text on web pages, and shows and completes tasks in Chrome's side panel.

Installing, connecting and using it with Obsidian is described in [`docs/external-apps.md`](../../../docs/external-apps.md). This page is about developing it.

## Try it without Obsidian

1. Run `pnpm install` in the root of the repository, then `pnpm -C packages/integrations/chrome-extension build`.
2. Open `chrome://extensions` in Chrome 140 or later and turn on "Developer mode".
3. Choose "Load unpacked" and the folder `packages/integrations/chrome-extension/dist`.
4. Close Obsidian, run `pnpm -C packages/integrations/app-client mock`, click the toolbar button of the extension and press "Connect".

Then select text on a page and choose "New task from selection" in the context menu, or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>Q</kbd>. The mock prints what Obsidian would show, and has keys for what the user would do there (`h` lists them). Chrome does not assign the shortcut if another extension has it; the settings in the panel show the current one.

In a PDF, or in a frame from another website, use the context menu: Chrome does not let the shortcut read the text there.

## Development

`pnpm -C packages/integrations/chrome-extension dev` rebuilds on every change; reload the extension in `chrome://extensions` afterwards. `pnpm -C packages/integrations/chrome-extension test` runs the tests.

`src/backend/backend.ts` has the interfaces between the extension and Quiet Tasks, and `src/backend/obsidian.ts` implements them with the shared client. What it shares with the Thunderbird add-on is in [`packages/integrations/webextension-client/`](../webextension-client/README.md). How the parts work together is described in `lat.md/chrome.md`.
