import type { TestOptions } from "vitest";

declare module "vitest" {
  interface TaskMeta {
    /** Why the test is expected to fail, set by `expectFailure`. */
    expectedFailure?: string;
  }
}

/**
 * Test options that mark a test as a known failure of the current implementation (see bugs-to-fix.md).
 * The test passes as long as it fails, and fails once it passes: then remove the mark and the bug's entry.
 *
 *     it("name", expectFailure("reason"), async () => { ... });
 */
export function expectFailure(reason: string): TestOptions {
  return { fails: true, meta: { expectedFailure: reason } };
}
