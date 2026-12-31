// The development page (`pnpm dev:web`) in Chromium: the plugin on a web page, with packages/obsidian-browser in place of
// Obsidian. It covers what jsdom can't: where menus and tooltips open, what lies on top, where the focus goes with Tab,
// dragging, and the layout on a phone
import { existsSync } from "node:fs";
import { type Browser, chromium, devices, type Page } from "playwright-core";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PAGE_DIR, pageContext } from "../dev/build.mjs";
import type { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";

declare const app: { setting: { open(): void }; workspace: { openLinkText(link: string, from: string): Promise<void> } };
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

async function openPage(options: Parameters<Browser["newPage"]>[0]) {
  page = await browser.newPage(options);
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => errors.push(e.stack ?? e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await row().waitFor();
}
beforeEach(async () => {
  errors = [];
  await openPage({ viewport: { width: 1200, height: 750 } });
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
    // Neither the parts around the view, nor what is only reached through them
    for (const part of [".workspace-ribbon", ".workspace-tab-header", ".sidebar-toggle-button", ".status-bar"]) expect(await page.locator(part).count()).toBe(0);
    expect(await page.evaluate(() => Object.keys((app as unknown as { commands: { commands: object } }).commands.commands))).not.toContain("quiet-tasks:open-today-panel");
    // Texts name Obsidian only where it is involved
    expect(await settings.innerText()).not.toContain("Obsidian");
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

  it("fills the page with the view", async () => {
    expect(await page.locator(".qx-root").first().boundingBox()).toEqual({ x: 0, y: 0, width: 1200, height: 750 });
  });

  it("opens a note over the view, and leads back to it", async () => {
    const note = page.locator(".markdown-source-text");
    const back = page.getByRole("button", { name: "Back", exact: true });
    const open = async () => {
      await page.evaluate(() => app.workspace.openLinkText("Work", ""));
      await note.waitFor();
      expect(await row().isVisible()).toBe(false);
    };
    await open();
    await back.click();
    await row().waitFor();
    expect(await note.count()).toBe(0);
    await open();
    await page.keyboard.press("Escape");
    await row().waitFor();
    expect(await note.count()).toBe(0);
  });

  it("shows a tooltip at a button on hover and on keyboard focus", async () => {
    const tooltip = page.locator(".tooltip");
    const gear = page.locator(".qx-rail-settings");
    await gear.hover();
    await tooltip.waitFor();
    expect(await tooltip.innerText()).toBe("Open settings");
    // Above the button, as the plugin asks for
    const [tip, button] = [(await tooltip.boundingBox())!, (await gear.boundingBox())!];
    expect(tip.y + tip.height).toBeLessThanOrEqual(button.y);
    await page.mouse.move(600, 400);
    await expect.poll(() => tooltip.count()).toBe(0);

    await page.locator(".qx-rail-foot-btn").first().focus();
    await page.keyboard.press("Tab");
    expect(await focused()).toContain("qx-rail-settings");
    await tooltip.waitFor();
    expect(await tooltip.innerText()).toBe("Open settings");
    await page.keyboard.press("Escape");
    await expect.poll(() => tooltip.count()).toBe(0);
  });

  it("moves a task to the list it is dragged to", async () => {
    const list = () =>
      page.evaluate((task) => storage.paths.filter((path) => storage.text(path)!.split("\n").some((l) => l.startsWith("- [") && l.includes(task))), TASK);
    const home = page.locator(".qx-rail-item", { hasText: "Home" }).last();
    await home.scrollIntoViewIfNeeded();
    expect(await list()).toEqual([expect.stringMatching(/Work\.md$/)]);
    await row().dragTo(home, { sourcePosition: { x: 200, y: 20 } });
    await expect.poll(list, { timeout: 5000 }).toEqual([expect.stringMatching(/Home\.md$/)]);
  });

  it("changes a setting, opens a page of the settings and goes back", async () => {
    await page.locator(".qx-rail-settings").click();
    const settings = page.locator(".mod-settings-container");
    const item = settings.locator(".setting-item", { hasText: "Move overdue tasks to today" });
    const toggle = item.locator("input");
    expect(await toggle.isChecked()).toBe(true);
    await toggle.click();
    expect(await toggle.isChecked()).toBe(false);
    await settings.locator(".setting-item", { hasText: "History & backups" }).click();
    await settings.getByText("Keep deleted tasks", { exact: true }).waitFor();
    expect(await item.count()).toBe(0);
    await settings.getByRole("button", { name: "Back", exact: true }).click();
    expect(await toggle.isChecked()).toBe(false);
    await settings.getByRole("button", { name: "Close", exact: true }).click();
    expect(await settings.count()).toBe(0);
  });

  it("follows the system's choice of light and dark", async () => {
    const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.emulateMedia({ colorScheme: "light" });
    const light = await background();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(background).not.toBe(light);
  });

  it("works on a phone: the bar, the drawer, a menu, the settings", async () => {
    await page.close();
    await openPage(devices["iPhone 15"]);
    const { width, height } = page.viewportSize()!;
    const title = page.locator(".qx-header .qx-title-wrap");
    await page.locator(".mobile-navbar").getByRole("button", { name: "My week" }).tap();
    await expect.poll(() => title.innerText()).toContain("My week");
    expect(await page.locator(".mobile-navbar [aria-current=page]").innerText()).toBe("My week");
    await page.locator(".mobile-navbar").getByRole("button", { name: "My day" }).tap();
    await expect.poll(() => title.innerText()).toContain("My day");

    // A menu comes up from the lower edge; a tap beside it closes it and does nothing else
    await page.locator(".qx-mobile-more-btn:visible").tap();
    const menu = page.locator(".menu");
    await menu.waitFor();
    await page.waitForTimeout(300);
    const box = (await menu.boundingBox())!;
    expect([box.x, box.width, Math.round(box.y + box.height)]).toEqual([0, width, height]);
    await page.touchscreen.tap(200, 100);
    await expect.poll(() => menu.count()).toBe(0);
    expect(await page.locator(".qx-detail").count()).toBe(0);
    expect(await page.locator(".tooltip").count()).toBe(0);

    await page.locator(".qx-mobile-menu-btn").tap();
    await page.locator(".qx-rail-settings").tap();
    const settings = page.locator(".modal.mod-settings");
    await settings.waitFor();
    expect(await settings.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    // Nothing is wider than the screen
    const content = settings.locator(".vertical-tab-content");
    expect(await content.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });
});
