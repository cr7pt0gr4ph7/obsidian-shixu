// Builds the plugin for a web page, with packages/obsidian-browser in place of Obsidian and a copy of the website's
// example vault in memory: the development page, which `pnpm dev:web` serves and test/dev-page.test.ts opens in
// Chromium, and the demo on the website, which docs/website/astro.config.mjs asks for
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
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

/** What both builds share. They write nothing to disk */
const options = (dev) => ({
  // Aliases are resolved from here
  absWorkingDir: path(".."),
  bundle: true,
  write: false,
  outdir: path("."),
  alias: { obsidian: "@quiet-tasks/obsidian-browser/index" },
  plugins: [sveltePlugin({ compilerOptions: { css: "external", dev } }), exampleVault, scss],
  conditions: ["svelte", "browser", dev ? "development" : "production"],
  mainFields: ["svelte", "browser", "module", "main"],
  format: "esm",
  target: ["chrome120", "firefox121", "safari17"],
});

/** `inputs` of esbuild's metafiles as files on disk, without those of other packages */
const sourcesOf = (metafiles) =>
  [...new Set(metafiles.flatMap(({ inputs }) => Object.keys(inputs)))].filter((f) => !f.includes(":") && !f.includes("node_modules")).map((f) => path(`../${f}`));
const outputOf = ({ outputFiles }, extension) => {
  const found = outputFiles.find((f) => f.path.endsWith(extension));
  return { name: basename(found.path), text: found.text };
};
const SMALL = { entryNames: "[name]-[hash]", minify: true, metafile: true };

/** The development page, for `serve` and `watch` */
export function pageContext(changes = {}) {
  return esbuild.context({ ...options(true), entryPoints: { page: path("page.ts") }, sourcemap: "inline", ...changes });
}

/**
 * The website's demo, made small: the names and texts of its script, its stylesheet and the script for the export, which
 * the demo loads when it is used, and the files they are made from. A name changes with its content, so a page never gets
 * the files of another version from a cache
 */
export async function buildDemo() {
  const small = { ...options(false), ...SMALL };
  const zip = await esbuild.build({ ...small, entryPoints: { zip: "@quiet-tasks/obsidian-browser/vault/zip" } });
  const zipScript = outputOf(zip, ".js");
  const app = await esbuild.build({ ...small, entryPoints: { app: path("demo.ts") }, define: { ZIP_SCRIPT: JSON.stringify(`./${zipScript.name}`) } });
  return { script: outputOf(app, ".js"), styles: outputOf(app, ".css"), zipScript, sources: sourcesOf([zip.metafile, app.metafile]) };
}

/** The website's app on a folder, in the same way */
export async function buildVaultApp() {
  const app = await esbuild.build({ ...options(false), ...SMALL, entryPoints: { app: path("vaultApp.ts") } });
  return { script: outputOf(app, ".js"), styles: outputOf(app, ".css"), sources: sourcesOf([app.metafile]) };
}

export const PAGE_DIR = path(".");
