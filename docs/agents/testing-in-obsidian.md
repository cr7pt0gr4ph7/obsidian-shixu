# Testing the plugin in a real Obsidian instance (guide for agents)

This guide is for coding agents (e.g. Claude Code in a cloud container) that need
to check a change in the actual Obsidian app, not only against a stub. A stand-in
DOM is fine for quick layout checks, but several bugs only showed up in real
Obsidian, for example:

- `AbstractInputSuggest` popups and Obsidian's own keymap (Escape, Enter) handling.
- Chromium's `<input type="date">` firing `change` for every typed segment, while
  `document.activeElement` reports `<body>`.
- Focus and scroll behaviour after the view re-renders.

The setup below runs Obsidian headless under Xvfb with the Chrome DevTools
Protocol enabled, and drives it with Playwright's `connectOverCDP`.

## 1. Prerequisites

- Linux container with `xvfb-run` (Xvfb) available.
- Playwright with Chromium is usually pre-installed: `require('playwright')` must
  work. Don't run `playwright install`.
- Network access to `github.com` for the Obsidian download.

## 2. Build the plugin

```bash
npm ci
npm run build
```

Run both in the repository root. On branches with the npm workspace the output is in
`packages/plugin/`, on older ones in the root; see
[Where the plugin is](README.md#where-the-plugin-is).

`package-lock.json` should resolve packages from `registry.npmjs.org`; branches
based on `claude/v2-split-files` already do. Older branches (`main`, `staging`,
`v2` and branches made from them) still point at `registry.npmmirror.com`, which
a restricted network can block (`npm ci` then hangs). On those, point npm at the
default registry for this install only; it leaves the lockfile unchanged:

```bash
npm ci --registry=https://registry.npmjs.org --replace-registry-host=registry.npmmirror.com --no-audit --no-fund
```

Don't commit a lockfile changed by this install. See
[`unit-tests.md`](unit-tests.md#2-install-dependencies) for how to check which
registry a branch uses.

Type check. On some branches (e.g. `staging`) `npm run build` already runs
`tsc -noEmit -skipLibCheck` first; check the `build` script in the plugin's
`package.json`. Branches with the Svelte view use `npm run check` instead. Where it doesn't:

```bash
npx -y -p typescript@5 tsc --noEmit -p .
```

Use TypeScript 5: TypeScript 6 rejects `baseUrl` in `tsconfig.json`. Compare the
output with the base branch: there are known errors that predate your change.

## 3. Download Obsidian

```bash
mkdir -p /tmp/obs/app && cd /tmp/obs/app
curl -L -o obsidian.tar.gz https://github.com/obsidianmd/obsidian-releases/releases/download/v1.15.1/obsidian-1.15.1.tar.gz
tar xzf obsidian.tar.gz && rm obsidian.tar.gz
```

The binary is then `/tmp/obs/app/obsidian-1.15.1/obsidian`. Pick the newest
version from the releases page if you need one, and check it against
`minAppVersion` in `manifest.json`.

## 4. Create a test vault

Use a throwaway vault, never a vault of the user's.

```bash
V=/tmp/obs/vault
mkdir -p "$V/.obsidian/plugins/quiet-tasks" "$V/Projects/Tasks"
echo '["quiet-tasks"]' > "$V/.obsidian/community-plugins.json"
P=packages/plugin; [ -d $P ] || P=.
cp $P/main.js $P/styles.css $P/manifest.json "$V/.obsidian/plugins/quiet-tasks/"
```

- `Projects/Tasks` is the plugin's default task folder (`folder` in its settings). The
  plugin works without it, but test data is easier to create when it exists.
- Register the vault, so that Obsidian opens it directly instead of the vault
  picker. On Linux, Obsidian keeps its config in `~/.config/obsidian`:

```bash
mkdir -p ~/.config/obsidian
cat > ~/.config/obsidian/obsidian.json <<'EOF'
{"vaults":{"testvault0001":{"path":"/tmp/obs/vault","ts":1700000000000,"open":true}}}
EOF
```

Don't overwrite an existing `obsidian.json` on a machine you don't own.

## 5. Launch Obsidian with remote debugging

```bash
xvfb-run -a -s "-screen 0 1400x900x24" \
  /tmp/obs/app/obsidian-1.15.1/obsidian --no-sandbox --disable-gpu --remote-debugging-port=9222 \
  > /tmp/obs/obs.log 2>&1
```

Run it as a background command (the Bash tool's `run_in_background`), so it keeps
running between test scripts. `DevTools listening on ws://127.0.0.1:9222/...` in
`obs.log` means it is ready. The dbus and `XGetWindowAttributes` errors in the log
are harmless.

Stop it later by the process id you started, e.g.
`pkill -f 'remote-debugging-port=9222'`, and only that process.

## 6. Run scripts in Obsidian's window

Save this as `/tmp/obs/cdp.cjs`. It connects to the running app and runs the body
of a script file as an async function, with `w` as Playwright's `Page` for
Obsidian's main window:

```js
// Usage: node cdp.cjs <script.js>
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const w = browser.contexts()[0].pages().find(p => p.url().startsWith('app://obsidian.md'));
  const body = require('fs').readFileSync(process.argv[2], 'utf8');
  const fn = new Function('w', 'require', `return (async () => { ${body} })();`);
  try { await fn(w, require); } catch (e) { console.error('ERR', e.message); }
  await browser.close(); // disconnects only; Obsidian keeps running
})();
```

Run it from a directory where `require('playwright')` resolves (put it in
`/tmp/obs`, not in the repository).

Inside `w.evaluate(...)`, Obsidian's `app` global is available, e.g.
`app.plugins.plugins["quiet-tasks"]` is the plugin instance and `.store` its task store.

On `v2` and branches based on it (since
[cr7pt0gr4ph7/obsidian-shixu#98](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/98)),
`app.plugins.plugins["quiet-tasks"].api` is the plugin API for scripts (`addTask`,
`tasks`, `complete`, `update`, `open`, …; see "API for Scripts" in the README).
Prefer it to the store for test data and checks: its calls show up in the open
view at once, and they stay the same between versions. Every function except
`on` returns a promise. The query language's functions are a separate object,
`app.plugins.plugins["quiet-tasks"].queries`.

On older branches the open view can hold a **different** `TaskStore` and
settings object than `app.plugins.plugins["quiet-tasks"]` (seen after enabling the plugin
as below: the view kept the instance that was loaded first). Test data written
through the plugin's store still shows up, because it goes through the vault
files, but a setting changed on `app.plugins.plugins["quiet-tasks"].settings` does not
reach the view. Since #98, a plugin that loads rebuilds every open Quiet Tasks view
whose store is not its own, so the view and the plugin share one store and one
settings object. This was checked only against the fake Obsidian of the UI tests,
not in real Obsidian. If you see differing stores on such a branch (compare
`view.ctx.store === app.plugins.plugins["quiet-tasks"].store`), tell the user. Either way,
changing the view's state through the view, or better, by clicking the UI, works:

```js
const view = app.workspace.getLeavesOfType('quiet-tasks-view')[0].view;
view.store.getSettings().listTreeView = true;
view.render();
```

On branches with the Svelte view, `view.render()` only bumps `ctx.rev`, which
makes the components re-read the store and settings; the same call works.

### Enable community plugins

On first start Obsidian runs in restricted mode. Enable the plugin:

```js
// s-enable.js
console.log(await w.evaluate(async () => {
  app.plugins.setEnable(true);
  await app.plugins.enablePluginAndSave('quiet-tasks');
  await new Promise(r => setTimeout(r, 1500));
  return [...app.plugins.enabledPlugins].join(',');
}));
```

Obsidian may show a "Do you trust the author of this vault?" dialog
(`.mod-trust-folder`). Check `!!app.plugins.plugins["quiet-tasks"]` first: after
`enablePluginAndSave` the plugin can already be loaded while the dialog is open.
Then pressing Escape (`await w.keyboard.press('Escape')`) closes the dialog
without granting anything, and the plugin keeps running. If the plugin isn't
loaded, clicking "Trust author and enable plugins" is a permission decision, and a permission check may block it. **Ask the user** before
clicking it, then:

```js
await w.click('.mod-trust-folder button:has-text("Trust author and enable plugins")');
```

### Create test data and open the view

```js
// s-setup.js
console.log(await w.evaluate(async () => {
  const store = app.plugins.plugins["quiet-tasks"].store;
  if (!store.lists.length) await store.addList('Inbox');
  const name = store.lists[0].name;
  if (!store.lists[0].tasks.length) {
    await store.addTask(name, 'Write report', undefined, {
      due: new Date().toISOString().slice(0, 10), tags: ['work'],
      note: Array.from({ length: 6 }, (_, i) => 'Note line ' + (i + 1)),
    });
    await store.addTask(name, 'Other task', undefined, { tags: ['urgent', 'workout'] });
  }
  app.commands.executeCommandById('quiet-tasks:open-list');
  await new Promise(r => setTimeout(r, 1200));
  return store.lists.map(l => `${l.name}:${l.tasks.length}`).join(', ');
}));
await w.click('.qx-task[data-id] >> nth=0'); // opens the task details panel
```

The command ids are in `src/main.ts` (`quiet-tasks:open`, `quiet-tasks:open-list`,
`quiet-tasks:quick-add`, ...).

## 7. Load a new build

After `npm run build`, copy the files and reload the whole window:

```bash
P=packages/plugin; [ -d $P ] || P=.
cp $P/main.js $P/styles.css $P/manifest.json /tmp/obs/vault/.obsidian/plugins/quiet-tasks/
```

```js
// s-winreload.js
await w.evaluate(() => app.commands.executeCommandById('app:reload')).catch(() => {});
await w.waitForTimeout(6000);
```

Disabling and re-enabling the plugin (`app.plugins.disablePlugin` /
`enablePlugin`) is **not** enough: Obsidian kept running the cached old code.
To confirm the new code is live, check for something that only it has, e.g.
`typeof app.workspace.getLeavesOfType('quiet-tasks-view')[0].view.someNewMethod`.

## 8. Writing checks

Prefer real input events over calling handlers: `w.keyboard.press(...)`,
`w.keyboard.type(...)`, `w.click(...)`, `w.focus(...)`. Then read the result back
from the DOM and the store:

```js
const state = async (label) => {
  await w.waitForTimeout(700);
  console.log(label.padEnd(36), await w.evaluate(() => {
    const a = document.activeElement;
    return `focus=${a.dataset.focusKey || a.tagName}`;
  }));
};
await w.focus('.qx-detail .qx-detail-quick button[tabindex="0"]');
await w.keyboard.press('ArrowRight');
await w.keyboard.press('Enter');
await state('quick date via keyboard');
console.log(await w.evaluate(() => {
  const t = app.plugins.plugins["quiet-tasks"].store.lists.flatMap(l => l.tasks)[0];
  return JSON.stringify({ title: t.title, due: t.due, time: t.time, tags: t.tags });
}));
```

Useful techniques:

- **Count re-renders** by wrapping the view's `render`:
  ```js
  await w.evaluate(() => {
    const view = app.workspace.getLeavesOfType('quiet-tasks-view')[0].view;
    window.__renders = 0;
    const orig = view.render.bind(view);
    view.render = function () { window.__renders++; return orig(); };
  });
  ```
  A window reload removes the wrapper again. With the Svelte view
  ([`svelte-views.md`](svelte-views.md)) nothing is rebuilt on `render()`, so
  counting it says little. Check instead that elements survive an update: keep
  a reference (`window.__row = document.querySelector(...)`) and later test
  `window.__row.isConnected`, or check focus and scroll positions directly.
- **Viewport width:** below 760 px the stylesheet switches to the mobile layout,
  where the sidebar is an off-screen drawer and clicks on it time out. The
  default `1400x900` Xvfb screen gives a desktop-width window; keep stub pages
  at least that wide too.
- **Screenshots:** `await w.screenshot({ path: '/tmp/obs/shot.png' })`, then look at
  it with the Read tool. To show one to the user, take it at device scale factor 2
  and send it with `SendUserFile`.
  For pull requests, follow [`screenshots.md`](screenshots.md).
- **Dark theme:** `w.evaluate(() => app.changeTheme('obsidian'))`; light is
  `'moonstone'` (an internal API, checked in 1.15.1).
- **Date inputs:** Obsidian draws the calendar icon on the left side of
  `<input type="date">`. Click with `{ position: { x: 45, y: 15 } }` to land on the
  text, and type the digits segment by segment as a user would.
- **Suggestion popups** (`AbstractInputSuggest`) render in `document.body`, outside
  the view (look for `.suggestion-item` elements). Check that Enter and Escape act on the
  popup and don't also submit or close the surrounding dialog.
- **Obsidian's keymap** handles keys on `window` in the capture phase, before any
  element listener. When the active `Scope` handler (e.g. a suggestion popup's
  Enter) returns `false`, Obsidian calls `preventDefault()` *and*
  `stopPropagation()`, so the input's own `keydown` listener never sees the key.
  A handler that returns `undefined` lets the key through.
- **Keys bound to Obsidian commands never reach the plugin's DOM.** Default
  hotkeys (e.g. `Mod+Enter` = "Open link in new tab", `Alt+Enter`,
  `Mod+Alt+Enter`) are handled by the app scope on `window` and stopped, even when
  focus is in a plain `<input>`. List them with
  `Object.entries(app.hotkeyManager.defaultKeys)` (internal API). To handle such a
  key, register it in the view's own `Scope` (`this.scope = new Scope(this.app.scope)`
  in the view constructor), which Obsidian checks first while the view is active.
  An open `AbstractInputSuggest` has its own `scope` that is active instead, so
  register there too if the key should work while the list is open. To check
  whether a key reaches an element, add capture and bubble `keydown` listeners on
  it and on `document` and log what arrives.
- **Reading Obsidian's own code:** to see how an internal class behaves (e.g. what
  `AbstractInputSuggest` does with an empty result list), unpack the app bundle
  and search the minified `app.js`:
  ```bash
  npx -y asar extract /tmp/obs/app/obsidian-1.15.1/resources/obsidian.asar /tmp/obs/asar
  grep -o 'showSuggestions(e){.\{0,300\}' /tmp/obs/asar/app.js
  ```
  Treat anything not in `obsidian.d.ts` as internal: guard against it missing.
- **Task details panel** (`.qx-detail`) covers the task list: clicking a task row
  while it is open times out ("subtree intercepts pointer events"). Check for
  `.qx-detail` first and skip the click when the panel is already open, e.g. when
  re-running a script.
- **Escape switches away from non-navigation views.** Obsidian has a `keydown`
  listener on `window` (bubble phase): on an Escape that wasn't
  `preventDefault()`ed, if the active view isn't a navigation view (the Quiet Tasks view
  isn't), it activates the most recently used navigation leaf, e.g. a note. Test
  Escape with a Markdown note open in another tab; with only the Quiet Tasks view open,
  the bug doesn't show. Check `app.workspace.activeLeaf.view.getViewType()` after
  each key.
- **Reproduce the way the user gets there.** Opening a view by a command (command
  palette: `Control+p`, type the name, Enter), by the ribbon icon or by clicking
  its tab can leave the workspace in different states. For example,
  `workspace.revealLeaf()` shows a tab without making it the active leaf. Don't
  switch tabs with `app.workspace.setActiveLeaf(...)` in a test unless that is what
  the user does; it hid exactly such a bug once. Command names differ between
  branches (older ones are Chinese only), so check `addCommand` in `src/main.ts`.
- **Task ids (`qx_1`, `qx_2`, ...) are assigned when the files are parsed.** After a
  reload, adding a subtask shifts the ids of later tasks. Find tasks by title in
  scripts, not by a hard-coded id.
- **Mouse clicks can go astray after restarting Obsidian.** In one session, after
  Obsidian was stopped and started again, the window came back at 1024 px and
  `w.click(...)` on a task row hit the right element (per `elementFromPoint`) but
  never fired its `click` handler, and clicks on inputs didn't focus them. Use
  `w.focus(...)` for inputs, and `el.click()` inside `w.evaluate` for rows; note in
  your report that the mouse path was not covered.
- **`<input type="time">`** uses a 12-hour clock with an AM/PM segment in this
  setup: type `0930A`, not `0930`, or the value stays empty.
- **`document` and `app` exist only inside `w.evaluate(...)`.** In the script body
  itself (Node), wrap DOM reads: `await w.evaluate(() => !!document.querySelector('.qx-detail'))`.
- **Merge conflicts in `staging`:** a bug can come from a conflict resolution in a
  merge commit, not from either branch. `git log -L '/pattern/,+3:src/view.ts'`
  shows which commit last changed a line, merges included.
- **Modals** are `.modal-container .modal`. The "New task" dialog is
  `.qx-addmodal`.

## 9. Clean up

- Stop the Obsidian process you started.
- Keep `/tmp/obs` out of the repository. Don't commit test scripts or the
  vault unless the user asks for them. Screenshots for a pull request go to the
  `claude/agent-attachments` branch, see [`screenshots.md`](screenshots.md).
- Tell the user what you checked in real Obsidian, and what you only checked in a
  stub.

## Limits

- This is Obsidian for Linux under Xvfb. Platform differences remain: on macOS,
  clicking a button doesn't focus it, and the mobile app (iOS, Android) isn't
  covered at all. Name the platform in reports.
- Fonts differ from a desktop install: measure layout shifts in pixels, don't
  rely on them looking identical.
