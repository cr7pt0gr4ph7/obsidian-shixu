import esbuild from "esbuild";
import process from "process";
import fs from "fs";
import { builtinModules } from "module";
import * as sass from "sass";
import sveltePlugin from "esbuild-svelte";

const prod = process.argv[2] === "production";

// npm runs this script in packages/plugin, so all paths are relative to it. manifest.json stays at the root of the
// repository, where Obsidian looks for it; the copy next to main.js makes this folder a complete plugin folder.
fs.copyFileSync("../../manifest.json", "manifest.json");

// styles.css is generated from the SCSS partials in src/styles (Dart Sass)
const STYLES_DIR = "src/styles";
function buildStyles() {
  try {
    const { css } = sass.compile(`${STYLES_DIR}/main.scss`, { style: "expanded" });
    fs.writeFileSync("styles.css", `/* Generated from ${STYLES_DIR}/*.scss by \`npm run build\`. Do not edit. */\n${css}\n`);
    console.log("[styles] styles.css built");
  } catch (e) {
    console.error("[styles] " + e.message);
    if (prod) process.exit(1);
  }
}

const ctx = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  // Svelte components of the main view; their styles stay in src/styles (no <style> blocks)
  plugins: [sveltePlugin({ compilerOptions: { css: "external", dev: !prod } })],
  conditions: ["svelte", "browser"],
  mainFields: ["svelte", "browser", "module", "main"],
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
    ...builtinModules,
  ],
  format: "cjs",
  target: ["chrome106", "safari15"],
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  minify: prod,
  outfile: "main.js",
});

buildStyles();
if (prod) {
  await ctx.rebuild();
  await ctx.dispose();
  process.exit(0);
} else {
  let timer = null;
  fs.watch(STYLES_DIR, { recursive: true }, (_event, file) => {
    if (!file || !file.endsWith(".scss")) return;
    clearTimeout(timer);
    timer = setTimeout(buildStyles, 50);
  });
  await ctx.watch();
}
