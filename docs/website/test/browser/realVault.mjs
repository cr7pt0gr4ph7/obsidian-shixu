// The built web app on a real folder: a copy of the example vault with many generated notes and tasks, made by this script.
//   LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1280x900x24" node test/browser/realVault.mjs [notes] [tasks]
// Checks what opening it, one completed task, and a change by another program do to the files, and measures how long opening
// takes. Not part of the test run: Chrome gives access to a real folder only after a click in its own dialog, which xdotool
// does here, on Linux with X11. Never point it at a vault of yours: it makes and deletes its own folder
import { execFileSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const [notes = 10_000, tasks = 10_000] = process.argv.slice(2).map(Number);
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const DIST = at("../../dist");
const DATA = ".obsidian/plugins/quiet-tasks/data.json";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const day = (add) => new Date(Date.now() + add * 86_400_000).toLocaleDateString("sv");

const top = mkdtempSync(join(tmpdir(), "quiet-tasks-vault-"));
const root = join(top, "Copy of a vault");
cpSync(at("../../example-vault"), root, { recursive: true });
writeFileSync(join(root, DATA), JSON.stringify({ ...JSON.parse(readFileSync(join(root, DATA), "utf8")), autoPostpone: false }, null, 2));
writeFileSync(join(root, ".obsidian/plugins/quiet-tasks/manifest.json"), readFileSync(at("../../../../manifest.json")));
for (let i = 0; i < notes; i++) {
  if (i % 200 === 0) mkdirSync(join(root, `Notes/${i / 200}`), { recursive: true });
  writeFileSync(join(root, `Notes/${Math.floor(i / 200)}/Note ${i}.md`), `---\ntags: [n${i % 50}]\n---\n# Note ${i}\n\nSee [[Note ${(i * 7) % notes}]].\n\n${"Some text of a note. ".repeat(40)}\n`);
}
const LISTS = 25;
for (let l = 0; l < LISTS && tasks; l++) {
  const lines = Array.from({ length: tasks / LISTS }, (_, i) => `- [${i % 3 ? " " : "x"}] Task ${l}-${i} #n${i % 9} 📅 ${day((i % 120) - 10)}`);
  writeFileSync(join(root, `Projects/Tasks/Many ${l}.md`), `# Many ${l}\n\n${lines.join("\n")}\n`);
}
const LIST = join(root, "Projects/Tasks/Real.md");
const before = `# Real\r\n\r\n- [ ] First 📅 ${day(0)}\r\n- [ ] Second 📅 ${day(0)}`;
writeFileSync(LIST, before);
const files = () => new Map(readdirSync(root, { recursive: true }).filter((p) => statSync(join(root, p)).isFile()).map((p) => [p, readFileSync(join(root, p), "latin1")]));
const changed = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((p) => a.get(p) !== b.get(p)).sort();

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const server = createServer((q, r) => {
  let file = join(DIST, new URL(q.url, "http://localhost").pathname);
  if (file.endsWith("/")) file += "index.html";
  if (!existsSync(file)) return r.writeHead(404).end();
  r.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium"].find((p) => p && existsSync(p));
const browser = await chromium.launch({ headless: false, ...(executablePath ? { executablePath } : { channel: "chrome" }) });
const page = await browser.newPage({ viewport: { width: 1200, height: 700 } });
page.setDefaultTimeout(30_000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/app/`);

let failed = 0;
const check = (name, isRight, found = "") => {
  if (!isRight) failed++;
  console.log(isRight ? "ok    " : "FAILED", name, isRight ? "" : found);
};
try {
  // The folder dialog is the system's own, so the folder is dropped on the page instead; the button then gives that one
  await page.evaluate(() => {
    document.ondragover = (e) => e.preventDefault();
    document.ondrop = async (e) => {
      e.preventDefault();
      globalThis.dropped = await e.dataTransfer.items[0].getAsFileSystemHandle();
    };
    globalThis.showDirectoryPicker = async () => globalThis.dropped;
    globalThis.longest = 0;
    new PerformanceObserver((list) => list.getEntries().forEach((e) => (globalThis.longest = Math.max(longest, e.duration)))).observe({ type: "longtask" });
  });
  const cdp = await page.context().newCDPSession(page);
  for (const type of ["dragEnter", "dragOver", "drop"]) await cdp.send("Input.dispatchDragEvent", { type, x: 50, y: 300, data: { items: [], files: [root], dragOperationsMask: 1 } });
  await page.waitForFunction(() => globalThis.dropped);

  const atStart = files();
  await page.click("#app-choose");
  await page.click('#app-confirm button[value="open"]');
  await sleep(1000);
  execFileSync("xdotool", ["key", "Tab", "key", "Return"]);
  let start = Date.now();
  await page.locator("#app-progress").waitFor({ state: "visible" });
  console.log("       progress shown after", Date.now() - start, "ms");
  await page.locator("#app-progress").waitFor({ state: "hidden" });
  await page.locator(".qx-task").first().waitFor();
  console.log(`       ${notes} notes and ${tasks} tasks: open after ${Date.now() - start} ms, longest freeze ${Math.round(await page.evaluate(() => longest))} ms`);
  await sleep(2000);
  check("opening changes nothing", !changed(atStart, files()).length, changed(atStart, files()));

  await page.locator(".qx-rail").getByText("Real", { exact: true }).first().click();
  const task = (title) => page.locator(".qx-task", { hasText: title }).first();
  await task("First").waitFor();
  await page.evaluate(() => (globalThis.longest = 0));
  start = Date.now();
  await task("First").locator(".qx-circle").click();
  const isDone = () => readFileSync(LIST, "utf8").includes("- [x] First");
  while (!isDone() && Date.now() - start < 10_000) await sleep(10);
  console.log("       a completed task is in the file after", Date.now() - start, "ms, longest freeze", Math.round(await page.evaluate(() => longest)), "ms");
  await sleep(1500);
  const expected = before.replace("- [ ] First", "- [x] First").replace(`First 📅 ${day(0)}`, `First 📅 ${day(0)} ✅ ${day(0)}`);
  check("completing a task changes only its line", readFileSync(LIST, "utf8") === expected, readFileSync(LIST, "utf8"));
  const others = changed(atStart, files()).filter((p) => join(root, p) !== LIST);
  check("besides it only the plugin's own files", others.every((p) => p.startsWith(".obsidian/plugins/quiet-tasks/")), others);
  console.log("       its own files:", others.map((p) => p.split("/").pop()).join(", "));

  start = Date.now();
  appendFileSync(LIST, `\r\n- [ ] From elsewhere 📅 ${day(0)}`);
  await task("From elsewhere").waitFor();
  console.log("       a change by another program is shown after", Date.now() - start, "ms");
  await task("Second").locator(".qx-circle").click();
  await sleep(1500);
  const after = readFileSync(LIST, "utf8");
  check("both changes are in the file", after.includes("[x] Second") && after.includes("From elsewhere"), after);

  renameSync(root, `${root} away`);
  await page.locator("#app-lost[open]").waitFor();
  check("a folder that is gone is not an empty vault", (await page.locator("#app-lost-text").innerText()).includes("moved, renamed or deleted"));
  renameSync(`${root} away`, root);
  await page.click("#app-lost-again");
  await page.locator("#app-lost").waitFor({ state: "hidden" });
  await page.locator(".qx-rail").getByText("Real", { exact: true }).first().click();
  await task("From elsewhere").waitFor();
  check("and it goes on when it is back", readFileSync(LIST, "utf8") === after);
  check("no errors", !errors.length, errors);
} catch (e) {
  failed++;
  console.log("FAILED", e.message);
  await page.screenshot({ path: join(tmpdir(), "realVault.png") }).catch(() => {});
}
await browser.close();
server.close();
rmSync(top, { recursive: true });
console.log(failed ? `${failed} failed` : "All passed");
process.exit(failed ? 1 : 0);
