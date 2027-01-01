import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Compiles the components of the tests; svelteTesting() resolves Svelte's browser build
  plugins: [svelte({ compilerOptions: { css: "external" } }), svelteTesting()],
  resolve: {
    alias: {
      // The real "obsidian" package only ships type declarations: the tests run on the module for browsers
      obsidian: fileURLToPath(new URL("../../obsidian-browser/src/module.ts", import.meta.url)),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "jsdom",
    setupFiles: ["test/setup.ts"],
  },
});
