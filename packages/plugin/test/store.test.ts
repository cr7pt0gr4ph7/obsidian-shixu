import { describe, expect, it } from "vitest";
import { TFile } from "obsidian";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { TaskStore } from "#obsidian-plugin/store";
import { listColorClass, listColorValue, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
import { setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { setFrontmatterProps, yamlScalar } from "@quiet-tasks/task-parser/format/frontmatter";
import { parseFrontmatter } from "@quiet-tasks/task-store/tasks/frontmatter";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import { blankNode } from "@quiet-tasks/task-parser/model";
import { sortByDayOrder } from "#obsidian-plugin/tasks/order";
import { parseTaskLine } from "@quiet-tasks/task-parser/format/taskLine";

const parse = (line: string) => {
  const t = parseTaskLine(line);
  expect(t).not.toBeNull();
  return t!;
};

/** A vault that keeps the files the store writes in `written`, enough for the store's saves */
function memoryVault(written: Map<string, string>) {
  const file = (path: string) => Object.assign(new TFile(), { path });
  return {
    getAbstractFileByPath: (p: string) => (written.has(p) ? file(p) : null),
    createFolder: async () => {},
    create: async (p: string, t: string) => void written.set(p, t),
    read: async (f: TFile) => written.get(f.path) ?? "",
    process: async (f: TFile, fn: (data: string) => string) => {
      const next = fn(written.get(f.path) ?? "");
      written.set(f.path, next);
      return next;
    },
  };
}

describe("sortByDayOrder", () => {
  it("sortByDayOrder sorts by order, keeping unordered tasks last in their original order", () => {
    const row = (title: string, order: number | null, status: " " | "x" = " ") => ({ task: { ...parse(`- [${status}] ${title}`), order } });
    const sorted = sortByDayOrder([row("a", null), row("b", 2), row("c", 1, "x"), row("d", 1), row("e", null)]);
    expect(sorted.map((r) => r.task.title).join("")).toBe("dbaec");
  });
});

describe("TaskStore day ordering", () => {
  const setup = () => {
    const written = new Map<string, string>();
    const app = {
      vault: memoryVault(written),
    };
    const store = new TaskStore(app as never, () => DEFAULT_SETTINGS);
    const mk = (name: string, md: string) => ({ name, path: `T/${name}.md`, frontmatter: "", preamble: "", tasks: parseMarkdown(md, name + ":") });
    store.lists = [mk("A", "- [ ] a1 [排序::1]\n- [ ] a2\n"), mk("B", "- [ ] b1 [排序::3]\n")] as never;
    return { store, written };
  };

  it("reorders by drag and drop, and only rewrites changed lists", async () => {
    const { store, written } = setup();
    // Current display order a1, b1, a2: drag a2 before a1
    expect(await store.reorderDay(["A:0", "B:0", "A:1"], "A:1", "A:0")).toBe(true);
    await store.whenSaved();
    expect(written.get("T/A.md")).toBe("# A\n\n- [ ] a1 [排序::2]\n- [ ] a2 [排序::1]\n");
    await store.whenSaved();
    expect(written.has("T/B.md")).toBe(false);
  });

  it("drags to the end of the day", async () => {
    const { store } = setup();
    await store.reorderDay(["A:0", "B:0", "A:1"], "A:1", "A:0");
    expect(await store.reorderDay(["A:1", "A:0", "B:0"], "A:1", null)).toBe(true);
    expect(store.find("A:1")!.task.order).toBe(3);
    expect(store.find("A:0")!.task.order).toBe(1);
    expect(store.find("B:0")!.task.order).toBe(2);
  });

  it("does not write when the order is unchanged, and the change can be undone", async () => {
    const { store } = setup();
    await store.reorderDay(["A:0", "B:0", "A:1"], "A:1", "A:0");
    await store.reorderDay(["A:1", "A:0", "B:0"], "A:1", null);
    expect(await store.reorderDay(["A:0", "B:0", "A:1"], "A:1", null)).toBe(false);
    expect(store.canUndo).toBe(true);
  });

  it("clears the manual order", async () => {
    const { store, written } = setup();
    await store.reorderDay(["A:0", "B:0", "A:1"], "A:1", "A:0");
    written.clear();
    expect(await store.clearOrder(["A:0", "A:1", "B:0"])).toBe(3);
    await store.whenSaved();
    expect(written.get("T/A.md")).toBe("# A\n\n- [ ] a1\n- [ ] a2\n");
    await store.whenSaved();
    expect(written.has("T/B.md")).toBe(true);
    written.clear();
    expect(await store.clearOrder(["A:0", "B:0"])).toBe(0);
    await store.whenSaved();
    expect(written.size).toBe(0);
  });
});

describe("TaskStore subtask ordering", () => {
  const setup = () => {
    const written = new Map<string, string>();
    const app = {
      vault: memoryVault(written),
    };
    const store = new TaskStore(app as never, () => DEFAULT_SETTINGS);
    const tasks = parseMarkdown("- [ ] p\n  - [ ] a\n    > note\n    - [ ] a1\n  - [ ] b\n  - [ ] c\n- [ ] q\n", "L:");
    store.lists = [{ name: "L", path: "T/L.md", frontmatter: "", preamble: "", tasks }] as never;
    const id = (title: string) => {
      let found = "";
      const walk = (ts: typeof tasks) => ts.forEach((t) => (t.title === title ? (found = t.id) : walk(t.children)));
      walk(tasks);
      return found;
    };
    return { store, written, id };
  };

  // @tg: verifies:: [[openspec:task-detail#Reordering subtasks]]
  it("moves a subtask with its note and subtasks next to a sibling", async () => {
    const { store, written, id } = setup();
    expect(await store.reorderSibling(id("a"), id("c"), true)).toBe(true);
    await store.whenSaved();
    expect(written.get("T/L.md")).toBe("# L\n\n- [ ] p\n  - [ ] b\n  - [ ] c\n  - [ ] a\n    > note\n    - [ ] a1\n- [ ] q\n");
    expect(await store.reorderSibling(id("a"), id("b"), false)).toBe(true);
    expect(store.find(id("p"))!.task.children.map((t) => t.title)).toEqual(["a", "b", "c"]);
  });

  it("does nothing for an unchanged order or a task that isn't a sibling", async () => {
    const { store, written, id } = setup();
    expect(await store.reorderSibling(id("a"), id("b"), false)).toBe(false);
    expect(await store.reorderSibling(id("b"), id("a"), true)).toBe(false);
    expect(await store.reorderSibling(id("a"), id("a"), true)).toBe(false);
    expect(await store.reorderSibling(id("a"), id("q"), false)).toBe(false);
    expect(await store.reorderSibling(id("a1"), id("b"), false)).toBe(false);
    await store.whenSaved();
    expect(written.size).toBe(0);
    expect(store.canUndo).toBe(false);
  });
});

describe("TaskStore moveToNewTask", () => {
  const setup = (md: string) => {
    const written = new Map<string, string>();
    const app = {
      vault: memoryVault(written),
    };
    const store = new TaskStore(app as never, () => ({ ...DEFAULT_SETTINGS, setCreatedDate: false }));
    const tasks = parseMarkdown(md, "L:");
    store.lists = [{ name: "L", path: "T/L.md", frontmatter: "", preamble: "", tasks }] as never;
    const id = (title: string) => {
      let found = "";
      const walk = (ts: typeof tasks) => ts.forEach((t) => (t.title === title ? (found = t.id) : walk(t.children)));
      walk(store.lists[0].tasks);
      return found;
    };
    return { store, written, id };
  };

  // @tg: verifies:: [[openspec:task-operations#Moving a subtask to a new task#Move a subtask to a new task]]
  it("inserts a copy of the parent with the subtask right after its task", async () => {
    const { store, written, id } = setup("- [ ] p #work [重要::是] 📅 2026-12-05 🗓️ 2026-12-09 ^blk\n  > note\n  - [ ] a\n  - [ ] b\n    - [ ] b1\n- [ ] q\n");
    const newId = await store.moveToNewTask(id("b"));
    expect(newId).toBeTruthy();
    expect(store.lists[0].tasks.map((t) => t.title)).toEqual(["p", "p", "q"]);
    const n = store.find(newId!)!.task;
    expect(n).toMatchObject({ important: true, due: "2026-12-05", deadline: "2026-12-09", tags: ["work"], note: ["note"] });
    expect(n.blockId).toBeUndefined();
    expect(n.children.map((c) => c.title)).toEqual(["b"]);
    expect(n.children[0].children.map((c) => c.title)).toEqual(["b1"]);
    await store.whenSaved();
    expect(written.get("T/L.md")).toContain("  - [ ] a\n- [ ] p");
    expect(store.canUndo).toBe(true);
  });

  // @tg: verifies:: [[openspec:task-operations#Moving a subtask to a new task#What the new task does not copy]]
  it("leaves the estimate, spent time, links and people waited for with the parent", async () => {
    const { store, id } = setup("- [ ] p [goal::[[Ship v2]]] [estimate::2h] [spent::30m] [blockedBy::[[Q]]] [waiting::[[Alice]]] [link::[[Note]]]\n  - [ ] b\n");
    const p = store.find(id("p"))!.task;
    const own = { goals: ["Ship v2"], estimate: 120, spent: 30, blockedBy: ["Q"], waiting: ["[[Alice]]"], links: [{ target: "[[Note]]" }] };
    expect(p).toMatchObject(own);
    const n = store.find((await store.moveToNewTask(id("b")))!)!.task;
    expect(p).toMatchObject(own);
    const none = blankNode();
    expect(n).toMatchObject({ goals: ["Ship v2"], estimate: none.estimate, spent: none.spent, blockedBy: none.blockedBy, waiting: none.waiting, links: none.links });
  });

  // @tg: verifies:: [[openspec:task-operations#Moving a subtask to a new task#Move a nested subtask]]
  it("copies the direct parent of a nested subtask and inserts after the top-level task", async () => {
    const { store, id } = setup("- [ ] p\n  - [ ] a\n    - [ ] a1\n- [ ] q\n");
    const a = id("a");
    const newId = await store.moveToNewTask(id("a1"));
    expect(store.lists[0].tasks.map((t) => t.title)).toEqual(["p", "a", "q"]);
    expect(store.find(newId!)!.task.children.map((c) => c.title)).toEqual(["a1"]);
    expect(store.find(a)!.task.children).toEqual([]);
  });

  it("refuses top-level tasks", async () => {
    const { store, id } = setup("- [ ] p\n  - [ ] a\n");
    expect(await store.moveToNewTask(id("p"))).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#Moving a subtask to a new task#Cancel moving a subtask to a new task]]
  it("cancels through the undo step when nothing changed in between", async () => {
    const { store, id } = setup("- [ ] p\n  - [ ] a\n  - [ ] b\n  - [ ] c\n");
    const newId = (await store.moveToNewTask(id("b")))!;
    let undone = 0;
    store.undo = async () => {
      undone++;
      return null;
    };
    expect(await store.cancelMoveToNewTask(newId)).toBe(true);
    expect(undone).toBe(1);
  });

  it("puts the subtask back by hand when something else changed in between", async () => {
    const { store, written, id } = setup("- [ ] p\n  - [ ] a\n  - [ ] b\n  - [ ] c\n- [ ] q\n");
    const newId = (await store.moveToNewTask(id("b")))!;
    await store.update(id("q"), { important: true });
    expect(await store.cancelMoveToNewTask(newId)).toBe(true);
    expect(store.lists[0].tasks.map((t) => t.title)).toEqual(["p", "q"]);
    expect(store.find(id("p"))!.task.children.map((c) => c.title)).toEqual(["a", "b", "c"]);
    await store.whenSaved();
    expect(written.get("T/L.md")).toContain("- [ ] p\n  - [ ] a\n  - [ ] b\n  - [ ] c\n- [ ] q");
  });

  it("can no longer be cancelled once kept", async () => {
    const { store, id } = setup("- [ ] p\n  - [ ] a\n");
    const newId = (await store.moveToNewTask(id("a")))!;
    store.endMoveToNewTask(newId);
    expect(await store.cancelMoveToNewTask(newId)).toBe(false);
    expect(store.lists[0].tasks).toHaveLength(2);
  });
});

describe("template placeholders of a changed task", () => {
  const oneTask = async (line: string) => {
    const written = new Map<string, string>();
    const app = { vault: memoryVault(written) } as unknown as ConstructorParameters<typeof TaskStore>[0];
    const store = new TaskStore(app, () => ({ ...DEFAULT_SETTINGS, setCreatedDate: false }));
    setFieldNames(ENGLISH_FIELD_NAMES);
    const task = parse(line);
    store.lists = [{ name: "L", path: "L.md", frontmatter: "", preamble: "", tasks: [task] }];
    const lines = async () => {
      await store.whenSaved();
      return written.get("L.md")!.split("\n").filter((l) => l.startsWith("- "));
    };
    return { store, task, lines };
  };

  // @tg: verifies:: [[openspec:task-file-format#Template placeholders#Placeholder replaced by a value]]
  it("replaces a placeholder with the value that is set, for good", async () => {
    const { store, task, lines } = await oneTask("- [ ] A 📅 {{day}} ⏰ {{time}}");
    await store.update(task.id, { due: "2099-12-01" });
    expect(await lines()).toEqual(["- [ ] A 📅 2099-12-01 ⏰ {{time}}"]);
    await store.update(task.id, { due: null });
    expect(await lines()).toEqual(["- [ ] A ⏰ {{time}}"]);
    await store.edit(task.id, { time: null });
    expect(await lines()).toEqual(["- [ ] A"]);
  });

  it("keeps a placeholder beside goals that are added", async () => {
    const { store, task, lines } = await oneTask("- [ ] A [goal::{{g}}]");
    await store.update(task.id, { goals: ["Ship"] });
    expect(await lines()).toEqual(["- [ ] A [goal::[[Ship]]] [goal::{{g}}]"]);
  });

  it("keeps the placeholders of the next occurrence that belong to it", async () => {
    const { store, task, lines } = await oneTask("- [ ] A 🛫 {{start}} 📅 2099-12-01 ⏰ {{time}} 🔁 every day [estimate::{{e}}] [spent::{{s}}]");
    await store.toggle(task.id);
    expect((await lines())[1]).toBe("- [ ] A 🛫 {{start}} 📅 2099-12-02 ⏰ {{time}} 🔁 every day [estimate::{{e}}]");
  });
});

describe("list appearance in the frontmatter", () => {
  it.each([
    ["teal", "teal"],
    ["Teal", "teal"],
    ["#2563EB", "#2563EB"],
    ["#abc", "#abc"],
    [" #abc ", "#abc"],
    ["red", null],
    ["#12345", null],
    ["2563eb", null],
    [null, null],
    [3, null],
  ])("reads the color %j as %j", (value, expected) => {
    expect(listColorValue(value)).toBe(expected);
  });

  it("gives hex colors an inline --qx-c and theme colors a class", () => {
    expect([listColorClass("teal"), listColorVar("teal")]).toEqual(["c-teal", undefined]);
    expect([listColorClass("#2563eb"), listColorVar("#2563eb")]).toEqual(["", "#2563eb"]);
  });

  it("parses top-level properties and ignores missing or broken blocks", () => {
    expect(parseFrontmatter('---\ncolor: "#2563eb"\nicon: star\n---\n')).toMatchObject({ color: "#2563eb", icon: "star" });
    expect(parseFrontmatter("---\r\ncolor: teal\r\n---\r\n")).toMatchObject({ color: "teal" });
    expect(parseFrontmatter("---\ncolor: #2563eb\n---\n").color).toBeNull();
    expect(parseFrontmatter("")).toEqual({});
    expect(parseFrontmatter("---\nnot yaml\n---\n")).toEqual({});
  });

  it("creates a frontmatter block in the given order", () => {
    expect(setFrontmatterProps("", [["icon", "star"], ["color", yamlScalar("teal")]])).toBe("---\nicon: star\ncolor: teal\n---\n");
  });

  it("replaces existing top-level lines, appends missing ones and keeps every other line byte for byte", () => {
    const fm = "---\n# notes\ntags: [work]\ncolor:   green  # old\n  icon: nested\nkey: |\n  color: inside\n---\n";
    expect(setFrontmatterProps(fm, [["icon", "star"], ["color", yamlScalar("#2563eb")]])).toBe(
      '---\n# notes\ntags: [work]\ncolor: "#2563eb"\n  icon: nested\nkey: |\n  color: inside\nicon: star\n---\n'
    );
  });

  it("does not take a property whose name only starts with the same letters", () => {
    expect(setFrontmatterProps("---\ncolors: x\n---\n", [["color", "teal"]])).toBe("---\ncolors: x\ncolor: teal\n---\n");
  });

  it("keeps CRLF line endings", () => {
    expect(setFrontmatterProps("---\r\na: 1\r\n---\r\n", [["icon", "star"]])).toBe("---\r\na: 1\r\nicon: star\r\n---\r\n");
  });

  it("quotes hex colors only", () => {
    expect([yamlScalar("#abc"), yamlScalar("teal"), yamlScalar("book-open")]).toEqual(['"#abc"', "teal", "book-open"]);
  });
});

describe("TaskStore addTask with subtasks", () => {
  // @tg: verifies:: [[openspec:new-task-dialog#Subtasks in the dialog#One undo step]]
  it("writes the subtasks with the task in one change, parsing each with quick add", async () => {
    const written = new Map<string, string>();
    const app = {
      vault: memoryVault(written),
    };
    const store = new TaskStore(app as never, () => DEFAULT_SETTINGS);
    store.lists = [{ name: "A", path: "T/A.md", frontmatter: "", preamble: "", tasks: [] }] as never;
    const id = await store.addTask("A", "Paint room", undefined, {
      subtasks: [{ title: "Buy paint #shop" }, { title: "  " }, { title: "Tape edges", done: true }],
    });
    const task = store.find(id!)!.task;
    expect(task.children.map((c) => [c.title, c.tags, c.status])).toEqual([
      ["Buy paint", ["shop"], " "],
      ["Tape edges", [], "x"],
    ]);
    expect(task.children[1].completedAt).not.toBeNull();
    await store.whenSaved();
    expect(written.get("T/A.md")).toMatch(/^# A\n\n- \[ \] Paint room.*\n  - \[ \] Buy paint #shop.*\n  - \[x\] Tape edges.*\n$/);
    await store.whenSaved();
    expect(written.size).toBe(1);
    expect((store as unknown as { undoStack: unknown[] }).undoStack).toHaveLength(1);
  });
});
