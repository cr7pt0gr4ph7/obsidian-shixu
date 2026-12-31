// Builds the development page: the plugin on a web page, with packages/obsidian-browser in place of Obsidian and a copy
// of the website's example vault in memory. `pnpm dev:web` serves it; test/dev-page.test.ts opens it in Chromium
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";
import sveltePlugin from "esbuild-svelte";
import * as sass from "sass";

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const VAULT = path("../../../docs/website/example-vault");

/** `import files from "example-vault"`: the text of every file by its path in the vault */
const exampleVault = {
  name: "example-vault",
  setup(build) {
    build.onResolve({ filter: /^example-vault$/ }, () => ({ path: "example-vault", namespace: "example-vault" }));
    build.onLoad({ filter: /.*/, namespace: "example-vault" }, () => {
      const entries = readdirSync(VAULT, { recursive: true, withFileTypes: true }).map((e) => ({ file: e.isFile(), path: join(e.parentPath, e.name) }));
      // Obsidian writes files of its own, and the built plugin, into the folder once someone opened the vault
      const files = entries.filter((e) => e.file && /\.(md|json)$/.test(e.path) && !/workspace[^/\\]*\.json$/.test(e.path));
      const contents = Object.fromEntries(files.map((f) => [f.path.slice(VAULT.length + 1).replaceAll("\\", "/"), readFileSync(f.path, "utf8")]));
      return {
        contents: JSON.stringify(contents),
        loader: "json",
        watchFiles: files.map((f) => f.path),
        watchDirs: [VAULT, ...entries.filter((e) => !e.file).map((e) => e.path)],
      };
    });
  },
};

const scss = {
  name: "scss",
  setup(build) {
    build.onLoad({ filter: /\.scss$/ }, ({ path: file }) => {
      const { css, loadedUrls } = sass.compile(file);
      return { contents: css, loader: "css", watchFiles: loadedUrls.map((url) => fileURLToPath(url)) };
    });
  },
};

/** The build, for `serve` and `watch`; it writes nothing to disk */
export function pageContext(options = {}) {
  return esbuild.context({
    // Aliases are resolved from here
    absWorkingDir: path(".."),
    entryPoints: { page: path("page.ts") },
    bundle: true,
    write: false,
    outdir: path("."),
    alias: { obsidian: "@quiet-tasks/obsidian-browser/index" },
    plugins: [sveltePlugin({ compilerOptions: { css: "external", dev: true } }), exampleVault, scss],
    conditions: ["svelte", "browser"],
    mainFields: ["svelte", "browser", "module", "main"],
    format: "esm",
    target: ["chrome120", "firefox121", "safari17"],
    sourcemap: "inline",
    ...options,
  });
}

export const PAGE_DIR = path(".");
