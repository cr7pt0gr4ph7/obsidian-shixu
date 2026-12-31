// The built demo (docs/website/dist, so build first) in a browser: it starts, works, keeps to itself, saves what
// a visitor changes, and resets and exports it. BROWSER=firefox or webkit runs it in that one, if Playwright has it installed
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import * as playwright from "playwright-core";
import type { Browser, BrowserContext, BrowserContextOptions, Page } from "playwright-core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 60_000 });

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".xml": "text/xml" };
const PHONE: BrowserContextOptions = { viewport: { width: 390, height: 750 }, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36" };

const name = (process.env.BROWSER || "chromium") as "chromium" | "firefox" | "webkit";
/** `CHROME_PATH`, the browser of Claude's cloud environments, or else the installed Google Chrome */
const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium"].find((path) => path && existsSync(path));

let server: Server;
let browser: Browser;
let site: string;
let context: BrowserContext;
let errors: string[];
let requests: string[];

beforeAll(async () => {
  if (!existsSync(join(DIST, "demo/index.html"))) throw new Error("Build the site first: pnpm -C docs/website build");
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

/** `prepare` changes the browser before the page is loaded */
async function open(path: string, options: BrowserContextOptions = {}, prepare?: () => void): Promise<Page> {
  [errors, requests] = [[], []];
  context = await browser.newContext({ viewport: { width: 1200, height: 750 }, ...options });
  if (prepare) await context.addInitScript(prepare);
  return openTab(path);
}
/** Another tab in the same browser */
async function openTab(path: string): Promise<Page> {
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => errors.push(e.stack ?? e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(site + path);
  return page;
}

const task = (page: Page, title: string) => page.locator(".qx-task", { hasText: title }).first();
const EXAMPLE = "Reply to Jonas about the contract";

const KEY = "quiet-tasks-demo/1";

async function openDemo(): Promise<Page> {
  const page = await open("/demo/");
  await task(page, EXAMPLE).waitFor();
  return page;
}
async function add(page: Page, title: string) {
  await page.getByText("Add task", { exact: true }).first().click();
  await page.keyboard.type(title);
  await page.keyboard.press("Enter");
  await task(page, title).waitFor();
  // Out of the field for the next task
  await page.keyboard.press("Escape");
}
const note = (page: Page) => page.locator("#demo-note").innerText();
const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent);

/** What the site has in the browser's storage. The page itself no longer sees it, as the demo replaces `localStorage` */
async function entries(): Promise<Record<string, string>> {
  const { origins } = await context.storageState();
  return Object.fromEntries(origins.flatMap(({ localStorage }) => localStorage.map(({ name, value }) => [name, value])));
}
async function saved(title: string) {
  await vi.waitFor(async () => expect((await entries())[KEY]).toContain(title), 5000);
}
async function exportFiles(page: Page): Promise<Record<string, string>> {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^quiet-tasks-demo-\d{4}-\d\d-\d\d\.zip$/);
  const files = unzipSync(readFileSync(await download.path()));
  return Object.fromEntries(Object.entries(files).map(([file, data]) => [file, strFromU8(data)]));
}

/** Nothing went wrong, and nothing left the site */
function expectQuiet() {
  expect(errors).toEqual([]);
  expect(requests.filter((url) => /^(https?|wss?):/.test(url) && !url.startsWith(`${site}/`))).toEqual([]);
}

// @tg: [[decisions#Demo of the plugin on the website]]
describe(`the demo in ${name}`, () => {
  it("keeps a change after a reload and in a new tab", async () => {
    const page = await openDemo();
    expect(await page.locator("#demo-state").count()).toBe(0);
    expect(await note(page)).toBe("Changes are kept in this browser.");
    await add(page, "Try the demo");
    await task(page, "Try the demo").locator(".qx-circle").click();
    await page.locator(".qx-task.is-done", { hasText: "Try the demo" }).first().waitFor();

    // At once, so that saving may not wait
    await page.reload();
    await page.locator(".qx-task.is-done", { hasText: "Try the demo" }).first().waitFor();
    expect(await task(page, EXAMPLE).count()).toBe(1);
    await page.close();
    const later = await openTab("/demo/");
    await later.locator(".qx-task.is-done", { hasText: "Try the demo" }).first().waitFor();

    // In one entry with the name and the version of the demo, and nothing else of the site
    const { cookies, origins } = await context.storageState();
    expect(cookies).toEqual([]);
    expect(origins.flatMap(({ localStorage }) => localStorage.map((item) => item.name))).toEqual([KEY]);
    expectQuiet();
  });

  it("leaves the example as it was on the first visit", async () => {
    const page = await open("/404.html");
    await page.clock.setFixedTime(new Date(2026, 5, 10, 9));
    await page.goto(`${site}/demo/`);
    await task(page, EXAMPLE).waitFor();
    expect(JSON.stringify(await entries())).toContain("2026-06-10");
    await page.clock.setFixedTime(new Date(2026, 5, 17, 9));
    await page.reload();
    await task(page, EXAMPLE).waitFor();
    expect(JSON.stringify(await entries())).toContain("2026-06-10");
    expectQuiet();
  });

  it("asks before it resets saved changes", async () => {
    const page = await openDemo();
    await add(page, "Try the demo");
    const dialog = page.getByRole("dialog", { name: "Reset the demo?" });
    const reset = page.locator(".demo-bar").getByRole("button", { name: "Reset" });

    await reset.click();
    expect(await dialog.innerText()).toMatch(/deletes all your changes to the demo in this browser[^]*Export/);
    expect(await focused(page)).toBe("Cancel");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await reset.click();
    // The key goes to the button and not to the app
    await page.keyboard.press("Enter");
    await dialog.waitFor({ state: "hidden" });
    expect(await task(page, "Try the demo").count()).toBe(1);

    await reset.click();
    await Promise.all([page.waitForEvent("load"), dialog.getByRole("button", { name: "Delete changes" }).click()]);
    await task(page, EXAMPLE).waitFor();
    expect(await page.getByText("Try the demo").count()).toBe(0);
    expectQuiet();
  });

  it("works in memory if the browser blocks its storage, and resets at once", async () => {
    const page = await open("/demo/", {}, () => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("Blocked", "SecurityError");
        },
      });
    });
    await task(page, EXAMPLE).waitFor();
    expect(await note(page)).toBe("Changes are gone after a reload.");
    await add(page, "Try the demo");
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Reset" }).click()]);
    await task(page, EXAMPLE).waitFor();
    expect(await page.getByText("Try the demo").count()).toBe(0);
    expectQuiet();
  });

  it("says when saving fails, keeps the last saved state and goes on when it works again", async () => {
    const page = await open("/demo/", {}, () => {
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = function (key, value) {
        if (document.documentElement.dataset.full) throw new DOMException("Full", "QuotaExceededError");
        setItem.call(this, key, value);
      };
    });
    await task(page, EXAMPLE).waitFor();
    await add(page, "Saved task");
    await saved("Saved task");
    await page.evaluate(() => void (document.documentElement.dataset.full = "1"));
    await add(page, "Lost task");
    await page.locator(".notice", { hasText: "can't save your latest changes" }).waitFor();
    expect(await note(page)).toBe("Your latest changes are not saved.");
    await page.reload();
    await task(page, "Saved task").waitFor();
    expect(await page.getByText("Lost task").count()).toBe(0);

    await page.evaluate(() => void (document.documentElement.dataset.full = "1"));
    await add(page, "Second task");
    await page.locator(".notice", { hasText: "can't save your latest changes" }).waitFor();
    await page.evaluate(() => delete document.documentElement.dataset.full);
    await add(page, "Third task");
    await saved("Third task");
    await saved("Second task");
    expect(await note(page)).toBe("Changes are kept in this browser.");
    expectQuiet();
  });

  it.each([
    ["damaged", KEY, '{"vault":[["/Projects'],
    ["of an unknown version", "quiet-tasks-demo/999", "{}"],
  ])("starts with a fresh example if the saved data is %s, and leaves the data alone", async (_, key, value) => {
    const page = await open("/404.html");
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [key, value]);
    await page.goto(`${site}/demo/`);
    await task(page, EXAMPLE).waitFor();
    expect(await note(page)).toBe("Changes are gone after a reload.");
    await page.locator(".notice", { hasText: "can't be opened" }).waitFor();
    await add(page, "Try the demo");
    await page.reload();
    await task(page, EXAMPLE).waitFor();
    expect(await entries()).toEqual({ [key]: value });

    await page.locator(".demo-bar").getByRole("button", { name: "Reset" }).click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Delete changes" }).click()]);
    await task(page, EXAMPLE).waitFor();
    expect(await note(page)).toBe("Changes are kept in this browser.");
    expect(Object.keys(await entries())).toEqual([KEY]);
  });

  it("does not let two tabs overwrite each other", async () => {
    const first = await openDemo();
    const second = await openTab("/demo/");
    await task(second, EXAMPLE).waitFor();
    // Only opening it changes nothing
    const dialog = first.getByRole("dialog", { name: "Changed in another tab" });
    expect(await dialog.isVisible()).toBe(false);
    await add(second, "From the second tab");
    await dialog.waitFor();
    await Promise.all([first.waitForEvent("load"), dialog.getByRole("button", { name: "Load latest state" }).click()]);
    await task(first, "From the second tab").waitFor();
    await add(first, "From the first tab");
    await second.getByRole("dialog", { name: "Changed in another tab" }).waitFor();
    await saved("From the first tab");
    await saved("From the second tab");
    expectQuiet();
  });

  it("exports the tasks as a ZIP file, whose script is loaded only then", async () => {
    const page = await openDemo();
    await page.waitForLoadState("networkidle");
    const zipRequests = () => requests.filter((url) => /\/zip-.*\.js/.test(url));
    expect(zipRequests()).toEqual([]);
    expect(await page.content()).not.toMatch(/zip-\w+\.js/);

    await add(page, "Grüße 你好 🌿");
    const files = await exportFiles(page);
    expect(zipRequests()).toHaveLength(1);
    const lists = Object.keys(files).filter((file) => file.startsWith("Projects/Tasks/"));
    expect(lists.sort()).toEqual(["Projects/Tasks/Home.md", "Projects/Tasks/Reading.md", "Projects/Tasks/Work.md"]);
    expect(Object.keys(files)).toContain("Projects/Goals/Read 12 books.md");
    expect(Object.values(files).join("\n")).toContain("Grüße 你好 🌿");
    expect(Object.keys(files).filter((file) => file.startsWith("."))).toEqual([]);
    expectQuiet();
  });

  it("says when the export can't be loaded, and can try again", async () => {
    const page = await openDemo();
    await context.route(/\/demo\/zip-/, (route) => route.abort());
    await page.getByRole("button", { name: "Export" }).click();
    await page.locator(".notice", { hasText: "The export did not work" }).waitFor();
    await context.unroute(/\/demo\/zip-/);
    expect(Object.keys(await exportFiles(page))).toContain("Projects/Tasks/Work.md");
  });

  it("shows every section and the settings without an error", async () => {
    const page = await open("/demo/");
    await task(page, EXAMPLE).waitFor();
    for (const section of ["All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for", "Memos", "My week", "My month", "Statistics", "Goals"]) {
      await page.locator(".qx-rail").getByText(section, { exact: true }).click();
      await page.locator(".qx-rail-item.is-active", { hasText: section }).waitFor();
    }
    await page.locator(".qx-rail-settings").click();
    const settings = page.locator(".modal-container");
    await settings.getByText("Default view", { exact: true }).waitFor();
    for (const name of ["Folders & files", "History & backups", "External apps", "External calendars"]) expect(await settings.getByText(name, { exact: true }).count()).toBe(0);
    for (const name of ["Task statuses", "History"]) expect(await settings.getByText(name, { exact: true }).count()).toBe(1);
    expectQuiet();
  });

  it.each([
    ["phone", PHONE],
    ["small phone", { ...PHONE, viewport: { width: 360, height: 640 } }],
    ["computer", {}],
  ])("keeps the bar and the app apart on a %s", async (_, options) => {
    const page = await open("/demo/", options);
    await task(page, EXAMPLE).waitFor();
    const { width, height } = page.viewportSize()!;
    const bar = (await page.locator(".demo-bar").boundingBox())!;
    const app = (await page.locator(".app-container").boundingBox())!;
    expect(bar).toMatchObject({ x: 0, y: 0, width });
    expect(bar.height).toBeLessThan(60);
    expect(app).toEqual({ x: 0, y: bar.height, width, height: height - bar.height });
    // Nothing of the bar is cut off
    for (const link of await page.locator(".demo-bar :is(a, button)").all()) {
      const box = (await link.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    for (const name of ["Export the tasks as a ZIP file", "Reset"]) {
      const box = (await page.locator(".demo-bar").getByRole("button", { name }).boundingBox())!;
      // Firefox's sizes are off by tiny fractions
      expect(Math.round(Math.min(box.width, box.height))).toBeGreaterThanOrEqual(44);
    }
    expect(await page.locator(".demo-bar p").innerText()).toContain("kept in this browser");
    expect(await page.getByRole("link", { name: "Back to the website" }).getAttribute("href")).toBe("/");
    expect(await page.getByRole("link", { name: "Install" }).getAttribute("href")).toBe("/#install");
    expectQuiet();
  });

  it("says so when the app cannot be loaded", async () => {
    const page = await open("/404.html");
    await context.route(/\/demo\/app-.*\.js$/, (route) => route.abort());
    await page.goto(`${site}/demo/`);
    await page.getByText("The demo could not start").waitFor();
    expect(await page.getByText("Loading the demo").isVisible()).toBe(false);
  });

  it("can be reset when it does not start with what is saved", async () => {
    // The real script fails as long as the entry is there, because it can't replace `localStorage`. Another script in its
    // place would not do: WebKit keeps a script in memory over a reload
    const page = await open("/404.html", {}, () => {
      if (localStorage.getItem("quiet-tasks-demo/1") === "{}") Object.defineProperty(window, "localStorage", { value: localStorage, writable: false, configurable: false });
    });
    await page.evaluate((key) => localStorage.setItem(key, "{}"), KEY);
    await page.goto(`${site}/demo/`);
    await page.getByText("your saved changes may be the cause").waitFor();
    await page.locator(".demo-failed").getByRole("button", { name: "Reset" }).click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Delete changes" }).click()]);
    await task(page, EXAMPLE).waitFor();
    expect(await note(page)).toBe("Changes are kept in this browser.");
  });

  it("says so when scripts are off", async () => {
    const page = await open("/demo/", { javaScriptEnabled: false });
    // Playwright finds no text inside of <noscript>
    await page.locator("noscript h1").waitFor();
    expect(await page.getByText("Loading the demo").isVisible()).toBe(false);
  });

  it("is linked from the start page, which loads nothing of it", async () => {
    const page = await open("/");
    expect(await page.locator('a[href="/demo/"]:visible').count()).toBe(3);
    await page.waitForLoadState("networkidle");
    expect(requests.filter((url) => url.includes("/demo/"))).toEqual([]);
    expectQuiet();
  });

  it.each([
    ["phone", PHONE],
    ["computer", {}],
  ])("is offered on a %s after a few clicks on the pictures of the app", async (_, options) => {
    const page = await open("/", options);
    const press = (picture: number) => {
      const view = page.locator(".screen").nth(picture);
      return "hasTouch" in options ? view.tap() : view.click();
    };
    const offer = page.locator("#demo-nudge").getByRole("link", { name: "Open the live demo" });
    await press(0);
    await press(0);
    expect(await offer.isVisible()).toBe(false);
    await press(1);
    await offer.waitFor();
    const box = (await page.locator("#demo-nudge .card").boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);

    // Closed, it doesn't come back
    await page.locator("#demo-nudge").getByRole("button", { name: "Close" }).click();
    for (let i = 0; i < 4; i++) await press(1);
    expect(await offer.isVisible()).toBe(false);
    expectQuiet();
  });

  it("is reached from the offer, which other clicks and scrolling don't bring up", async () => {
    const page = await open("/");
    for (let i = 0; i < 4; i++) await page.locator("h1").click();
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 100);
    expect(await page.locator("#demo-nudge .card").isVisible()).toBe(false);
    const view = page.locator(".screen").first();
    // Dragging a task counts as well
    await view.scrollIntoViewIfNeeded();
    const { x, y } = (await view.boundingBox())!;
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(x + 200, y + 150);
      await page.mouse.down();
      await page.mouse.move(x + 400, y + 250, { steps: 4 });
      await page.mouse.up();
    }
    await page.getByRole("link", { name: "Open the live demo" }).click();
    await task(page, EXAMPLE).waitFor();
    expectQuiet();
  });
});
