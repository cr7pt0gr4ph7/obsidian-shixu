# @quiet-tasks/obsidian-browser

Takes the place of the `obsidian` module in a browser, so the unchanged plugin opens on an ordinary web page and in the
UI tests. It holds what the plugin and its packages use of Obsidian's API, not all of it.

```ts
import { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";
import { Vault } from "@quiet-tasks/obsidian-browser/vault/vault";
import { App } from "@quiet-tasks/obsidian-browser/workspace/app";

const app = new App(new Vault(new MemoryStorage({ "Note.md": "- [ ] Call Anna" }), "My vault"));
app.mount(document.body);
await app.load();
await app.enablePlugin(MyPlugin, manifest);
```

`FolderStorage` from `vault/folder` takes the place of `MemoryStorage` for a vault on the computer, in desktop Chromium
browsers. Its tests on a real folder are run by hand: `node test/browser/realFolder.mjs`, on Linux with `xvfb-run` and `xdotool`.

A bundler or Vitest puts it in place of `obsidian`:

- `src/index.ts` for a page: with all Lucide icons
- `src/module.ts` for tests: the same without the icon set, which loads faster

`pnpm dev:web` in the root of the repository opens the plugin this way; `packages/plugin/dev/` shows how it is put
together.

## Parts

| Folder | What it does |
| --- | --- |
| `src/ui/` | Menus, dialogs, notices, suggestion popups, tooltips, settings rows |
| `src/workspace/` | `App`, tabs and views, hotkeys, the settings window, the bar for phones, `Plugin` |
| `src/vault/` | Files, adapter, metadata cache, links and the storage below them |
| `src/app.css` | The look, light and dark, under the names of Obsidian's CSS classes and variables |

## With and without a frame

`app.mount(el)` shows ribbon, tabs, sidebars and status bar. `app.mount(el, { frame: false })` shows the plugin's view
alone, and a note lies over it with a button that leads back. `packages/plugin/dev/webApp.svelte.ts` sets Quiet Tasks up
this way for any storage.

- `app.setNavBar(items)` fills the bar at the bottom of narrow pages, and its `setActive(id)` marks one of them.
- `app.setTexts({ … })` replaces the package's few texts, such as "Settings", with those of the page's language.
- The page sets `theme-light` or `theme-dark` on the body, and `viewport-fit=cover` so that the look can keep clear of
  a phone's notch.

## Storage

The vault reads and writes through the interface `VaultStorage` in `src/vault/storage.ts`. `MemoryStorage` keeps the
files in memory; its `snapshot()` can be kept as JSON, and `MemoryStorage.restore()` makes a storage of it. Another storage may be slow and may be changed by other programs: it reports where
something changed, and the vault looks what is there now. `test/vault.test.ts` runs the vault on such a storage.

`zipVault(storage)` in `src/vault/zip.ts` packs the visible files of any storage into a ZIP file. Load the module with
`import()` when it is used, because it brings a library along.

## Rules

- Only real behavior. What tests record, such as the last menu, belongs in the tests (`packages/plugin/test/obsidian-stub.ts`).
- Use Obsidian's class names, because the plugin's stylesheet and code look for them.
- A name that the plugin imports and this package lacks fails `packages/plugin/test/bundle.test.ts`, and the build of the page.

Not there: splits and further windows, a command palette, secret storage. The back button of the browser and of Android does not
close a note or a dialog.
