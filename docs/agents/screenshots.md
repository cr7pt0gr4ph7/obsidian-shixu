# Screenshots for pull requests (guide for agents)

Every pull request that changes the user interface needs screenshots in its
description. They are stored on the `claude/agent-attachments` branch, in
`pr-<number>/`, never on a code branch.

With the setup below, one script takes all images of a pull request in about 10
to 15 seconds, so it is cheap to retake them after a fix.

## 1. Choose the shots

- Put the main change first, as a before/after pair if the screen existed before.
- Add one shot for each other visible change: a menu, a dialog, a tooltip, a row.
  Two to six images are usually enough. Add the phone width or the dark theme only
  if the change treats them specially.
- Use the same tasks in both pictures of a pair. Use made-up data, and only as
  much as the change needs.

## 2. Build both versions

Build the pull request's branch and its base, and keep the files side by side.
A second worktree avoids switching branches and can share `node_modules`, as long
as both branches have the same `package-lock.json`:

```bash
B=/tmp/obs/builds; mkdir -p $B/before $B/after
out() { [ -d packages/plugin ] && echo packages/plugin || echo .; }   # where the build output is
npm run build && cp $(out)/{main.js,styles.css,manifest.json} $B/after/
git fetch origin v2
git worktree add --detach /tmp/obs/v2 origin/v2
ln -s "$PWD/node_modules" /tmp/obs/v2/node_modules
(cd /tmp/obs/v2 && npm run build && cp $(out)/{main.js,styles.css,manifest.json} $B/before/)
```

