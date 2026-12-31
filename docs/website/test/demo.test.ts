// The built demo (docs/website/dist, so build first) in a browser: it starts, works, keeps to itself and leaves nothing
// behind. BROWSER=firefox or webkit runs it in that one, if Playwright has it installed
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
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

async function open(path: string, options: BrowserContextOptions = {}): Promise<Page> {
  [errors, requests] = [[], []];
  context = await browser.newContext({ viewport: { width: 1200, height: 750 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => errors.push(e.stack ?? e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  context.on("request", (r) => requests.push(r.url()));
  await page.goto(site + path);
  return page;
}

const task = (page: Page, title: string) => page.locator(".qx-task", { hasText: title }).first();
const EXAMPLE = "Reply to Jonas about the contract";

/** Nothing went wrong, and nothing left the site */
function expectQuiet() {
  expect(errors).toEqual([]);
  expect(requests.filter((url) => /^(https?|wss?):/.test(url) && !url.startsWith(`${site}/`))).toEqual([]);
}

// @tg: [[decisions#Demo of the plugin on the website]]
describe(`the demo in ${name}`, () => {
  it("adds and completes a task, and forgets both with a reload", async () => {
    const page = await open("/demo/");
    await task(page, EXAMPLE).waitFor();
    expect(await page.locator("#demo-state").count()).toBe(0);

    await page.getByText("Add task", { exact: true }).first().click();
    await page.keyboard.type("Try the demo");
    await page.keyboard.press("Enter");
    await task(page, "Try the demo").waitFor();
    // Out of the field for the next task
    await page.keyboard.press("Escape");
    await task(page, "Try the demo").locator(".qx-circle").click();
    await page.locator(".qx-task.is-done", { hasText: "Try the demo" }).first().waitFor();

    // The device gets nothing: neither the tasks nor what the app remembers about its layout
    expect(await context.storageState()).toEqual({ cookies: [], origins: [] });
    await page.getByRole("button", { name: "Start over" }).click();
    await page.waitForLoadState();
    await task(page, EXAMPLE).waitFor();
    expect(await page.getByText("Try the demo").count()).toBe(0);
    expectQuiet();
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
    expect(await page.locator(".demo-bar p").innerText()).toContain("gone after a reload");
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
