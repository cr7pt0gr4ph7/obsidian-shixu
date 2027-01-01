import { defineConfig } from "vitest/config";

// `pnpm test` in the root runs the tests of all packages in one Vitest, which keeps every core busy; one package after
// the other left most of them idle. Each package keeps its own config (`pnpm -C packages/<name> test`).
export default defineConfig({
  test: {
    projects: ["packages/!(integrations|shared|*.json)", "packages/integrations/!(*.md)", "packages/shared/*"],
  },
});
