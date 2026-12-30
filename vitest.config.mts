import { defineConfig } from "vitest/config";

// `npm test` in the root runs the tests of all packages in one Vitest, which keeps every core busy; one package after
// the other left most of them idle. Each package keeps its own config (`npm test --workspace packages/<name>`).
export default defineConfig({
  test: {
    projects: ["packages/!(integrations)", "packages/integrations/*"],
  },
});
