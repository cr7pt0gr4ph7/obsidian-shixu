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

A bundler or Vitest puts it in place of `obsidian`:

- `src/index.ts` for a page: with all Lucide icons
- `src/module.ts` for tests: the same without the icon set, which loads faster

`pnpm dev:web` in the root of the repository opens the plugin this way; `packages/plugin/dev/` shows how it is put
together.

## Parts

| Folder | What it does |
| --- | --- |
| `src/ui/` | Menus, dialogs, notices, suggestion popups, settings rows |
| `src/workspace/` | `App`, tabs and views, hotkeys, the settings window, `Plugin` |
| `src/vault/` | Files, adapter, metadata cache, links and the storage below them |
| `src/app.css` | A plain look under the names of Obsidian's CSS classes and variables |

## Storage

The vault reads and writes through the interface `VaultStorage` in `src/vault/storage.ts`. `MemoryStorage` keeps the
files in memory. Another storage may be slow and may be changed by other programs: it reports where
something changed, and the vault looks what is there now. `test/vault.test.ts` runs the vault on such a storage.

## Rules

- Only real behavior. What tests record, such as the last menu, belongs in the tests (`packages/plugin/test/obsidian-stub.ts`).
- Use Obsidian's class names, because the plugin's stylesheet and code look for them.
- A name that the plugin imports and this package lacks fails `packages/plugin/test/bundle.test.ts`, and the build of the page.

Not there: splits and further windows, a command palette, secret storage, tooltips on hover.
