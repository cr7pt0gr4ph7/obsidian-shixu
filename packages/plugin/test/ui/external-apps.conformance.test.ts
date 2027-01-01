// @vitest-environment jsdom
// The contract's own tests (packages/integrations/app-client) against the plugin's server
import { conformanceTests, type ConformanceTarget } from "@quiet-tasks/app-client/conformance";
import { afterAll, beforeAll, beforeEach, describe, it, vi } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { provideNode, undoNode } from "./appClient";
import { setup, teardown, type Harness } from "./harness";

// Ports of its own: test files run at the same time, and Obsidian may be open on the developer's computer
vi.mock("@quiet-tasks/app-client", async (original) => ({ ...(await original<object>()), PORTS: Array.from({ length: 10 }, (_, i) => 28284 + i) }));

describe("contract of the app interface", () => {
  let h: Harness;
  let target: ConformanceTarget;

  beforeAll(async () => {
    provideNode();
    h = await setup({ files: { Inbox: "- [ ] a\n", Work: "- [ ] b\n" }, open: false });
    // The contract's tests wait for real
    vi.useRealTimers();
    const external = h.plugin.externalApps!;
    await external.setEnabled(true);
    if (external.state.kind !== "running") throw new Error(external.state.kind);
    target = {
      port: external.state.port,
      approve: () => h.button("Allow", h.modal.modalEl).click(),
      closeCapture: async () => {
        h.modal.close();
        // The next dialog opens once this one is closed
        await new Promise((r) => setTimeout(r, 20));
      },
      revoke: (id) => external.revoke(id),
    };
  });
  // One plugin for all tests: undo what test/setup.ts resets before each
  beforeEach(() => {
    setLang("en");
    setQuickAddLanguages(["en"]);
  });
  afterAll(async () => {
    await teardown();
    undoNode();
  });

  for (const t of conformanceTests) it(t.name, () => t.run(target));
});
