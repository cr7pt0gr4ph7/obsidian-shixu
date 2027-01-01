// The mock server follows the contract
import { afterAll, beforeAll, describe, it } from "vitest";
import { conformanceTests, type ConformanceTarget } from "#app-client/conformance/suite";
import { MockServer } from "#app-client/mock/server";

describe("conformance of the mock server", () => {
  const mock = new MockServer({ port: 0 });
  const target: ConformanceTarget = {
    port: 0,
    approve: () => mock.approvePairing(),
    closeCapture: () => mock.closeCapture(false),
    revoke: (id) => mock.revoke(id),
  };
  beforeAll(async () => {
    target.port = (await mock.start()).port;
  });
  afterAll(() => mock.stop());

  for (const t of conformanceTests) it(t.name, () => t.run(target));
});
