// Contexts: which tasks belong to one, checking and saving contexts, loading them from data.json
import { describe, expect, it } from "vitest";
import { contextProblem, deleteContext, moveContext, nextContextSort, sortContexts, validContextSort, inContext, inNoContext, matchesChoice, validChoice, nextContextColor, normalizeContexts, saveContext, type ContextSettings, type TaskContext } from "#task-views/contexts";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";

const task = (md: string) => parseMarkdown(md, "L:")[0];
const ctx = (tag: string, includeSubtags = true): TaskContext => ({ name: "Work", tags: [{ tag, includeSubtags }], color: "blue", icon: "briefcase" });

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
    const empty: TaskContext = { name: "Empty", tags: [], color: "blue", icon: "layers" };
    expect(inContext(task("- [ ] report #work"), empty)).toBe(false);
  });
});

describe("checking and saving contexts", () => {
  const settings = (): ContextSettings => ({ contexts: [ctx("work"), { name: "Home", tags: [], color: "green", icon: "home" }], activeContext: { kind: "context", name: "Work" } });

  it("reports an empty name, a taken name and an invalid tag", () => {
    const s = settings();
    expect(contextProblem(s.contexts, { name: " ", tags: [], color: "blue", icon: "layers" }, null)).toEqual({ kind: "noName" });
    expect(contextProblem(s.contexts, { name: "home", tags: [], color: "blue", icon: "layers" }, null)).toEqual({ kind: "nameTaken", name: "home" });
    expect(contextProblem(s.contexts, { name: "WORK", tags: [], color: "blue", icon: "layers" }, "Work")).toBeNull();
    expect(contextProblem(s.contexts, { name: "X", tags: [{ tag: "#123", includeSubtags: true }], color: "blue", icon: "layers" }, null)).toEqual({ kind: "invalidTag", tag: "123" });
  });

  it("replaces a context in its place and keeps it chosen under its new name", () => {
    const s = settings();
    saveContext(s, { name: " Job ", tags: [{ tag: "#work", includeSubtags: true }, { tag: "WORK", includeSubtags: false }, { tag: "", includeSubtags: true }], color: "#2563eb", icon: "rocket" }, "Work");
    expect(s.contexts.map((c) => c.name)).toEqual(["Job", "Home"]);
    expect(s.contexts[0].tags).toEqual([{ tag: "work", includeSubtags: true }]);
    expect(s.contexts[0]).toMatchObject({ color: "#2563eb", icon: "rocket" });
    expect(s.activeContext).toEqual({ kind: "context", name: "Job" });
  });

  it("appends a new context", () => {
    const s = settings();
    saveContext(s, { name: "Errands", tags: [], color: "teal", icon: "unknown-icon" }, null);
    expect(s.contexts.map((c) => c.name)).toEqual(["Work", "Home", "Errands"]);
    expect(s.contexts[2]).toMatchObject({ color: "teal", icon: "layers" });
    expect(s.activeContext).toEqual({ kind: "context", name: "Work" });
  });

  // @tg: verifies:: [[openspec:contexts#Reorder contexts]]
  it("moves a context to the place of another, keeping the choice", () => {
    const s = settings();
    s.contexts.push({ name: "Errands", tags: [], color: "purple", icon: "layers" });
    moveContext(s, "errands", "Work");
    expect(s.contexts.map((c) => c.name)).toEqual(["Errands", "Work", "Home"]);
    moveContext(s, "Errands", "Home");
    expect(s.contexts.map((c) => c.name)).toEqual(["Work", "Home", "Errands"]);
    moveContext(s, "Work", "Gone");
    expect(s.contexts.map((c) => c.name)).toEqual(["Work", "Home", "Errands"]);
    expect(s.activeContext).toEqual({ kind: "context", name: "Work" });
  });

  it("clears the choice when the chosen context is deleted", () => {
    const s = settings();
    deleteContext(s, "Home");
    expect(s.activeContext).toEqual({ kind: "context", name: "Work" });
    deleteContext(s, "work");
    expect(s.contexts).toEqual([]);
    expect(s.activeContext).toBeNull();
  });
});

