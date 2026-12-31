// The development page (`pnpm dev:web`) in Chromium: the plugin on a web page, with packages/obsidian-browser in place of
// Obsidian. It covers what jsdom can't: where menus open, what lies on top, and where the focus goes with Tab
import { existsSync } from "node:fs";
import { type Browser, chromium, type Page } from "playwright-core";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PAGE_DIR, pageContext } from "../dev/build.mjs";
import type { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";

declare const app: { setting: { open(): void } };
declare const storage: MemoryStorage;

/** `CHROME_PATH`, the browser of Claude's cloud environments, or else the installed Google Chrome */
const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium"].find((path) => path && existsSync(path));

vi.setConfig({ testTimeout: 60_000 });

const TASK = "Reply to Jonas about the contract";
let context: Awaited<ReturnType<typeof pageContext>>;
let browser: Browser;
let url: string;
let page: Page;
let errors: string[];

beforeAll(async () => {
  context = await pageContext({ logLevel: "silent" });
  const { port } = await context.serve({ servedir: PAGE_DIR, host: "127.0.0.1", port: 0 });
  url = `http://127.0.0.1:${port}/`;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" }).catch((e: Error) => {
    throw new Error(`This test needs Google Chrome or Chromium; set CHROME_PATH to where it is.\n${e.message}`);
  });
}, 60_000);
afterAll(async () => {
  await browser?.close();
  await context?.dispose();
});

beforeEach(async () => {
  errors = [];
  page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => errors.push(e.stack ?? e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await row().waitFor();
}, 30_000);
afterEach(async () => {
  await page.close();
  expect(errors).toEqual([]);
});

const row = () => page.locator(".qx-task", { hasText: TASK }).first();
const focused = () => page.evaluate(() => document.activeElement?.className ?? "");
/** The line of the task in the vault */
const line = () =>
  page.evaluate((task) => storage.paths.flatMap((path) => storage.text(path)!.split("\n")).find((l) => l.startsWith("- [") && l.includes(task)), TASK);

// @tg: [[decisions#One module in place of Obsidian for tests and web pages]]
describe("the development page", () => {
  it("completes a task and saves it", async () => {
    expect(await line()).toMatch(/^- \[ \] /);
    await row().locator(".qx-circle").click();
    await expect.poll(line, { timeout: 5000 }).toMatch(/^- \[x\] .*✅ /);
  });

  it("leaves out what needs Obsidian", async () => {
    await page.evaluate(() => app.setting.open());
    const settings = page.locator(".modal-container");
    await settings.getByText("Default view", { exact: true }).waitFor();
    for (const name of ["External apps", "External calendars"]) expect(await settings.getByText(name, { exact: true }).count()).toBe(0);
    expect(await page.locator(".status-bar").innerText()).toContain("today");
  });

  it("opens a menu at the pointer, which the keys and a click outside close", async () => {
    const menu = page.locator(".menu");
    const open = async () => {
      await row().click({ button: "right", position: { x: 200, y: 20 } });
      await menu.waitFor();
      // A menu listens from the moment after the click that opened it, and a script is quicker than that
      await page.waitForTimeout(50);
    };
    await open();
    const [at, from] = [await menu.boundingBox(), await row().boundingBox()];
    expect(Math.abs(at!.x - (from!.x + 200))).toBeLessThan(5);
    expect(Math.abs(at!.y - (from!.y + 20))).toBeLessThan(5);
    await page.keyboard.press("Escape");
    await expect.poll(() => menu.count()).toBe(0);

    await open();
    await page.mouse.click(5, 400);
    await expect.poll(() => menu.count()).toBe(0);

    await open();
    // The first item is "Mark complete"
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(line, { timeout: 5000 }).toMatch(/^- \[x\] /);
    expect(await menu.count()).toBe(0);
  });

  it("keeps the focus in a dialog that lies on top of the page, and gives it back", async () => {
    const search = page.locator(".qx-header input").first();
    await search.focus();
    const before = await focused();
    await page.evaluate(() => app.setting.open());
    const dialog = page.locator(".modal-container");
    await dialog.waitFor();
    const isInside = () => page.evaluate(() => !!document.activeElement?.closest(".modal-container"));
    expect(await isInside()).toBe(true);
    for (const key of ["Shift+Tab", "Shift+Tab", "Tab", "Tab", "Tab"]) {
      await page.keyboard.press(key);
      expect(await isInside()).toBe(true);
    }
    // Nothing of the view shines through
    const { x, y } = (await search.boundingBox())!;
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x + 5, y + 5)?.closest(".modal-container"), [x, y])).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => dialog.count()).toBe(0);
    expect(await focused()).toBe(before);
  });
});
