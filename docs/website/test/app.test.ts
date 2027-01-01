/// <reference path="../../../packages/obsidian-browser/src/vault/browserFiles.d.ts" />
// The built web app at /app/ (docs/website/dist, so build first) in a browser, on a copy of the example vault. The browser's
// folder dialog can't be used in a test, so it gives a folder of the browser's own file system. What is different on a real
// disk is checked by packages/obsidian-browser/test/browser/realFolder.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as playwright from "playwright-core";
import type { Browser, BrowserContext, BrowserContextOptions, Page } from "playwright-core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { today } from "@quiet-tasks/utilities/dates";
import manifest from "../../../manifest.json";

vi.setConfig({ testTimeout: 60_000 });

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const EXAMPLE = fileURLToPath(new URL("../example-vault", import.meta.url));
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const name = (process.env.BROWSER || "chromium") as "chromium" | "firefox" | "webkit";
const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium"].find((path) => path && existsSync(path));

type Files = Record<string, string>;
const DATA = ".obsidian/plugins/quiet-tasks/data.json";
const MANIFEST = ".obsidian/plugins/quiet-tasks/manifest.json";
const LIST = "Projects/Tasks/Test.md";

/** The example vault, and a list of its own for the tests. Overdue tasks stay where they are */
function vault(changes: Record<string, string | null> = {}): Files {
  const files: Files = {};
  for (const entry of readdirSync(EXAMPLE, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    if (entry.isFile() && /\.(md|json)$/.test(path)) files[path.slice(EXAMPLE.length + 1).replaceAll("\\", "/")] = readFileSync(path, "utf8");
  }
  files[DATA] = JSON.stringify({ ...JSON.parse(files[DATA]), autoPostpone: false }, null, 2);
  files[MANIFEST] = JSON.stringify(manifest);
  files[LIST] = `# Test\n\n- [ ] First 📅 ${today()}\n- [ ] Second 📅 ${today()}\n`;
  for (const [path, text] of Object.entries(changes)) {
    if (text === null) delete files[path];
    else files[path] = text;
  }
  return files;
}

let server: Server;
let browser: Browser;
let site: string;
let context: BrowserContext;
let errors: string[];
let requests: string[];

beforeAll(async () => {
  if (!existsSync(join(DIST, "app/index.html"))) throw new Error("Build the site first: pnpm -C docs/website build");
  server = createServer((request, response) => {
    let file = join(DIST, new URL(request.url!, "http://localhost").pathname);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return void response.writeHead(404).end();
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  site = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  browser = await playwright[name].launch(name !== "chromium" ? {} : executablePath ? { executablePath } : { channel: "chrome" });
}, 60_000);
afterAll(async () => {
  await browser?.close();
  server?.close();
});
afterEach(() => context.close());

async function openTab(path = "/app/"): Promise<Page> {
  const page = await context.newPage();
  page.setDefaultTimeout(Number(process.env.WAIT) || 15_000);
  page.on("pageerror", (e) => errors.push(e.stack ?? e.message));
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(site + path);
  return page;
}
async function open(options: BrowserContextOptions = {}, prepare?: () => void): Promise<Page> {
  [errors, requests] = [[], []];
  context = await browser.newContext({ viewport: { width: 1200, height: 750 }, ...options });
  if (prepare) await context.addInitScript(prepare);
  return openTab();
}

/** Stands for the other programs on the computer: a tab of its own that changes the same files */
class Disk {
  private constructor(private page: Page) {}
  static async with(files: Files, folder = "My vault"): Promise<Disk> {
    const page = await openTab("/404.html");
    const disk = new Disk(page);
    await page.evaluate((folder) => {
      const root = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(folder, { create: true });
      const at = async (path: string, create = false) => {
        const names = path.split("/");
        const file = names.pop()!;
        let dir = await root();
        for (const name of names) dir = await dir.getDirectoryHandle(name, { create });
        return { dir, file };
      };
      const walk = async (dir: FileSystemDirectoryHandle, place: string, found: Record<string, string>) => {
        for await (const handle of (dir as unknown as { values(): AsyncIterable<FileSystemHandle> }).values()) {
          if (handle.kind === "directory") await walk(handle as FileSystemDirectoryHandle, `${place}${handle.name}/`, found);
          else found[place + handle.name] = await new Response(await (handle as FileSystemFileHandle).getFile()).text();
        }
        return found;
      };
      Object.assign(window, {
        async put(files: Record<string, string>) {
          for (const [path, text] of Object.entries(files)) {
            const { dir, file } = await at(path, true);
            const writer = await (await dir.getFileHandle(file, { create: true })).createWritable();
            await writer.write(text);
            await writer.close();
          }
        },
        all: async () => walk(await root(), "", {}),
        async drop(path: string) {
          const { dir, file } = await at(path);
          await dir.removeEntry(file, { recursive: true });
        },
        async dropAll() {
          await (await navigator.storage.getDirectory()).removeEntry(folder, { recursive: true });
        },
      });
    }, folder);
    await disk.put(files);
    return disk;
  }
  put = (files: Files) => this.page.evaluate((f) => (window as any).put(f), files);
  drop = (path: string) => this.page.evaluate((p) => (window as any).drop(p), path);
  dropAll = () => this.page.evaluate(() => (window as any).dropAll());
  /** The files with their text; a byte order mark is not part of it */
  all = async (): Promise<Files> => {
    for (let tries = 1; ; tries++) {
      try {
        return await this.page.evaluate(() => (window as any).all());
      } catch (e) {
        // The app exchanged a file while they were read
        if (!String(e).includes("NotFoundError") || tries >= 5) throw e;
      }
    }
  };
  text = async (path: string): Promise<string | undefined> => (await this.all())[path];
}

/** In every page: the dialog for a folder gives this one */
function pickVault() {
  const picked = localStorage.getItem("test-folder") ?? "My vault";
  Object.assign(window, { showDirectoryPicker: async () => (await navigator.storage.getDirectory()).getDirectoryHandle(picked) });
}

const button = (page: Page, text: string | RegExp) => page.getByRole("button", { name: text, exact: typeof text === "string" });
const task = (page: Page, title: string) => page.locator(".qx-task", { hasText: title }).first();
const message = (page: Page) => page.locator("#app-message").innerText();

async function choose(page: Page) {
  await button(page, "Choose a vault…").click();
  await button(page, "Obsidian is closed").click();
}
async function openVault(files: Files, { notes = false } = {}): Promise<{ page: Page; disk: Disk }> {
  const page = await open({}, pickVault);
  const disk = await Disk.with(files);
  await choose(page);
  if (notes) await button(page, "Open vault").click();
  await page.locator("#app-progress").waitFor({ state: "hidden" });
  await showList(page);
  return { page, disk };
}
/** The section with the list of the tests */
async function showList(page: Page) {
  await page.locator(".qx-rail").getByText("Test", { exact: true }).first().click();
  await task(page, "First").waitFor();
}
const complete = (page: Page, title: string) => task(page, title).locator(".qx-circle").click();
async function eventually(check: () => Promise<unknown>) {
  await vi.waitFor(check, { timeout: 10_000, interval: 100 });
}
/** Longer than anything the app would still do by itself */
const settle = (page: Page) => page.waitForTimeout(1500);
/** The lines that are different */
const changedLines = (before: string, after: string) => {
  const [a, b] = [before.split("\n"), after.split("\n")];
  expect(b.length).toBe(a.length);
  return b.filter((line, i) => line !== a[i]);
};
/** The files that were added, removed or changed */
const differences = (before: Files, after: Files) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]).sort();
function expectQuiet() {
  expect(errors).toEqual([]);
  expect(requests.filter((url) => /^(https?|wss?):/.test(url) && !url.startsWith(`${site}/`))).toEqual([]);
}

// @tg: [[decisions#Web app only in desktop browsers with folder access]]
describe(`the web app in a browser without access to folders (${name})`, () => {
  it("says so and leads to the demo and the installation", async () => {
    const page = await open({}, () => void delete (window as { showDirectoryPicker?: unknown }).showDirectoryPicker);
    await page.getByRole("heading", { name: "This browser can't open a vault" }).waitFor();
    expect(await page.locator("#app-choose").isVisible()).toBe(false);
    expect(await page.getByRole("link", { name: "Try the demo" }).getAttribute("href")).toBe("/demo/");
    expect(await page.getByRole("link", { name: "Install in Obsidian" }).getAttribute("href")).toBe("/#install");
    expectQuiet();
  });
  it("is kept out of search engines", () => {
    expect(readFileSync(join(DIST, "app/index.html"), "utf8")).toContain('<meta name="robots" content="noindex"');
    expect(readFileSync(join(DIST, "sitemap-0.xml"), "utf8")).not.toContain("/app/");
  });
});

// @tg: [[testing#Web app on a folder]]
describe.runIf(name === "chromium")("the web app on a vault", () => {
  it("is not for phones", async () => {
    const page = await open({ userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36" });
    await page.getByRole("heading", { name: "This browser can't open a vault" }).waitFor();
  });

  it("changes nothing by opening a vault, and one line by completing a task", async () => {
    const files = vault();
    const page = await open({}, pickVault);
    const disk = await Disk.with(files);
    await choose(page);
    await page.locator(".qx-rail").waitFor();
    await settle(page);
    expect(differences(files, await disk.all())).toEqual([]);

    await showList(page);
    await complete(page, "First");
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] First"));
    await settle(page);
    const after = await disk.all();
    const [line, ...others] = changedLines(files[LIST], after[LIST]);
    expect(line).toBe(`- [x] First 📅 ${today()} ✅ ${today()}`);
    expect(others).toEqual([]);
    // Besides it the plugin writes only its own files: the settings with their backup, and its log
    const isOwn = (path: string) => path.startsWith(".obsidian/plugins/quiet-tasks/");
    expect(differences(files, after).filter((path) => !isOwn(path))).toEqual([LIST]);
    expectQuiet();
  });

  it("does not touch the vault before the user says that Obsidian is closed", async () => {
    const page = await open({}, pickVault);
    const files = vault();
    const disk = await Disk.with(files);
    await button(page, "Choose a vault…").click();
    await page.getByRole("heading", { name: "Is Obsidian closed?" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#app-confirm").waitFor({ state: "hidden" });
    expect(await page.locator(".qx-task").count()).toBe(0);
    expect(differences(files, await disk.all())).toEqual([]);
  });

  it("keeps line endings, a byte order mark and unknown properties", async () => {
    const text = `\uFEFF---\r\nmine: [a, b]\r\nother:   "x"\r\n---\r\n# Test\r\n\r\n- [ ] First 📅 ${today()}\r\n- [ ] Second 📅 ${today()}`;
    const { page, disk } = await openVault(vault({ [LIST]: text }));
    await complete(page, "First");
    await eventually(async () => expect(await disk.text(LIST)).toContain("[x]"));
    expect(await disk.text(LIST)).toBe(text.slice(1).replace("- [ ] First", "- [x] First").replace(`First 📅 ${today()}`, `First 📅 ${today()} ✅ ${today()}`));
  });

  it("shows what other programs change, and does not write or undo over it", async () => {
    const files = vault();
    const { page, disk } = await openVault(files);
    await complete(page, "Second");
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] Second"));

    const theirs = files[LIST] + `- [ ] From elsewhere 📅 ${today()}\n`;
    await disk.put({ [LIST]: theirs });
    await task(page, "From elsewhere").waitFor();
    // Undoing would bring back the text from before
    await page.keyboard.press("Control+z");
    await settle(page);
    expect(await disk.text(LIST)).toBe(theirs);
    await complete(page, "First");
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] First"));
    expect(await disk.text(LIST)).toContain("From elsewhere");
  });

  it("leaves a file alone that changed right before it is saved", async () => {
    const files = vault();
    const { page, disk } = await openVault(files);
    // The change comes with no notice of it
    await page.evaluate(() => {
      const { getFile } = FileSystemFileHandle.prototype;
      FileSystemFileHandle.prototype.getFile = async function () {
        const file = await getFile.call(this);
        if (this.name !== "Test.md") return file;
        return new File(["# Test\n\n- [ ] First, by another program\n"], this.name, { lastModified: file.lastModified + 5000 });
      };
    });
    await complete(page, "Second");
    await page.locator(".notice", { hasText: "was changed outside Quiet Tasks" }).waitFor();
    expect(await disk.text(LIST)).toBe(files[LIST]);
    await task(page, "First, by another program").waitFor();
  });

  // @tg: [[decisions#Outside changes end the undo steps of a file]]
  it("says that a step can't be undone anymore if its file changed right before", async () => {
    const { page, disk } = await openVault(vault());
    await complete(page, "First");
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] First"));
    await settle(page);
    const before = await disk.text(LIST);
    // The change comes with no notice of it
    await page.evaluate(() => {
      const { getFile } = FileSystemFileHandle.prototype;
      FileSystemFileHandle.prototype.getFile = async function () {
        const file = await getFile.call(this);
        if (this.name !== "Test.md") return file;
        return new File(["# Test\n\n- [ ] First, by another program\n"], this.name, { lastModified: file.lastModified + 5000 });
      };
    });
    await page.keyboard.press("Control+z");
    await page.locator(".notice", { hasText: "Can't undo anymore: complete \"First\"" }).waitFor();
    expect(await page.locator(".notice", { hasText: "try again" }).count()).toBe(0);
    expect(await disk.text(LIST)).toBe(before);
  });

  it("opens a vault again after a reload, and forgets it", async () => {
    const { page } = await openVault(vault());
    await page.reload();
    expect(await page.locator(".qx-task").count()).toBe(0);
    await button(page, "Open My vault").click();
    await button(page, "Obsidian is closed").click();
    await showList(page);
    await button(page, "Close vault").click();
    await button(page, "Forget My vault").click();
    await page.locator("#app-known").waitFor({ state: "hidden" });
    await page.reload();
    await button(page, "Choose a vault…").waitFor();
    expect(await page.locator("#app-known").isVisible()).toBe(false);
    expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("quiet-tasks-app")))).toEqual([]);
  });

  it("opens a vault in one tab only", async () => {
    await openVault(vault());
    const second = await openTab();
    await choose(second);
    await second.getByRole("heading", { name: "Already open in another tab" }).waitFor();
    expect(await second.locator(".qx-task").count()).toBe(0);
  });

  it("refuses a folder that is no vault, and writes nothing into it", async () => {
    const page = await open({}, pickVault);
    const files = { "Notes/A.md": "- [ ] A task\n" };
    const disk = await Disk.with(files);
    await button(page, "Choose a vault…").click();
    await eventually(async () => expect(await message(page)).toContain("is not an Obsidian vault"));
    expect(differences(files, await disk.all())).toEqual([]);
    expect(await page.locator("#app-known").isVisible()).toBe(false);
  });

  it("explains a refused permission", async () => {
    const page = await open({}, pickVault);
    const files = vault();
    const disk = await Disk.with(files);
    await page.evaluate(() => {
      FileSystemHandle.prototype.queryPermission = async () => "prompt";
      FileSystemHandle.prototype.requestPermission = async () => "denied";
    });
    await choose(page);
    await eventually(async () => expect(await message(page)).toContain("The browser may not change files in “My vault”"));
    expect(await button(page, "Choose a vault…").isEnabled()).toBe(true);
    expect(differences(files, await disk.all())).toEqual([]);
  });

  it("goes on after the permission was withdrawn", async () => {
    const files = vault();
    const { page, disk } = await openVault(files);
    await page.evaluate(() => {
      let allowed: PermissionState = "prompt";
      FileSystemHandle.prototype.queryPermission = async () => allowed;
      FileSystemHandle.prototype.requestPermission = async () => (allowed = "granted");
      const { getFile } = FileSystemFileHandle.prototype;
      FileSystemFileHandle.prototype.getFile = function () {
        return allowed === "granted" ? getFile.call(this) : Promise.reject(new DOMException("", "NotAllowedError"));
      };
    });
    await task(page, "First").locator(".qx-circle").dispatchEvent("click");
    await page.getByRole("heading", { name: "The vault can't be reached" }).waitFor();
    // Not even with Escape: nothing could be shown or saved
    await page.keyboard.press("Escape");
    expect(await page.locator("#app-lost").isVisible()).toBe(true);
    expect(await disk.text(LIST)).toBe(files[LIST]);
    await button(page, "Allow again").click();
    await page.locator("#app-lost").waitFor({ state: "hidden" });
    // The list could not be read meanwhile, so another section may be shown
    await showList(page);
    await complete(page, "First");
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] First"));
  });

  it("does not show an empty vault when the folder is gone, and goes on when it is back", async () => {
    const files = vault();
    const { page, disk } = await openVault(files);
    await disk.dropAll();
    await page.getByRole("heading", { name: "The vault can't be reached" }).waitFor({ timeout: 20_000 });
    expect(await page.locator("#app-lost-text").innerText()).toContain("was moved, renamed or deleted");
    await button(page, "Try again").click();
    await eventually(async () => expect(await page.locator("#app-lost-text").innerText()).toContain("still does not work"));
    expect(await task(page, "First").count()).toBe(1);
    await disk.put(files);
    await button(page, "Try again").click();
    await page.locator("#app-lost").waitFor({ state: "hidden" });
    await task(page, "First").waitFor();
  });

  it("asks when Obsidian seems to run", async () => {
    const { page, disk } = await openVault(vault({ ".obsidian/workspace.json": "{}" }), { notes: true });
    await disk.put({ ".obsidian/workspace.json": '{ "main": {} }' });
    await page.getByRole("heading", { name: "Is Obsidian open?" }).waitFor();
    await button(page, "Close vault here").click();
    await button(page, "Open My vault").waitFor();
  });

  it("saves only the settings that changed, and keeps what it does not know", async () => {
    const own = { ...JSON.parse(vault()[DATA]), fromTheFuture: { a: 1 }, showDayComplete: "unusual" };
    const { page, disk } = await openVault(vault({ [DATA]: JSON.stringify(own, null, 2) }));
    // Another program changes a setting, and then the user another one
    await disk.put({ [DATA]: JSON.stringify({ ...own, dailyGoal: 7 }, null, 2) });
    await settle(page);
    await page.getByRole("button", { name: "Priority first" }).click();
    await settle(page);
    const saved = JSON.parse((await disk.text(DATA))!);
    expect(saved).not.toEqual({ ...own, dailyGoal: 7 });
    expect(saved).toMatchObject({ fromTheFuture: { a: 1 }, showDayComplete: "unusual", dailyGoal: 7, fieldNames: own.fieldNames });
    expect(Object.keys(own).filter((key) => !(key in saved))).toEqual([]);
  });

  it("makes settings in a vault without them with the first change, not by opening it", async () => {
    const files = vault({ [DATA]: null, [MANIFEST]: null });
    const page = await open({}, pickVault);
    const disk = await Disk.with(files);
    await choose(page);
    await page.locator("#app-warnings", { hasText: "no settings of Quiet Tasks" }).waitFor();
    await button(page, "Open vault").click();
    await page.locator(".qx-rail").waitFor();
    await settle(page);
    expect(differences(files, await disk.all())).toEqual([]);
    await showList(page);
    await complete(page, "First");
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] First"));
    expect(JSON.parse((await disk.text(DATA))!)).toMatchObject({ folder: "Projects/Tasks", dayEmoji: "📅" });
    expect(JSON.parse((await disk.text(DATA))!).fieldNames).toBeTruthy();
  });

  it("only shows a vault whose plugin is much newer, or writes tasks in an unknown way", async () => {
    const newer = `${Number(manifest.version.split(".")[0]) + 1}.0.0`;
    const files = vault({ [MANIFEST]: JSON.stringify({ ...manifest, version: newer }) });
    const { page, disk } = await openVault(files, { notes: true });
    expect(await page.locator("#app-note").innerText()).toBe("My vault: read-only");
    await complete(page, "First");
    await page.locator(".notice").first().waitFor();
    await settle(page);
    expect(differences(files, await disk.all())).toEqual([]);
    expect(errors).toEqual([]);

    const settings = { ...JSON.parse(vault()[DATA]), dayEmoji: "🗓️" };
    await disk.put({ [MANIFEST]: JSON.stringify(manifest), [DATA]: JSON.stringify(settings) });
    await page.reload();
    await button(page, "Open My vault").click();
    await button(page, "Obsidian is closed").click();
    await page.locator("#app-warnings", { hasText: "doesn't know" }).waitFor();
  });

  it("leaves lost settings with a backup to Obsidian", async () => {
    const files = vault({ [DATA]: null, [`${DATA}.backup1`]: "{\"folder\": \"Projects/Tasks\"}" });
    const page = await open({}, pickVault);
    const disk = await Disk.with(files);
    await choose(page);
    await eventually(async () => expect(await message(page)).toContain("there is a backup of them"));
    expect(differences(files, await disk.all())).toEqual([]);
  });

  it("keeps deleted lists in the vault's trash", async () => {
    const files = vault();
    const { page, disk } = await openVault(files);
    await page.locator(".qx-rail").getByText("Test", { exact: true }).first().click({ button: "right" });
    await page.locator(".menu").getByText(/Delete/).first().click();
    await page.locator(".modal").getByRole("button", { name: /Delete/ }).first().click();
    await eventually(async () => expect(await disk.text(LIST)).toBeUndefined());
    expect(await disk.text(".trash/Test.md")).toBe(files[LIST]);
  });

  it("saves what is typed when the page closes, and asks while it saves", async () => {
    const { page, disk } = await openVault(vault());
    const slow = () => {
      const { createWritable } = FileSystemFileHandle.prototype;
      FileSystemFileHandle.prototype.createWritable = async function (options) {
        await new Promise((r) => setTimeout(r, 1500));
        return createWritable.call(this, options);
      };
    };
    await page.evaluate(slow);
    await complete(page, "First");
    let asked = 0;
    page.on("dialog", (dialog) => {
      asked++;
      void dialog.dismiss();
    });
    await page.close({ runBeforeUnload: true });
    await eventually(async () => expect(asked).toBe(1));
    await eventually(async () => expect(await disk.text(LIST)).toContain("- [x] First"));
    await settle(page);
    await page.close({ runBeforeUnload: true });
    await eventually(async () => expect(page.isClosed()).toBe(true));
  });
});
