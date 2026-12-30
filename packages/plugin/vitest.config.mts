import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The view is written in Svelte: compile its components for the UI and component tests (test/ui, test/view);
  // svelteTesting() resolves Svelte's browser build
  plugins: [svelte({ compilerOptions: { css: "external" } }), svelteTesting()],
  resolve: {
    alias: {
      // The real "obsidian" package only ships type declarations; tests use a minimal runtime stub.
      obsidian: fileURLToPath(new URL("./test/obsidian-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    setupFiles: ["test/setup.ts"],
    // The stylesheet that test/ui/dom.ts imports; Vitest leaves other styles empty
    css: { include: [/main\.scss/] },
  },
});
