// The storages of a vault: the same cases for the memory and for a folder. The folder needs Chromium, where its functions are
// @vitest-environment node
import { existsSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";
import { type Browser, chromium, type Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MemoryStorage } from "#obsidian-browser/vault/memory";
import { OUTSIDE_CASES, STORAGE_CASES } from "./storageCases";

vi.setConfig({ testTimeout: 30_000 });

describe("memory", () => {
  // @tg: [[testing#Vault storages]]
  it.each(Object.keys(STORAGE_CASES))("%s", async (name) => {
    const storage = new MemoryStorage();
    await STORAGE_CASES[name](storage, {
      put: async (path, text) => void storage.put(path, text, Date.now() + 5),
      drop: (path) => storage.remove(path),
      text: async (path) => storage.text(path) ?? null,
    });
  });
});

describe("folder", () => {
  /** `CHROME_PATH`, the browser of Claude's cloud environments, or else the installed Google Chrome */
  const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium"].find((path) => path && existsSync(path));
  let server: Server;
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    const { outputFiles } = await esbuild.build({
      entryPoints: [fileURLToPath(new URL("browser/folderPage.ts", import.meta.url))],
      bundle: true,
      write: false,
      format: "esm",
      target: "chrome120",
    });
    server = createServer((request, response) => {
      const isScript = request.url === "/page.js";
      response.writeHead(200, { "Content-Type": isScript ? "text/javascript" : "text/html" }).end(isScript ? outputFiles[0].text : '<!doctype html><script type="module" src="/page.js"></script>');
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" }).catch((e: Error) => {
      throw new Error(`This test needs Google Chrome or Chromium; set CHROME_PATH to where it is.\n${e.message}`);
    });
    page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    server?.close();
  });

  const run = (name: string): Promise<unknown> => page.evaluate((n) => (globalThis as unknown as { runFolderCase(n: string): Promise<unknown> }).runFolderCase(n), name);

  it.each([...Object.keys(STORAGE_CASES), ...Object.keys(OUTSIDE_CASES)])("%s", async (name) => {
    await page.evaluate((n) => (globalThis as unknown as { runCase(n: string): Promise<void> }).runCase(n), name);
  });

  it("notices a file that changes during the write, and leaves it", async () => {
    expect(await run("lateChange")).toEqual(["changed", "a"]);
  });
  it("leaves the old file, and no new one, when a write fails", async () => {
    expect(await run("failedWrite")).toEqual([["failed", "failed"], "old", ["Old.md"], 0]);
  });
  it("fails for everything when the folder is gone, and the vault keeps its files", async () => {
    expect(await run("goneFolder")).toEqual([Array(6).fill("unavailable gone"), ["gone"], ["Home.md", "Work/Plan.md"]]);
  });
  it("fails for everything when the permission is taken back", async () => {
    expect(await run("withdrawnPermission")).toEqual([["unavailable permission", "unavailable permission", "false"], ["Home.md"]]);
  });
  it("finds names in the forms that macOS writes, and keeps them", async () => {
    expect(await run("otherForms")).toEqual([["B\u00fcro/Gr\u00fcn 1.md"], "new", ["Blue.md", "Other.md"], [".trash"]]);
  });
  it("gives a note its old name back if changing only its case fails halfway", async () => {
    expect(await run("failedCaseChange")).toEqual(["failed", "text"]);
  });
  it("refuses paths that lead elsewhere", async () => {
    expect(await run("refusedNames")).toEqual([["denied", "denied", "denied", "denied", "denied"], []]);
  });
});