describe("unassigned tasks", () => {
  const contexts = [ctx("work")];

  // @tg: verifies:: [[openspec:contexts#Unassigned tasks]]
  it("matches tasks in no context", () => {
    expect(inNoContext(task("- [ ] laundry #home"), contexts)).toBe(true);
    expect(inNoContext(task("- [ ] report #work"), contexts)).toBe(false);
    expect(matchesChoice(task("- [ ] laundry"), { kind: "unassigned" }, contexts)).toBe(true);
    expect(matchesChoice(task("- [ ] report #work"), { kind: "context", name: "work" }, contexts)).toBe(true);
    expect(matchesChoice(task("- [ ] report #work"), null, contexts)).toBe(true);
  });

  it("loads a saved choice, including the older bare name", () => {
    expect(validChoice("work", contexts)).toEqual({ kind: "context", name: "Work" });
    expect(validChoice({ kind: "context", name: "Work" }, contexts)).toEqual({ kind: "context", name: "Work" });
    expect(validChoice({ kind: "unassigned" }, contexts)).toEqual({ kind: "unassigned" });
    expect(validChoice({ kind: "unassigned" }, [])).toBeNull();
    expect(validChoice("Gone", contexts)).toBeNull();
    expect(validChoice(42, contexts)).toBeNull();
  });

  it("clears Unassigned when the last context is deleted", () => {
    const s: ContextSettings = { contexts: [ctx("work")], activeContext: { kind: "unassigned" } };
    deleteContext(s, "Work");
    expect(s.activeContext).toBeNull();
  });
});

describe("context sort order", () => {
  const c = (name: string): TaskContext => ({ name, tags: [], color: "blue", icon: "layers" });

  // @tg: verifies:: [[openspec:contexts#Context sort order]]
  it("sorts by name (case ignored, numbers numerically) or by count (ties keep the manual order)", () => {
    const list = [c("b"), c("Item 10"), c("A"), c("item 9")];
    const counts: Record<string, number> = { b: 1, "Item 10": 3, A: 1, "item 9": 0 };
    expect(sortContexts(list, "manual", () => 0).map((x) => x.name)).toEqual(["b", "Item 10", "A", "item 9"]);
    expect(sortContexts(list, "name", () => 0).map((x) => x.name)).toEqual(["A", "b", "item 9", "Item 10"]);
    expect(sortContexts(list, "count", (x) => counts[x.name]).map((x) => x.name)).toEqual(["Item 10", "b", "A", "item 9"]);
    expect(list.map((x) => x.name)).toEqual(["b", "Item 10", "A", "item 9"]);
  });

  it("cycles the orders and loads only known ones", () => {
    expect([nextContextSort("manual"), nextContextSort("name"), nextContextSort("count")]).toEqual(["name", "count", "manual"]);
    expect([validContextSort("count"), validContextSort("alpha"), validContextSort(undefined)]).toEqual(["count", "manual", "manual"]);
  });
});

describe("normalizeContexts", () => {
  it("drops malformed entries, repeated names and invalid tags", () => {
    expect(
      normalizeContexts([
        null,
        "x",
        { name: "Work", tags: [{ tag: "work" }, { tag: "#office", includeSubtags: false }, { tag: "123" }, "bad"], color: "Teal", icon: "rocket" },
        { name: "work", tags: [] },
        { name: "  " },
        { name: "Home", color: "not a color", icon: "nope" },
        { name: "Custom", color: "#2563eb" },
      ])
    ).toEqual([
      { name: "Work", tags: [{ tag: "work", includeSubtags: true }, { tag: "office", includeSubtags: false }], color: "teal", icon: "rocket" },
      { name: "Home", tags: [], color: "blue", icon: "layers" },
      { name: "Custom", tags: [], color: "#2563eb", icon: "layers" },
    ]);
    expect(normalizeContexts(undefined)).toEqual([]);
  });
});

describe("default list", () => {
  it("is loaded as saved, dropped when it is not a name", () => {
    const lists = normalizeContexts([{ name: "a", defaultList: "Office" }, { name: "b", defaultList: "" }, { name: "c", defaultList: 3 }]).map((c) => c.defaultList);
    expect(lists).toEqual(["Office", undefined, undefined]);
  });
});

describe("context colors", () => {
  // @tg: verifies:: [[openspec:contexts#Context color and icon#Default color and icon]]
  it("gives a new context the first theme color no context has", () => {
    const c = (color: string): TaskContext => ({ name: color, tags: [], color, icon: "layers" });
    expect(nextContextColor([])).toBe("blue");
    expect(nextContextColor([c("blue"), c("purple")])).toBe("green");
  });
});
