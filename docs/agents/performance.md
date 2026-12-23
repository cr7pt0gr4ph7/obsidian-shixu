# Measuring and improving the view's performance (guide for agents)

This guide is for coding agents that need to find out why the plugin's main view
feels slow, measure it, and make it faster. It was written while speeding up the
Svelte view (`src/view/**`, see [`svelte-views.md`](svelte-views.md)), but the
measuring part works for any branch.

Measure in real Obsidian. jsdom has no layout, no paint and a different
JavaScript engine, so timings from the unit tests say nothing about what a user
feels. The setup below builds on
[`testing-in-obsidian.md`](testing-in-obsidian.md): follow its sections 1 to 6
first (download Obsidian, launch it under Xvfb with `--remote-debugging-port`,
and the `cdp.cjs` runner).

## 1. A vault with realistic load

Slowness shows up with many tasks. Generate the lists directly as files instead
of going through the store; it is faster and repeatable (fixed random seed):

```bash
V=/tmp/obs/vault
mkdir -p "$V/.obsidian/plugins/quiet-tasks" "$V/Projects/Tasks" "$V/Projects/Memos"
echo '["quiet-tasks"]' > "$V/.obsidian/community-plugins.json"
echo '{"folder":"Projects/Tasks","memoFolder":"Projects/Memos","defaultSection":"day"}' > "$V/.obsidian/plugins/quiet-tasks/data.json"
python3 - <<'EOF'
import random, datetime
random.seed(1)
base = datetime.date.today()
tags = ["work", "home", "urgent", "health", "reading", "errand"]
for li in range(10):
    lines = []
    for i in range(50):  # 10 lists x 50 = 500 open tasks
        s = f"- [ ] Task {li}-{i} about " + (f"[[Note {i}]]" if random.random() < 0.2 else "something") + " thing"
        if random.random() < 0.5: s += " #" + random.choice(tags)
        if random.random() < 0.6: s += " 📅 " + (base + datetime.timedelta(days=random.randint(-5, 20))).isoformat()
        lines.append(s)
        if random.random() < 0.15:
            lines += [f"    - [ ] Sub {i}a", f"    - [x] Sub {i}b ✅ {base.isoformat()}"]
    for i in range(20):
        lines.append(f"- [x] Done {li}-{i} ✅ {base.isoformat()}")
    open(f"/tmp/obs/vault/Projects/Tasks/List {li}.md", "w").write("\n".join(lines) + "\n")
EOF
```

- Setting `folder` in `data.json` avoids depending on the default folder, which
  depends on Obsidian's language.
- Keep the mix of titles realistic: a vault where every title has a
  `[[wikilink]]` overstates the cost of the wikilink path.
- Don't change the data between measurements you want to compare. If you do,
  measure every build again on the new data.

## 2. Keep builds side by side

Compare against the branch the user considers fast (e.g. `v2` before the Svelte
rewrite) in the same Obsidian, on the same vault. Build each one once and keep
its files in its own folder:

```bash
git worktree add /tmp/obs/v2src origin/v2
P=/tmp/obs/v2src/packages/plugin; [ -d $P ] || P=/tmp/obs/v2src
(cd /tmp/obs/v2src && npm ci && cd $P && node esbuild.config.mjs production)
mkdir -p /tmp/obs/builds/v2 && cp $P/{main.js,styles.css,manifest.json} /tmp/obs/builds/v2/
```

and after every change on your branch:

```bash
P=packages/plugin; [ -d $P ] || P=.
npm run build && mkdir -p /tmp/obs/builds/<step> && cp $P/{main.js,styles.css,manifest.json} /tmp/obs/builds/<step>/
```

`$P` is the plugin's folder, see [Where the plugin is](README.md#where-the-plugin-is).

Name the folders after the steps (`base`, `A`, `B`, ...), so you can measure an
older step again when the numbers look odd. `main.js` and `styles.css` are build
output and not tracked in git.

