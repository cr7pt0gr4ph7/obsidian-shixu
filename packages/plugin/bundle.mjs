// How esbuild makes main.js, for esbuild.config.mjs and test/bundle.test.ts. Paths are relative to packages/plugin
import { builtinModules } from "module";
import sveltePlugin from "esbuild-svelte";

export const bundleOptions = (prod) => ({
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
