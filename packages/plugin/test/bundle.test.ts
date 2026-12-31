// What the plugin is built from: Obsidian's module stays outside its bundle, and the module for browsers
// (packages/obsidian-browser) has everything that the plugin takes from Obsidian's
import { fileURLToPath } from "node:url";
import { build, type Plugin } from "esbuild";
import { describe, expect, it, vi } from "vitest";
import { bundleOptions } from "../bundle.mjs";

// Bundling takes seconds, and longer beside other tests
vi.setConfig({ testTimeout: 60_000 });

const absWorkingDir = fileURLToPath(new URL("..", import.meta.url));
const options = { ...bundleOptions(true), absWorkingDir, write: false, logLevel: "silent" as const };

describe("main.js", () => {
  // @tg: [[decisions#One module in place of Obsidian for tests and web pages]]
  it("leaves the module to Obsidian and holds nothing of the one for browsers", async () => {
    const { metafile, outputFiles } = await build({ ...options, metafile: true, write: false });
    expect(metafile.outputs["main.js"].imports.map((i) => i.path)).toContain("obsidian");
    expect(Object.keys(metafile.inputs)).toContain("src/main.ts");
    expect(Object.keys(metafile.inputs).filter((path) => /obsidian-browser|playwright/.test(path))).toEqual([]);
    // Not by name either, as in the plugin's package.json
    expect(/obsidian-browser|playwright/.exec(outputFiles.map((f) => f.text).join("\n"))).toBeNull();
  });
});

describe("the module for browsers", () => {
  /** The names that are imported but missing if `module` is bundled in place of Obsidian's */
  async function missing(module: Plugin) {
    const { errors } = await build({ ...options, external: options.external.filter((m) => m !== "obsidian"), plugins: [module, ...options.plugins] }).then(
      () => ({ errors: [] }),
      (e: { errors: { text: string }[] }) => e
    );
    return errors.map((e) => /No matching export in ".*" for import "(.*)"/.exec(e.text)?.[1] ?? e.text);
  }
  const replaced = (load: () => { path: string } | { path: string; namespace: string }, contents = ""): Plugin => ({
    name: "obsidian",
    setup(b) {
      b.onResolve({ filter: /^obsidian$/ }, load);
      b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents, loader: "js" }));
    },
  });

  it("exports everything that the plugin and its packages import", async () => {
    const path = fileURLToPath(new URL("../../obsidian-browser/src/index.ts", import.meta.url));
    expect(await missing(replaced(() => ({ path })))).toEqual([]);
  });

  it("would fail this check for a missing export", async () => {
    const names = await missing(replaced(() => ({ path: "empty", namespace: "empty" }), "export const Notice = 1;"));
    expect(names).toEqual(expect.arrayContaining(["ItemView", "Plugin", "setIcon"]));
    expect(names).not.toContain("Notice");
  });
});