To switch builds, copy the folder into the vault and reload the window
([`testing-in-obsidian.md`](testing-in-obsidian.md#7-load-a-new-build)):

```bash
cat > /tmp/obs/bench.sh <<'EOF'
#!/bin/bash
# usage: bench.sh <build folder>: load that build, then run the benchmark twice
set -e
cp "$1"/* /tmp/obs/vault/.obsidian/plugins/quiet-tasks/
cd /tmp/obs && node cdp.cjs s-reload.js && node cdp.cjs s-bench.js && node cdp.cjs s-bench.js
EOF
chmod +x /tmp/obs/bench.sh
```

`s-reload.js` is the `app:reload` script from `testing-in-obsidian.md`; wait
about 7 seconds after it. Run the benchmark twice: the first run after a reload
is often slower.

## 3. Time an interaction, split into phases

Time what the user does, e.g. switching from "My Day" to "All", from the call to
the next painted frame. Split it into phases, because they need different
fixes:

- **js**: the switch itself, plus Svelte's update (it flushes in a microtask).
- **layout**: style and layout, forced by reading a size right after.
- **paint**: until the first frame with the new board is painted.
- **all**: until everything the switch queued (e.g. rows mounted after the
  first paint) is done and painted too.
- **back**: switching away again, which tears the board down.

```js
// s-bench.js: median of 20 switches "My Day" -> "All"
await w.keyboard.press('Escape');
const r = await w.evaluate(async (N) => {
  if (!app.workspace.getLeavesOfType('quiet-tasks-view').length) {
    app.commands.executeCommandById('quiet-tasks:open');
    await new Promise(r => setTimeout(r, 2000));
  }
  const view = app.workspace.getLeavesOfType('quiet-tasks-view')[0].view;
  app.workspace.revealLeaf(view.leaf);
  const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  const res = { js: [], layout: [], paint: [], all: [], back: [], rows: [] };
  for (let i = 0; i < N; i++) {
    view.setSection('day'); await frame(); await new Promise(r => setTimeout(r, 150));
    // Queued before the switch, so it runs before anything the switch queues: the first painted frame
    let tp; const painted = new Promise(r => requestAnimationFrame(() => setTimeout(() => { tp = performance.now(); r(); })));
    const t0 = performance.now();
    view.setSection('list');
    await Promise.resolve(); await Promise.resolve(); // Svelte's flush
    const t1 = performance.now();
    void view.contentEl.getBoundingClientRect().height; // force style and layout
    const t2 = performance.now();
    await painted;
    await frame(); await frame();
    res.js.push(t1 - t0); res.layout.push(t2 - t1); res.paint.push(tp - t0); res.all.push(performance.now() - t0);
    res.rows.push(document.querySelectorAll('.qx-task').length);
    await new Promise(r => setTimeout(r, 150));
    const b0 = performance.now(); view.setSection('day'); await frame(); res.back.push(performance.now() - b0);
  }
  const med = a => { a = a.slice(3).sort((x, y) => x - y); return Math.round(a[a.length >> 1]); };
  return Object.fromEntries(Object.entries(res).map(([k, v]) => [k, med(v)]));
}, 23);
console.log(JSON.stringify(r));
```

Notes:

- **Use the median** of about 20 runs and drop the first few. Single runs vary by
  ±10 ms or more under Xvfb.
- **Wait for the right frame.** A `requestAnimationFrame` + `setTimeout` pair
  queued *after* the switch also waits for work the switch queued the same way
  (e.g. rows deferred to after the first paint). Queue the "painted" probe
  *before* the switch, as above.
- **Handwritten views lay out inside JavaScript.** Old view code that reads
  `offsetTop` or `scrollTop` while rendering forces layout early, so its "js"
  phase includes layout and its "layout" phase is 0. Compare the "paint" totals,
  and explain the split in the report.
- Check `rows` against what the board should show, so you know you measured the
  real board.
- Below 760 px wide the view switches to the mobile layout; keep the window size
  the same for all builds.

## 4. Profile with the CPU profiler

Profile an unminified build, so functions have names. Build one without
touching the config file in git:

```bash
P=packages/plugin; [ -d $P ] || P=.
(cd $P && sed 's/minify: prod,/minify: false,/' esbuild.config.mjs > esb-prof.tmp.mjs
node esb-prof.tmp.mjs production; rm esb-prof.tmp.mjs)
```

Then record a profile over a few round trips via a CDP session:

```js
// s-prof.js: TAG=<name> node cdp.cjs s-prof.js
const cdp = await w.context().newCDPSession(w);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
await cdp.send('Profiler.start');
await w.evaluate(async () => {
  const view = app.workspace.getLeavesOfType('quiet-tasks-view')[0].view;
  const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  for (let i = 0; i < 10; i++) { view.setSection('list'); await frame(); view.setSection('day'); await frame(); await new Promise(r => setTimeout(r, 50)); }
});
const { profile } = await cdp.send('Profiler.stop');
require('fs').writeFileSync('/tmp/obs/prof-' + (process.env.TAG || 'x') + '.cpuprofile', JSON.stringify(profile));
```

and summarize self and total time per function with a small script (keep it
outside the repository):

```js
// an.js: node an.js <file.cpuprofile> [top self] [top total]
const p = JSON.parse(require('fs').readFileSync(process.argv[2]));
const byId = new Map(p.nodes.map(n => [n.id, n]));
const parent = new Map(); for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
const dt = new Map(); p.samples.forEach((s, i) => dt.set(s, (dt.get(s) || 0) + (p.timeDeltas[i] || 0)));
const self = new Map(), total = new Map();
const key = n => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
for (const [id, t] of dt) {
  const n = byId.get(id); self.set(key(n), (self.get(key(n)) || 0) + t);
  const seen = new Set(); let c = id;
  while (c !== undefined) { const k = key(byId.get(c)); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) || 0) + t); } c = parent.get(c); }
}
const top = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, t]) => (t / 1000).toFixed(1).padStart(8) + ' ' + n).join('\n');
console.log('SELF\n' + top(self, Number(process.argv[3] || 40)));
console.log('TOTAL\n' + top(total, Number(process.argv[4] || 50)));
```

Reading it:

- Line numbers in the profile are **0-based**: `sed -n '<n+1>p' main.js` shows
  the line. Don't print several ranges with one `sed`: they come out in file order,
  not in the order you asked for.
- `(program)` is mostly style, layout and paint. `(garbage collector)` grows
  with allocations, and with WeakMaps (see below).
- Grep the totals for component names (`TaskRow`, `ListBoard`, ...) to see what a
  board costs, and for `pause_effect` / `destroy_effect` for teardown.
- The profiler slows the code down. Use it to find where time goes, and the
  benchmark to measure how much a change gains.

## 5. Look at the DOM too

Count the nodes a board produces and compare them with the fast build:

```js
console.log(await w.evaluate(() => {
  const root = document.querySelector('.qx-board');
  const c = { el: 0, text: 0, whitespace: 0, comment: 0 };
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ALL);
  let n;
  while ((n = tw.nextNode())) {
    if (n.nodeType === 1) c.el++;
    else if (n.nodeType === 3) { c.text++; if (!n.textContent.trim()) c.whitespace++; }
    else if (n.nodeType === 8) c.comment++;
  }
  return JSON.stringify(c) + '\n' + root.querySelector('.qx-task').outerHTML;
}));
```

The Svelte view has the same elements as the handwritten one, plus whitespace
text nodes and `<!---->` anchors (one per `{#if}`, `{#each}` and component).
Fewer blocks per row means fewer anchors, effects and insertions.

## 6. What made the Svelte view faster

Measured on 500 open tasks, switching "My Day" → "All" (paint), on the
`claude/v2-svelte-performance` branch:

| Change | Why it helped |
| --- | --- |
| esbuild `target` from `es2018` to `["chrome106", "safari15"]` | Svelte's runtime keeps state in private class fields (`#x`). Lowered to ES2018 they become WeakMap helpers (`__privateGet`, `__privateAdd`): slower reads and much more garbage collection. `es2024`, `es2025` and `esnext` give a byte-identical bundle, so going further gains nothing. |
| Drag listeners without an `AbortController` per row | Creating an `AbortController` and aborting it for each of 500 rows showed up as ~10 % of the switch. Add and remove the listeners directly. |
| One `matchMedia` for the coarse pointer check | `isCoarsePointer()` ran `matchMedia()` once per row. Keep the `MediaQueryList` and read `.matches`; it is live. |
| Plain text for titles without `[[` | Each title went through the wikilink component and an `{#each}`, even without links. |
| `content-visibility: auto` on `.qx-task-line` | Style and layout of off-screen rows is skipped: ~28 ms → ~9 ms. Safe because nothing in a row draws outside it. |
| Cached `tr()` results | i18next resolves every call anew (~4 µs); rows call it a few times each. |
| Rows mounted after the first paint (`ctx.firstPaint`, `FIRST_PAINT_ROWS`) | After a board switch, task groups mount only the first rows of the board; the rest follow right after the first frame. |

Medians in Obsidian 1.15.1 for Linux (Xvfb), 10 lists with 500 open and 200
completed tasks:

| Build | First paint | All rows |
| --- | --- | --- |
| `v2` before the Svelte rewrite | ~55 ms | ~60 ms |
| Svelte rewrite | ~125 ms | ~125 ms |
| + build target, listeners, `matchMedia`, titles | ~75 ms | ~75 ms |
| + `content-visibility`, cached `tr()` | ~48 ms | ~65 ms |
| + rows after the first paint | ~17 ms | ~60 ms |

In general:

- **Per-row work multiplies.** Anything a task row does on mount (listeners,
  media queries, translations, date formatting, blocks in its template) runs
  hundreds of times. Look at the row first.
- **Check the build output, not just the source.** `grep -c __privateGet main.js`
  shows whether private fields are lowered.
- **Check what a cache keys on in tests.** Tests replace globals such as
  `window.matchMedia` between tests, and fake timers stop
  `requestAnimationFrame`. A cache needs to notice a replaced global, and work
  deferred to a later frame must not hide content the UI tests look for (they
  use few tasks, so keep any limit above that).
- **Don't trade correctness for speed.** Run `npm test` and `npm run build` after
  each step, take a screenshot after layout changes (e.g. scroll down a long
  board), and commit each improvement separately with its measured effect in the
  message.

## 7. Report

Tell the user:

- the interaction measured, the data (number of tasks and lists), the platform
  (Obsidian version, Linux under Xvfb) and the window size;
- the medians before and after each step, next to the fast reference build;
- what wasn't measured (macOS, mobile, other boards) and what was only checked in
  jsdom.

## 8. Clean up

Stop only the Obsidian process you started, remove the worktrees you added
(`git worktree remove /tmp/obs/v2src`), and keep the vault, builds, profiles and
scripts out of the repository.
