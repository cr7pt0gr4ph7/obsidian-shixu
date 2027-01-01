import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Compiles the components; svelteTesting() resolves Svelte's browser build and unmounts them after each test
  plugins: [svelte({ compilerOptions: { css: "external" } }), svelteTesting()],
  test: {
    include: ["test/**/*.test.ts"],
    environment: "jsdom",
    setupFiles: ["test/setup.ts"],
  },
});