`out` is evaluated in each checkout, so the two branches can have different layouts
(see [Where the plugin is](README.md#where-the-plugin-is)). If the lockfiles differ, as
between a branch with the npm workspace and one without, or if one package of the
workspace imports another, run `npm ci` in the second worktree instead of linking
`node_modules`: the links between packages in it lead back to the first checkout.

Both builds must have the same plugin id: the helper below installs them into the same
folder. A base from before the rename to Quiet Tasks has another id and other CSS classes, see
[Names in the code](README.md#names).

## 3. Start Obsidian once

Set up Obsidian and the vault as in
[`testing-in-obsidian.md`](testing-in-obsidian.md) (sections 3 to 6), but launch
it with twice the pixel density and a screen large enough for that:

```bash
xvfb-run -a -s "-screen 0 2800x1900x24" \
  /tmp/obs/app/obsidian-1.15.1/obsidian --no-sandbox --disable-gpu \
  --force-device-scale-factor=2 --remote-debugging-port=9222 \
  > /tmp/obs/obs.log 2>&1
```

Run it as a background command and leave it running for all shots: loading
another build only reloads the window.

## 4. Save the helper

Save this as `/tmp/obs/pr-shots.cjs`:

```js
// Helpers for pull request screenshots, see docs/agents/screenshots.md
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const VAULT = '/tmp/obs/vault', OUT = '/tmp/obs/images';

// Runs `take` against the running Obsidian window, then crops and joins the saved images in a headless browser
exports.run = async ({ width = 1400, height = 900, take }) => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const w = browser.contexts()[0].pages().find(p => p.url().startsWith('app://obsidian.md'));
  w.setDefaultTimeout(5000);
  await w.evaluate(([x, y]) => window.resizeTo(x, y), [width, height]);
  const images = [];
  const tools = {
    w,
    // Installs a build folder and the vault files, reloads the window and opens the Quiet Tasks view
    async load(build, files) {
      await w.evaluate(() => { window.__old = true; });
      for (const f of ['main.js', 'styles.css', 'manifest.json']) fs.copyFileSync(path.join(build, f), `${VAULT}/.obsidian/plugins/quiet-tasks/${f}`);
      for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(VAULT, name), text);
      await w.evaluate(() => { app.commands.executeCommandById('app:reload'); }).catch(() => {});
      await w.waitForFunction(() => !window.__old && window.app?.workspace?.layoutReady && app.plugins.plugins["quiet-tasks"], null, { timeout: 20000 });
      await w.evaluate(() => { app.workspace.leftSplit.collapse(); app.commands.executeCommandById('quiet-tasks:open-list'); });
      await w.waitForSelector('.qx-task-line');
      await w.waitForTimeout(500);
    },
    // Moves the mouse in steps: one jump onto an element opens no tooltip
    async hover(selector, tooltip = false) {
      const b = await w.locator(selector).first().boundingBox();
      await w.mouse.move(b.x - 60, b.y + b.height / 2);
      await w.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
      if (tooltip) await w.waitForSelector('.tooltip');
    },
    // Takes the whole window (Playwright's `clip` ends the hover state) and remembers the area around the selectors
    async shot(selectors, pad = 12) {
      await w.waitForTimeout(350); // animations
      const b = [];
      for (const s of [selectors].flat()) b.push(await w.locator(s).first().boundingBox());
      const [vw, vh] = await w.evaluate(() => [innerWidth, innerHeight]);
      const x = Math.max(0, Math.min(...b.map(r => r.x)) - pad), y = Math.max(0, Math.min(...b.map(r => r.y)) - pad);
      const right = Math.min(vw, Math.max(...b.map(r => r.x + r.width)) + pad), bottom = Math.min(vh, Math.max(...b.map(r => r.y + r.height)) + pad);
      return { png: (await w.screenshot()).toString('base64'), x, y, width: right - x, height: bottom - y, vw };
    },
    // Queues an image of one or more shots side by side: save('name', shot) or save('name', ['Before (v2)', a], ['After', b])
    save(name, ...parts) { images.push([name, parts.map(p => Array.isArray(p) ? p : ['', p])]); },
  };
  try {
    await take(tools);
  } catch (e) {
    await w.screenshot({ path: `${OUT}/_error.png` });
    console.error(`FAILED, see ${OUT}/_error.png:`, e.message);
    process.exitCode = 1;
  }
  await browser.close(); // disconnects only; Obsidian keeps running
  const local = await chromium.launch();
  const page = await local.newPage({ deviceScaleFactor: 2, viewport: { width: 3000, height: 1600 } });
  for (const [name, parts] of images) {
    await page.setContent(`<body style="margin:0"><div id="o" style="display:inline-flex;gap:24px;background:#fff;font:600 15px sans-serif">${parts.map(([caption, s]) =>
      `<div>${caption && `<div style="padding:8px 2px">${caption}</div>`}<div style="position:relative;overflow:hidden;width:${s.width}px;height:${s.height}px;border:1px solid #ddd"><img src="data:image/png;base64,${s.png}" style="position:absolute;width:${s.vw}px;left:${-s.x}px;top:${-s.y}px"></div></div>`).join('')}</div>`);
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
    await page.locator('#o').screenshot({ path: `${OUT}/${name}.png` });
    console.log(`${OUT}/${name}.png`);
  }
  await local.close();
};
```

## 5. Write one script for all images

The script for a pull request contains only its data and clicks, e.g.
`/tmp/obs/my-change.cjs`:

```js
const { run } = require('./pr-shots.cjs');
const LIST = 'Projects/Tasks/Home.md'; // in the task folder of the vault's settings
const text = `# Home

- [ ] Call Anna #work
\t- [ ] Prepare questions
\t- [ ] Send summary
- [ ] Water plants
`;
run({ take: async ({ w, load, hover, shot, save }) => {
  const open = async () => { await w.click('.qx-task-line:has-text("Call Anna")'); await w.waitForSelector('.qx-detail'); };

  await load('/tmp/obs/builds/before', { [LIST]: text });
  await open();
  const before = await shot('.qx-detail', 0);

  await load('/tmp/obs/builds/after', { [LIST]: text });
  await open();
  save('drawer-before-after', ['Before (v2)', before], ['After', await shot('.qx-detail', 0)]);

  await hover('.qx-detail .qx-subtask'); // shows what appears on hover
  save('subtask-hover', await shot('.qx-sub-list'));
} });
```

```bash
node /tmp/obs/my-change.cjs
```

- `shot` crops to the area around one or more selectors, e.g.
  `shot(['.qx-sub-list', '.menu'])` for a list with its open menu.
- `save` names the image after what it shows. A single shot needs no caption;
  several shots are put side by side, each under its caption.
- If a step fails, the script prints the error and saves the window as
  `/tmp/obs/images/_error.png`. Look at that first.

**Look at every image with the Read tool** before publishing it. Check that it
shows the change, that nothing important is cut off or covered, and that no real
data is visible. The images often show small flaws in the change itself, such as
misaligned labels: fix those and run the script again.

## 6. Pitfalls

- **Don't use Playwright's `clip` or `locator.screenshot()` in Obsidian.** A clipped
  screenshot ends the hover state (the element gets a `mouseleave`), so buttons
  shown on hover are missing although the DOM says they are visible. The helper
  takes the whole window and crops afterwards.
- **Tooltips need a moving mouse.** `w.hover()` jumps onto the element and can open
  no tooltip. Use the helper's `hover(selector, true)`, which also waits for it.
- **The window opens at 1024x800**, where the view uses its mobile layout. The
  helper resizes it with `window.resizeTo`; `Browser.setWindowBounds` doesn't exist
  in Electron. For a phone-width shot, pass `width` and `height` to `run`.
- **Escape closes a menu and the drawer behind it.** Open the drawer again before
  the next shot.
- **Wait for a condition, not a fixed time.** `load` waits until the reloaded plugin
  is there, which takes far less than a fixed 6 seconds.

## 7. Publish the images

The branch has no history in common with the code branches. Use a worktree, so
your checkout stays as it is:

```bash
N=117 # pull request number
git fetch origin claude/agent-attachments
git worktree add -B claude/agent-attachments /tmp/obs/attachments origin/claude/agent-attachments
mkdir -p /tmp/obs/attachments/pr-$N
cp /tmp/obs/images/drawer-before-after.png /tmp/obs/attachments/pr-$N/ # name each image
cd /tmp/obs/attachments
git add pr-$N
git commit -m "docs: add screenshots for pull request #$N"
git push origin claude/agent-attachments
git rev-parse HEAD
```

- Copy the images by name, so that `_error.png` stays out.
- Never force-push this branch: other descriptions link to its commits. If the push
  is rejected, fetch and rebase your commit onto it.
- The pull request must exist first, because the folder has its number. Open it,
  then add the images to its description.

## 8. Link them in the description

Link the **commit**, not the branch, so that the description keeps showing the
images it was written with:

```markdown
![What the picture shows](https://github.com/cr7pt0gr4ph7/obsidian-shixu/blob/<commit>/pr-<number>/<name>.png?raw=true)
```

Put the main image right after the first sentence, and the others in a
`<details>` block with a line of text above each. Write alt text that says what
the image shows. Read the current description first and only add to it.

When the interface changes after a review, take the images again, commit them
under the same names and update the commit in the links.

## 9. Clean up

Stop the Obsidian process you started and remove the worktrees
(`git worktree remove <path>`). Keep scripts and vaults out of the repository.
