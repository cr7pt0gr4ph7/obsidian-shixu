import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";
import { defineConfig, type Plugin } from "vitest/config";

const STYLES = fileURLToPath(new URL("./src/styles", import.meta.url));

/**
 * Vitest keeps transformed modules on disk between runs, keyed by the content of the module's own file. main.scss only
 * loads partials, so its key has to cover them too, or tests get the styles from before a partial changed.
 */
function stylesheetCacheKey(): Plugin {
  return {
    name: "quiet-tasks:stylesheet-cache-key",
    configureVitest({ vitest, defineCacheKeyGenerator }) {
      defineCacheKeyGenerator(({ id }) => {
        if (!/\.scss(\?|$)/.test(id)) return undefined;
        // Vite only watches the partials if it compiled the stylesheet itself, so watch mode doesn't read it from disk
        if (vitest.config.watch) return false;
        const hash = createHash("sha1");
        for (const file of readdirSync(STYLES, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".scss")).sort()) {
          hash.update(`${file}\0`).update(readFileSync(join(STYLES, file))).update("\0");
        }
        return hash.digest("hex");
      });
    },
  };
}

export default defineConfig({
  // The view is written in Svelte: compile its components for the UI and component tests (test/ui, test/view);
  // svelteTesting() resolves Svelte's browser build
  plugins: [svelte({ compilerOptions: { css: "external" } }), svelteTesting(), stylesheetCacheKey()],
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
