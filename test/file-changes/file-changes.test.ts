// Runs every file change fixture in test/file-changes/fixtures (format: test/file-changes/README.md)
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectFailure } from "../expect-failure";
import { parseFixture, runFixture } from "./runner";

const dir = fileURLToPath(new URL("./fixtures/", import.meta.url));
const fixtures = readdirSync(dir)
  .filter((f) => f.endsWith(".yaml"))
  .sort()
  .map((f) => parseFixture(f, readFileSync(dir + f, "utf8")));

afterEach(() => {
  vi.useRealTimers();
});

describe("file change fixtures", () => {
  for (const fx of fixtures) {
    it(`${fx.name}: ${fx.description}`, fx.knownFailure ? expectFailure(fx.knownFailure) : {}, async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(fx.now.includes("T") ? fx.now : `${fx.now}T10:00`));
      const run = await runFixture(fx);
      for (const [file, { after }] of Object.entries(fx.files)) {
        expect(run.files[file], `${file} after the changes`).toBe(after);
      }
      expect(run.extraFiles, "files the fixture does not list").toEqual([]);
      if (fx.tasks) {
        expect(run.tasks.before, "tasks recognized before the changes").toEqual(fx.tasks.before);
        expect(run.tasks.after, "tasks recognized after the changes").toEqual(fx.tasks.after);
      }
    });
  }
});

describe("file change fixture format", () => {
  const files = "files:\n  Home.md:\n    before: |\n      # Home\n\n      - [ ] a\n      - [ ] b\n";
  const run = (changes: string, extra = files) => runFixture(parseFixture("t.yaml", `changes:\n${changes}\n${extra}`));

  it.each([
    ["an unknown change type", "  - type: rename\n    text: a", /unknown type "rename"/],
    ["an unknown key", "  - type: delete\n    text: a\n    title: a", /unknown key "title"/],
    ["both text and line", "  - type: delete\n    text: a\n    line: 3", /exactly one of text: or line:/],
    ["a move without a target", "  - type: move\n    text: a", /exactly one of before:, after: or to:/],
    ["an add without a title", "  - type: add\n    data: { due: 2026-12-06 }", /title: is required/],
    ["an unknown task field", "  - type: update\n    text: a\n    data: { titel: x }", /unknown key "titel"/],
  ])("rejects %s", (_name, changes, message) => {
    expect(() => parseFixture("t.yaml", `changes:\n${changes}\n${files}`)).toThrow(message);
  });

  it.each([
    ["text that matches several tasks", "  - type: delete\n    text: '- [ ]'", /matches 2 task lines: Home.md:3, Home.md:4/],
    ["text that matches no task", "  - type: delete\n    text: zz", /matches 0 task lines/],
    ["a line that is not a task line", "  - type: delete\n    line: 2", /line 2 of Home.md is not a task line/],
    ["completing a completed task", "  - type: complete\n    text: a\n  - type: complete\n    text: a", /change 2 \(complete\).*already closed/],
    ["an undo without a change before it", "  - type: undo", /nothing to undo/],
  ])("reports %s", async (_name, changes, message) => {
    await expect(run(changes)).rejects.toThrow(message);
  });
});
