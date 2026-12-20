// Contexts: which tasks belong to one, checking and saving contexts, loading them from data.json
import { describe, expect, it } from "vitest";
import { contextProblem, deleteContext, inContext, normalizeContexts, saveContext, type ContextSettings, type TaskContext } from "../src/contexts";
import { parseMarkdown } from "../src/store";

const task = (md: string) => parseMarkdown(md, "L:")[0];
const ctx = (tag: string, includeSubtags = true): TaskContext => ({ name: "Work", tags: [{ tag, includeSubtags }] });

describe("tasks in a context", () => {
  // @tg: verifies:: [[openspec:contexts#Tasks in a context#Own tag]]
  it("matches a task with one of the tags", () => {
    expect(inContext(task("- [ ] report #work"), ctx("work"))).toBe(true);
    expect(inContext(task("- [ ] laundry #home"), ctx("work"))).toBe(false);
  });

  // @tg: verifies:: [[openspec:contexts#Tasks in a context#Tag of a subtask]]
  it("matches a task through a subtask", () => {
    expect(inContext(task("- [ ] project\n  - [ ] step #work"), ctx("work"))).toBe(true);
  });

  // @tg: verifies:: [[openspec:contexts#Tasks in a context#Case is ignored]]
  it("ignores case", () => {
    expect(inContext(task("- [ ] report #Work"), ctx("work"))).toBe(true);
  });

  // @tg: verifies:: [[openspec:contexts#Tasks in a context#Include sub-tags]]
  it("matches nested tags with Include sub-tags, but not tags that only start alike", () => {
    expect(inContext(task("- [ ] call #work/meetings"), ctx("work"))).toBe(true);
    expect(inContext(task("- [ ] walk #workout"), ctx("work"))).toBe(false);
  });

  // @tg: verifies:: [[openspec:contexts#Tasks in a context#Without sub-tags]]
  it("matches only the tag itself without Include sub-tags", () => {
    expect(inContext(task("- [ ] call #work/meetings"), ctx("work", false))).toBe(false);
    expect(inContext(task("- [ ] call #work"), ctx("work", false))).toBe(true);
  });

  // @tg: verifies:: [[openspec:contexts#Tasks in a context#Context without tags]]
  it("matches nothing without tags", () => {
    expect(inContext(task("- [ ] report #work"), { name: "Empty", tags: [] })).toBe(false);
  });
});

describe("checking and saving contexts", () => {
  const settings = (): ContextSettings => ({ contexts: [ctx("work"), { name: "Home", tags: [] }], activeContext: "Work" });

  it("reports an empty name, a taken name and an invalid tag", () => {
    const s = settings();
    expect(contextProblem(s.contexts, { name: " ", tags: [] }, null)).toEqual({ kind: "noName" });
    expect(contextProblem(s.contexts, { name: "home", tags: [] }, null)).toEqual({ kind: "nameTaken", name: "home" });
    expect(contextProblem(s.contexts, { name: "WORK", tags: [] }, "Work")).toBeNull();
    expect(contextProblem(s.contexts, { name: "X", tags: [{ tag: "#123", includeSubtags: true }] }, null)).toEqual({ kind: "invalidTag", tag: "123" });
  });

  it("replaces a context in its place and keeps it chosen under its new name", () => {
    const s = settings();
    saveContext(s, { name: " Job ", tags: [{ tag: "#work", includeSubtags: true }, { tag: "WORK", includeSubtags: false }, { tag: "", includeSubtags: true }] }, "Work");
    expect(s.contexts.map((c) => c.name)).toEqual(["Job", "Home"]);
    expect(s.contexts[0].tags).toEqual([{ tag: "work", includeSubtags: true }]);
    expect(s.activeContext).toBe("Job");
  });

  it("appends a new context", () => {
    const s = settings();
    saveContext(s, { name: "Errands", tags: [] }, null);
    expect(s.contexts.map((c) => c.name)).toEqual(["Work", "Home", "Errands"]);
    expect(s.activeContext).toBe("Work");
  });

  it("clears the choice when the chosen context is deleted", () => {
    const s = settings();
    deleteContext(s, "Home");
    expect(s.activeContext).toBe("Work");
    deleteContext(s, "work");
    expect(s.contexts).toEqual([]);
    expect(s.activeContext).toBeNull();
  });
});

describe("normalizeContexts", () => {
  it("drops malformed entries, repeated names and invalid tags", () => {
    expect(
      normalizeContexts([
        null,
        "x",
        { name: "Work", tags: [{ tag: "work" }, { tag: "#office", includeSubtags: false }, { tag: "123" }, "bad"] },
        { name: "work", tags: [] },
        { name: "  " },
        { name: "Home" },
      ])
    ).toEqual([
      { name: "Work", tags: [{ tag: "work", includeSubtags: true }, { tag: "office", includeSubtags: false }] },
      { name: "Home", tags: [] },
    ]);
    expect(normalizeContexts(undefined)).toEqual([]);
  });
});
