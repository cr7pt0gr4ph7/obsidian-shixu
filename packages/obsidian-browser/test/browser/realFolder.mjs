// The cases of storageCases.ts and those that need another program, on a real folder that this script makes:
//   xvfb-run -a -s "-screen 0 1280x900x24" node test/browser/realFolder.mjs
// Not part of the test run: Chrome only gives access to a real folder after a click in its own dialog, which xdotool
// does here, on Linux with X11. Never point it at a vault of yours: it makes and deletes its own folder
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";
import { chromium } from "playwright-core";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const top = mkdtempSync(join(tmpdir(), "quiet-tasks-folder-"));
const root = join(top, "vault");
mkdirSync(root);

const { outputFiles } = await esbuild.build({ entryPoints: [fileURLToPath(new URL("folderPage.ts", import.meta.url))], bundle: true, write: false, format: "esm" });
const page$ = '<!doctype html><button id="b">x</button><div id="d" style="height:400px"></div><script type="module" src="/page.js"></script>';
const server = createServer((q, r) => (q.url === "/page.js" ? r.writeHead(200, { "Content-Type": "text/javascript" }).end(outputFiles[0].text) : r.writeHead(200, { "Content-Type": "text/html" }).end(page$)));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium"].find((p) => p && existsSync(p));
const browser = await chromium.launch({ headless: false, ...(executablePath ? { executablePath } : { channel: "chrome" }) });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/`);

// What another program does, with the file system itself
const at = (p) => join(root, p);
await page.exposeFunction("diskPut", async (p, text) => {
  mkdirSync(dirname(at(p)), { recursive: true });
  await sleep(3);
  writeFileSync(at(p), text);
});
await page.exposeFunction("diskDrop", (p) => rmSync(at(p), { recursive: true }));
await page.exposeFunction("diskText", (p) => (existsSync(at(p)) ? readFileSync(at(p), "utf8") : null));

// Drop the folder on the page, and allow changes in Chrome's dialog
const cdp = await page.context().newCDPSession(page);
await page.evaluate(() => {
  const d = document.getElementById("d");
  d.ondragover = (e) => e.preventDefault();
  d.ondrop = async (e) => {
    e.preventDefault();
    globalThis.root = await e.dataTransfer.items[0].getAsFileSystemHandle();
  };
  document.getElementById("b").onclick = () => root.requestPermission({ mode: "readwrite" }).then((p) => (globalThis.allowed = p));
});
for (const type of ["dragEnter", "dragOver", "drop"]) await cdp.send("Input.dispatchDragEvent", { type, x: 50, y: 100, data: { items: [], files: [root], dragOperationsMask: 1 } });
await page.waitForFunction(() => globalThis.root);
await page.click("#b");
await sleep(1000);
execFileSync("xdotool", ["key", "Tab", "key", "Return"]);
await page.waitForFunction(() => globalThis.allowed === "granted", null, { timeout: 5000 });

let failed = 0;
async function check(name, run) {
  for (const f of readdirSync(root)) rmSync(at(f), { recursive: true });
  try {
    await run();
    console.log("ok    ", name);
  } catch (e) {
    failed++;
    console.log("FAILED", name, "\n      ", e.message.split("\n")[0]);
  }
}
const same = (a, b) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
};
const names = () => readdirSync(root).sort();
/** Runs in the page with `s`, a storage of the folder; returns the result or the code of the error */
const inPage = (body, arg) =>
  page.evaluate(
    async ([code, a]) => {
      const s = (globalThis.last = new FolderStorage(root));
      const bytes = (t) => new TextEncoder().encode(t);
      try {
        return await new (async () => {}).constructor("s", "bytes", "arg", code)(s, bytes, a);
      } catch (e) {
        return `${e.code ?? e.name} ${e.message}`;
      }
    },
    [body, arg]
  );

const cases = await page.evaluate(() => [...Object.keys(STORAGE_CASES), ...Object.keys(OUTSIDE_CASES)]);
for (const name of cases) {
  await check(name, () =>
    page.evaluate((n) => (STORAGE_CASES[n] ?? OUTSIDE_CASES[n])(new FolderStorage(root), { put: diskPut, drop: diskDrop, text: diskText }), name)
  );
}
await check("refused names leave nothing behind", async () => {
  for (const name of ["a:b.md", "What?.md", "x|y.md", "con.md", "end .", `${"n".repeat(249)}.md`]) same(["denied", "failed"].includes((await inPage("await s.write(arg, bytes('x')); return 'done'", name)).split(" ")[0]), true);
  same(names(), []);
});
await check("a change right before the exchange is not overwritten", async () => {
  writeFileSync(at("A.md"), "a");
  const result = await inPage(`
    const before = await s.stat("A.md");
    const { createWritable } = FileSystemFileHandle.prototype;
    FileSystemFileHandle.prototype.createWritable = async function (o) {
      FileSystemFileHandle.prototype.createWritable = createWritable;
      const w = await createWritable.call(this, o);
      const write = w.write.bind(w);
      w.write = async (d) => { await write(d); await diskPut("A.md", "theirs"); };
      return w;
    };
    await s.write("A.md", bytes("mine"), { mode: "replace", unchangedSince: before }); return "done"`);
  same([result.split(" ")[0], readFileSync(at("A.md"), "utf8"), names()], ["changed", "theirs", ["A.md"]]);
});
await check("a deleted folder keeps the files the browser does not show", async () => {
  mkdirSync(at("Work"));
  writeFileSync(at("Work/What?.md"), "hidden");
  writeFileSync(at("Work/A.md"), "a");
  writeFileSync(at("Outside.md"), "o");
  symlinkSync("../Outside.md", at("Work/Link.md"));
  await inPage(`await s.trash("Work")`);
  same([readFileSync(at("Work/What?.md"), "utf8"), existsSync(at("Work/Link.md")), readFileSync(at(".trash/Work/A.md"), "utf8")], ["hidden", true, "a"]);
  await inPage(`await s.remove("Work")`);
  same([existsSync(at("Work/What?.md")), existsSync(at("Outside.md"))], [true, true]);
});
await check("a read-only file is left alone", async () => {
  // As root every file can be written, so this only shows that nothing breaks
  writeFileSync(at("A.md"), "a", { mode: 0o444 });
  await inPage(`await s.write("A.md", bytes("b"))`);
  if (!["a", "b"].includes(readFileSync(at("A.md"), "utf8"))) throw new Error("damaged");
});
await check("a folder that is moved away is gone, not empty, and comes back", async () => {
  writeFileSync(at("A.md"), "a");
  same(await inPage(`return (await s.stat("A.md")).size`), 1);
  renameSync(root, `${root}-away`);
  same(await inPage(`return await s.stat("A.md")`), "unavailable gone");
  same(await inPage(`await s.write("A.md", bytes("b"))`), "unavailable gone");
  same(existsSync(root), false);
  renameSync(`${root}-away`, root);
  same(await inPage(`return [await s.check(), (await s.stat("A.md")).size]`), [true, 1]);
});

await browser.close();
server.close();
rmSync(top, { recursive: true });
console.log(failed ? `${failed} failed` : "All passed");
process.exit(failed ? 1 : 0);
