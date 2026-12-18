import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // The real "obsidian" package only ships type declarations; tests use a minimal runtime stub.
      obsidian: fileURLToPath(new URL("./test/obsidian-stub.ts", import.meta.url)),
      // Some modules import "src/..." (tsconfig's baseUrl)
      src: fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    setupFiles: ["test/setup.ts"],
  },
});
