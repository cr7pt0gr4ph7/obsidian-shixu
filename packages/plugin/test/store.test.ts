import { describe, expect, it } from "vitest";
import { TFile } from "obsidian";
import { DEFAULT_SETTINGS, ENGLISH_FIELD_NAMES } from "#obsidian-plugin/settings/index";
import { TaskStore } from "#obsidian-plugin/store";
import { listColorClass, listColorValue, listColorVar } from "#obsidian-plugin/lists/appearance";
import { isUnscheduled } from "#obsidian-plugin/tasks/dates";
import { recognizedFieldNames, setDayEmoji, setEmojiShorthands, setFieldNames, setInsertSpaceAfterDateEmoji } from "#obsidian-plugin/tasks/format/options";
import { parseFrontmatter, setFrontmatterProps, yamlScalar } from "#obsidian-plugin/tasks/format/frontmatter";
import { collapseBlankLines, firstTaskLine, parseMarkdown, parseTaskSection, serializeTaskSection, serializeTasks } from "#obsidian-plugin/tasks/format/listFile";
import { blankNode } from "#obsidian-plugin/tasks/model";
import { sortByDayOrder } from "#obsidian-plugin/tasks/order";
import { isTaskLine, parseTaskLine, serializeTask } from "#obsidian-plugin/tasks/format/taskLine";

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

describe("parseMarkdown / serializeTasks", () => {
  const md = `- [ ] TTA溶解方案 📅 2026-12-03 ⏰ 09:30 🔁 every month [重要::是]
  > 方案需先和厂家确认
  - 化学药品使用量估算
  - [x] 化验参数清单 ✅ 2026-12-04
- [x] 月度汇报 📅 2026-12-05 ✅ 2026-12-05
`;

  it("parses top-level tasks with their fields, subtasks and notes", () => {
    const tasks = parseMarkdown(md);
    expect(tasks).toHaveLength(2);
    expect(tasks[0]).toMatchObject({ title: "TTA溶解方案", due: "2026-12-03", time: "09:30", repeat: "every month", important: true });
    expect(tasks[0].children).toHaveLength(2);
    expect(tasks[0].children[1].status).toBe("x");
    expect(tasks[0].note[0]).toBe("方案需先和厂家确认");
  });

  it("round-trips through serialization", () => {
    const out = serializeTasks(parseMarkdown(md));
    expect(out).toBe(`- [ ] TTA溶解方案 📅 2026-12-03 ⏰ 09:30 🔁 every month [重要::是]
  > 方案需先和厂家确认
  - [ ] 化学药品使用量估算
  - [x] 化验参数清单 ✅ 2026-12-04
- [x] 月度汇报 📅 2026-12-05 ✅ 2026-12-05
`);
    const again = parseMarkdown(out);
    expect(again.map((x) => [x.title, x.due, x.children.length])).toEqual([
      ["TTA溶解方案", "2026-12-03", 2],
      ["月度汇报", "2026-12-05", 0],
    ]);
  });

  it("generates ids that are unique across lists", () => {
    const a = parseMarkdown("- [ ] A\n  - [ ] A1", "3:");
    const b = parseMarkdown("- [ ] B", "7:");
    expect([a[0].id, a[0].children[0].id, b[0].id]).toEqual(["3:0", "3:1", "7:0"]);
  });

  it("round-trips tags with diacritics", () => {
    const tg = parseMarkdown("- [ ] Ärger klären #Büro #Österreich 📅 2026-12-03");
    expect(tg[0]).toMatchObject({ tags: ["Büro", "Österreich"], title: "Ärger klären", due: "2026-12-03" });
    expect(parseMarkdown(serializeTasks(tg))[0].tags).toEqual(["Büro", "Österreich"]);
  });
});

describe("block ids", () => {
  it.each([
    ["- [ ] a ^id", "a", "id"],
    ["- [ ] a 📅 2026-12-05 ^id-2", "a", "id-2"],
    ["- [ ] a ^id 📅 2026-12-05 #t", "a", "id"],
    ["- [ ] ^only", "", "only"],
    ["- [ ] a 🔁 每周一 ^id", "a", "id"],
    ["- [ ] a 🔁 every week ^id ", "a", "id"],
    ["- [ ] x^2", "x^2", undefined],
    ["- [ ] a ^ b", "a ^ b", undefined],
    ["- [ ] a ^id b", "a ^id b", undefined],
    ["- [ ] a ^under_score", "a ^under_score", undefined],
  ])("reads %s", (line, title, blockId) => {
    const t = parse(line);
    expect([t.title, t.blockId]).toEqual([title, blockId]);
  });

  it("writes the block id last and reads the written line back the same", () => {
    const t = parse("- [x] a ^id ✅ 2026-12-05 [important::yes] #tag 📅 2026-12-04");
    const line = serializeTask(t);
    expect(line.endsWith(" ^id")).toBe(true);
    expect(serializeTask(parse(line))).toBe(line);
  });
});

describe("isUnscheduled: neither a date nor a start date", () => {
  it.each([
    ["- [ ] no dates", true],
    ["- [ ] start only 🛫 2026-12-08", false],
    ["- [ ] date only 📅 2026-12-08", false],
    ["- [ ] scheduled only ⏳ 2026-12-08", false],
    ["- [ ] both 🛫 2026-12-08 📅 2026-12-10", false],
  ])("%s → %s", (line, expected) => {
    expect(isUnscheduled(parse(line))).toBe(expected);
  });
});

describe("task section: notes by the CommonMark list item rules, other text kept", () => {
  const section = (md: string) => {
    const { tasks, texts } = parseTaskSection(md);
    return { tasks, texts, out: serializeTaskSection(tasks, texts) };
  };

  it("reads indented plain text as a note of the task above", () => {
    const [p] = parseMarkdown("- [ ] Parent\n    first note line\n    - [ ] Child");
    expect(p).toMatchObject({ title: "Parent", note: ["first note line"] });
    expect(p.children.map((c) => c.title)).toEqual(["Child"]);
    expect(serializeTasks([p])).toBe("- [ ] Parent\n  > first note line\n  - [ ] Child\n");
  });

  it.each([
    ["a lazy continuation line", "- [ ] a\nremark", ["remark"]],
    ["a lazy line after a note line of text", "- [ ] a\n  > quoted\nlazy", ["quoted", "lazy"]],
    ["nested non-task list items", "- [ ] a\n  * x\n    * y\n  1. z", ["* x", "  * y", "1. z"]],
    ["an indented code block", "- [ ] a\n\n      code\n        deeper", ["    code", "      deeper"]],
    ["a fenced code block with a task line", "- [ ] a\n  ```\n  - [ ] no\n\n\n  ```", ["```", "- [ ] no", "", "", "```"]],
    ["empty lines inside the item", "- [ ] a\n\n  p1\n\n\n  p2\n\n", ["p1", "", "p2"]],
    ["a line with one space of indentation", "- [ ] a\n\n p", []],
  ])("reads %s as the note", (_name, md, note) => {
    const { tasks } = section(md);
    expect(tasks[0].note).toEqual(note);
  });

  it.each([
    ["a paragraph after an empty line", "- [ ] a\n\nSome remark\n- [ ] b"],
    ["a horizontal rule", "- [ ] a\n---\n- [ ] b"],
    ["a heading and text below it", "- [ ] a\n## Later\ntext\n    still text\n- [ ] b"],
    ["an unindented quote", "- [ ] a\n> q\n- [ ] b"],
    ["another kind of list", "- [ ] a\n* star\n1. one\n- [ ] b"],
    ["empty lines", "- [ ] a\n\n- [ ] b"],
    ["a fenced code block with task lines", "- [ ] a\n```\n- [ ] x\n\n\n```\n- [ ] b"],
    ["an unclosed fence at the end", "- [ ] a\n~~~\n- [ ] x"],
  ])("keeps %s unchanged and does not add it to a note", (_name, md) => {
    const { tasks, out } = section(md);
    expect(tasks.flatMap((t) => t.note)).toEqual([]);
    expect(out).toBe(md + "\n");
  });

  it("keeps the task tree after text that ended the list: a deeper task line starts a new top-level task", () => {
    const { tasks } = section("- [ ] a\n---\n  - [ ] c");
    expect(tasks.map((t) => [t.title, t.children.length])).toEqual([["a", 0], ["c", 0]]);
  });

  it("writes text blocks before the task with their original index, and text after the last task at the end", () => {
    const { tasks, texts } = section("- [ ] a\nx\n\n## one\n- [ ] b\n## two\n- [ ] c\n\nfooter");
    expect(texts.map((t) => [t.at, t.lines])).toEqual([[1, ["", "## one"]], [2, ["## two"]], [Infinity, ["", "footer"]]]);
    const [a, b, c] = tasks;
    expect(serializeTaskSection([c, a], texts)).toBe("- [ ] c\n\n## one\n- [ ] a\n  > x\n## two\n\nfooter\n");
    expect(serializeTaskSection([], texts)).toBe("## one\n## two\n\nfooter\n");
    expect(serializeTaskSection([a, b, c], texts)).toBe("- [ ] a\n  > x\n\n## one\n- [ ] b\n## two\n- [ ] c\n\nfooter\n");
  });

  it("collapses runs of empty lines, also where text blocks meet", () => {
    const { tasks, texts } = section("- [ ] a\n\none\n\n- [ ] b\n\ntwo\n\n\n");
    expect(serializeTaskSection([tasks[0]], texts)).toBe("- [ ] a\n\none\n\ntwo\n");
  });

  it.each([
    "- [ ] a\nSome remark\n- [ ] b",
    "- [ ] a\n  > n1\n\n  > n2\n- [ ] b",
    "- [ ] a\n  ```js\n  x\n\n\n  y\n  ```\n- [ ] b",
    "- [ ] a\n  * x\n    * y\n      text of y\n- [ ] b",
    "- [ ] a\n  - [ ] c\n    note of c\n  note of a\n\nfree text\n- [ ] b",
  ])("writes the same text when it saves the written section again: %j", (md) => {
    const once = section(md).out;
    expect(section(once).out).toBe(once);
  });

  it.each([
    ["no tasks", ["intro", "text"], -1],
    ["a task line", ["intro", "- [ ] a"], 1],
    ["a task line in a fenced code block", ["```", "- [ ] x", "```", "- [ ] a"], 3],
  ])("finds the first task line in a file with %s", (_name, lines, idx) => {
    expect(firstTaskLine(lines)).toBe(idx);
  });

  it("collapses empty lines outside code blocks only", () => {
    expect(collapseBlankLines(["a", "", "", "b", "```", "", "", "```", "    c", "", "", "    d", "", "", "e"])).toEqual([
      "a", "", "b", "```", "", "", "```", "    c", "", "", "    d", "", "e",
    ]);
  });
});

describe("horizontal rules are not tasks", () => {
  it("skips horizontal rules", () => {
    const hr = parseMarkdown("- [ ] A\n---\n- [ ] B\n***\n- - -\n___\n  ---\n-----");
    expect(hr.map((x) => x.title)).toEqual(["A", "B"]);
    expect(hr.map((x) => x.note)).toEqual([[], []]);
  });

  it("does not affect regular list items", () => {
    const hr = parseMarkdown("- [ ] A\n  - [ ] A1\n---\n- B\n-[x] C");
    expect(hr).toHaveLength(3);
    expect(hr[0].children).toHaveLength(1);
    expect(hr[1].title).toBe("B");
    expect(hr[2].status).toBe("x");
  });

  it("-foo is not a list item", () => {
    expect(parseMarkdown("-foo")).toHaveLength(0);
  });

  it("isTaskLine", () => {
    expect(isTaskLine("---")).toBe(false);
    expect(isTaskLine("- - -")).toBe(false);
    expect(isTaskLine("- [ ] x")).toBe(true);
    expect(isTaskLine("- x")).toBe(true);
  });
});

describe("configurable Markdown field names", () => {
  it("always recognizes the built-in Chinese field names", () => {
    setFieldNames(ENGLISH_FIELD_NAMES);
    const line = parse("- [ ] 写周报 [重要::是] [紧急::是] [顺延::3]");
    expect(line).toMatchObject({ important: true, urgent: true, postponed: 3, title: "写周报" });
    expect(serializeTask(line)).toBe("- [ ] 写周报 [important::yes] [urgent::yes] [postponed::3]");
  });

  it("supports custom field names", () => {
    setFieldNames({ important: "prio", urgent: "rush", shelved: "aside", proposed: "auto", postponed: "delay", order: "pos", yes: "ja" });
    const line = parse("- [ ] A [prio:: ja] [urgent::true] [delay::2]");
    expect(line).toMatchObject({ important: true, urgent: true, postponed: 2, title: "A" });
    expect(serializeTask(line)).toBe("- [ ] A [prio::ja] [rush::ja] [delay::2]");
  });

  it("does not treat values other than yes as a flag", () => {
    setFieldNames({ important: "prio", urgent: "rush", shelved: "aside", proposed: "auto", postponed: "delay", order: "pos", yes: "ja" });
    const line = parse("- [ ] B [prio::nein]");
    expect(line.important).toBeFalsy();
    expect(line.title).toBe("B [prio::nein]");
  });

  // @tg: verifies:: [[openspec:task-file-format#Configurable field names#A configured name shadows another field's built-in name]]
  it("reads a configured name only as its own field, even if it is another field's built-in name", () => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, important: "urgent", urgent: "other" });
    expect(recognizedFieldNames("important")).toEqual(["urgent", "重要", "important"]);
    expect(recognizedFieldNames("urgent")).toEqual(["other", "紧急"]);
    const flags = (line: string) => {
      const t = parse(line);
      return [t.title, t.important, t.urgent];
    };
    expect(flags("- [ ] a [urgent::yes]")).toEqual(["a", true, false]);
    expect(flags("- [ ] b [important::yes]")).toEqual(["b", true, false]);
    expect(flags("- [ ] c [紧急::yes]")).toEqual(["c", false, true]);
    expect(flags("- [ ] d [other::yes]")).toEqual(["d", false, true]);
  });

  it("shadows built-in names case-insensitively", () => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, important: "prio", urgent: "IMPORTANT" });
    expect(recognizedFieldNames("important")).toEqual(["prio", "重要"]);
    expect(parse("- [ ] a [important::yes]")).toMatchObject({ important: false, urgent: true });
  });

  it("does not let a built-in name of one field shadow another field", () => {
    setFieldNames({ important: "prio", urgent: "rush", shelved: "aside", proposed: "auto", postponed: "delay", order: "pos", yes: "ja" });
    expect(recognizedFieldNames("urgent")).toEqual(["rush", "紧急", "urgent"]);
    expect(recognizedFieldNames("order")).toEqual(["pos", "排序", "order"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Written lines read back the same]]
  it("reads a line written with another field's built-in name back the same", () => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, urgent: "重要", yes: "是" });
    const line = parse("- [ ] a");
    line.urgent = true;
    const written = serializeTask(line);
    expect(written).toBe("- [ ] a [重要::是]");
    expect(parse(written)).toMatchObject({ important: false, urgent: true });
  });

  it.each([
    { important: "urgent", urgent: "important" },
    { important: "紧急", urgent: "重要" },
  ])("keeps every combination of the important and urgent flags with the names $important / $urgent", (names) => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, ...names });
    const tasks = parseMarkdown("- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d\n");
    const combos = [
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ];
    tasks.forEach((t, i) => ([t.important, t.urgent] = combos[i]));
    const reread = parseMarkdown(serializeTasks(tasks));
    expect(reread.map((t) => [t.title, t.important, t.urgent])).toEqual(combos.map((c, i) => ["abcd"[i], ...c]));
  });
});

describe("day view manual sort field [order::n]", () => {
  const custom = { important: "prio", urgent: "rush", shelved: "aside", proposed: "auto", postponed: "delay", order: "pos", yes: "ja" };

  it("uses a custom order field name", () => {
    setFieldNames(custom);
    expect(parse("- [ ] C 📅 2026-12-05 [pos:: 2] [排序::9]")).toMatchObject({ order: 2, title: "C [排序::9]" });
  });

  it("always recognizes the built-in English order field", () => {
    setFieldNames(custom);
    const line = parse("- [ ] D [order::3] #work");
    expect(line).toMatchObject({ order: 3, title: "D", tags: ["work"] });
    expect(serializeTask(line)).toBe("- [ ] D #work [pos::3]");
  });

  it("does not write the field without an order", () => {
    const line = parse("- [ ] E");
    expect(line.order).toBeNull();
    expect(serializeTask(line)).toBe("- [ ] E");
  });

  it("supports fractional order", () => {
    expect(parse("- [ ] F [排序::1.5]").order).toBe(1.5);
  });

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

describe("emoji shorthands ⏫ / 🔺", () => {
  it("are recognized when disabled, and written as fields", () => {
    const line = parse("- [ ] 评审 ⏫ 🔺 📅 2026-12-10");
    expect(line).toMatchObject({ important: true, urgent: true, title: "评审" });
    expect(serializeTask(line)).toBe("- [ ] 评审 📅 2026-12-10 [重要::是] [紧急::是]");
  });

  it("are recognized and written when enabled", () => {
    setEmojiShorthands(true);
    const line = parse("- [ ] 评审 ⏫\uFE0F 🔺 📅 2026-12-10 [顺延::1]");
    expect(line).toMatchObject({ important: true, urgent: true, title: "评审", postponed: 1, due: "2026-12-10" });
    expect(serializeTask(line)).toBe("- [ ] 评审 📅 2026-12-10 ⏫ 🔺 [顺延::1]");
  });

  it("convert between fields and emojis when toggled", () => {
    setEmojiShorthands(true);
    const line = parse("- [ ] 旧 [重要::是]");
    expect(line.important).toBe(true);
    expect(serializeTask(line)).toBe("- [ ] 旧 ⏫");
    setEmojiShorthands(false);
    expect(serializeTask(line)).toBe("- [ ] 旧 [重要::是]");
  });
});

describe("date emoji 📅 / ⏳: both are recognized, the selected one takes precedence and is written", () => {
  it("recognizes ⏳ with the default setting", () => {
    const line = parse("- [ ] C ⏳ 2026-12-9 🔁 every week");
    expect(line).toMatchObject({ due: "2026-12-09", repeat: "every week", title: "C" });
    expect(serializeTask(line)).toBe("- [ ] C 📅 2026-12-09 🔁 every week");
  });

  it("still recognizes 📅 with ⏳ selected", () => {
    setDayEmoji("⏳");
    const line = parse("- [ ] D 📅 2026-12-10");
    expect(line).toMatchObject({ due: "2026-12-10", title: "D" });
    expect(serializeTask(line)).toBe("- [ ] D ⏳ 2026-12-10");
  });

  it("prefers the selected emoji when both are present, and reads 📅 beside ⏳ as the deadline", () => {
    setDayEmoji("⏳");
    const line = parse("- [ ] E 🛫 2026-12-08 📅 2026-12-12 ⏳ 2026-12-10");
    expect(line).toMatchObject({ startDate: "2026-12-08", due: "2026-12-10", deadline: "2026-12-12", title: "E" });
    expect(serializeTask(line)).toBe("- [ ] E 🛫 2026-12-08 ⏳ 2026-12-10 🗓️ 2026-12-12");
  });

  it("ends non-standard repeat rules at ⏳", () => {
    setDayEmoji("⏳");
    expect(parse("- [ ] F 🔁 every other day ⏳ 2026-12-10")).toMatchObject({ repeat: "every other day", due: "2026-12-10" });
  });
});

describe("custom repeat rules and tags", () => {
  it("ends a custom rule at a tag at the end of the line", () => {
    expect(parse("- [ ] a 🔁 每天 #work")).toMatchObject({ title: "a", repeat: "每天", tags: ["work"] });
  });

  it("ends a custom rule at a tag followed by a priority emoji", () => {
    expect(parse("- [ ] a 🔁 每天 #work ⏫")).toMatchObject({ title: "a", repeat: "每天", tags: ["work"], important: true });
  });

  it("keeps the text after the tag in the title", () => {
    expect(parse("- [ ] a 🔁 每天 #work #home 晚上")).toMatchObject({ title: "a 晚上", repeat: "每天", tags: ["work", "home"] });
  });

  it("keeps a # that does not start a tag in the rule", () => {
    expect(parse("- [ ] a 🔁 每周 C# 课 #3")).toMatchObject({ title: "a", repeat: "每周 C# 课 #3", tags: [] });
  });

  it("ends a custom rule at the first tag after a numeric #", () => {
    expect(parse("- [ ] a 🔁 第 #3 节 #课")).toMatchObject({ title: "a", repeat: "第 #3 节", tags: ["课"] });
  });

  it("reads a tag right after 🔁 as a tag", () => {
    expect(parse("- [ ] a 🔁 #work")).toMatchObject({ title: "a", tags: ["work"] });
  });

  it("reads the standard rule before a tag as before", () => {
    expect(parse("- [ ] a 🔁 every 2 weeks #work")).toMatchObject({ title: "a", repeat: "every 2 weeks", tags: ["work"] });
  });

  it("writes the tag before 🔁 and reads the line back the same", () => {
    const first = parse("- [ ] a 🔁 每天 #work");
    const line = serializeTask(first);
    expect(line).toBe("- [ ] a #work 🔁 每天");
    expect(parse(line)).toMatchObject({ title: "a", repeat: "每天", tags: ["work"] });
  });
});

// @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole]]
describe("inline fields the plugin does not know", () => {
  /** What was read besides the title */
  const read = (line: string) => {
    const { id: _id, title: _title, children: _children, ...rest } = parse(line);
    return rest;
  };
  const NOTHING = read("- [ ] a");

  it.each([
    "- [ ] A [slot::⏰ 09:00] b",
    "- [ ] A [x::⏫] b",
    "- [ ] A [x::🔺] [y::📑]",
    "- [ ] A [x::a  b] b",
    "- [ ] A [x:: a\tb ]",
    "- [ ] A [x::➕ 2026-12-01 🛫 2026-12-02 📅 2026-12-03 ⏳ 2026-12-04 🗓️ 2026-12-05 ✅ 2026-12-06 ❌ 2026-12-07]",
    "- [ ] A [x::🔁 every week] b",
    "- [ ] A [x::🔁 每天] b",
    "- [ ] A [x:: #home ] b",
    "- [ ] A [area::#home]",
    "- [ ] A [ref::[[Note]]] [effort::3]",
    "- [ ] A [x::🎯[[a]] ⛔[[b]] 🔗[[c]] ↪️[[d]]]",
    "- [ ] A [x::[[a]] ⏰ 09:00] b",
    "- [ ] A [x::[a] ⏰ 09:00] b",
    "- [ ] A [x::a [important::yes] [goal::[[b]]] [estimate::2h] c]",
    "- [ ] A [x::[link::[[a]]]]",
    "- [ ] A [x::⏰ 09:00] [y::⏫] [z::📅 2026-12-30]",
    "- [ ] [x::⏰ 09:00]",
    "- [ ] A ([x::⏰ 09:00])",
  ])("keeps %s", (line) => {
    expect(read(line)).toEqual(NOTHING);
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Known field with another value]]
  it.each([
    "- [ ] Draft [estimate::by ⏰ 09:00]",
    "- [ ] A [spent::⏫  b]",
    "- [ ] A [important::no ⏫]",
    "- [ ] A [postponed::📅 2026-12-30]",
    "- [ ] A [order::⏰ 09:00]",
    "- [ ] A [goal::[[a]] ⏰ 09:00]",
    "- [ ] A [blockedBy::[[a]] ⛔[[b]]]",
    "- [ ] A [link::[[a]] 🔗[[b]]]",
    "- [ ] A [since::📅 2026-12-30]",
    "- [ ] A [waiting::a [b] ⏰ 09:00]",
  ])("keeps a known field with a value it does not accept: %s", (line) => {
    expect(read(line)).toEqual(NOTHING);
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Time in an unknown field]]
  it("reads no time from a field", () => {
    const line = "- [ ] Call [slot::⏰ 09:00]";
    expect(parse(line)).toMatchObject({ title: "Call [slot::⏰ 09:00]", time: null });
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Date beside the task's date]]
  it("reads the task's date behind a field with another date", () => {
    const line = "- [ ] Draft [review::📅 2026-12-30] 📅 2026-12-21";
    expect(parse(line)).toMatchObject({ title: "Draft [review::📅 2026-12-30]", due: "2026-12-21" });
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Priority in an unknown field]]
  it("reads no priority from a field", () => {
    expect(parse("- [ ] Draft [level::⏫]")).toMatchObject({ title: "Draft [level::⏫]", important: false });
  });

  // @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Unknown field after a custom repeat rule]]
  it("ends a repeat rule before a field", () => {
    expect(parse("- [ ] Draft 🔁 每天 [effort::3]")).toMatchObject({ title: "Draft [effort::3]", repeat: "每天" });
    expect(parse("- [ ] Draft 🔁 每天[x::⏫] #work")).toMatchObject({ title: "Draft [x::⏫]", repeat: "每天", important: false, tags: ["work"] });
    expect(parse("- [ ] Draft 🔁 every week [x::on Sunday]")).toMatchObject({ title: "Draft [x::on Sunday]", repeat: "every week" });
  });

  // @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole#Attributes around unknown fields]]
  it("reads the attributes around fields", () => {
    expect(parse("- [ ] A #work [x::#a  ⏫] b [estimate::2h] ⏰ 9:30")).toMatchObject({ title: "A [x::#a  ⏫] b", tags: ["work"], estimate: 120, time: "09:30", important: false });
    expect(parse("- [ ] A #work[x::#a  ⏫]  b [estimate::2h] ⏰ 9:30 [y::⏰ 08:00] [goal::[[x]]] [blockedBy::[[a]], [[b]]] 🔗https://example.com/a[z::1] ^id1")).toMatchObject({
      title: "A [x::#a  ⏫] b [y::⏰ 08:00] [z::1]",
      tags: ["work"],
      estimate: 120,
      time: "09:30",
      goals: ["x"],
      blockedBy: ["a", "b"],
      links: [{ type: "link", target: "https://example.com/a" }],
      important: false,
      blockId: "id1",
    });
  });

  it("reads links whose text looks like a field as before", () => {
    expect(parse("- [ ] A 🎯[[a::b]] ⛔[[c::d]] 🔗[e::f](https://example.com)")).toMatchObject({
      title: "A",
      goals: ["a::b"],
      blockedBy: ["c::d"],
      links: [{ type: "link", target: "[e::f](https://example.com)" }],
    });
  });

  it("reads an unclosed field as ordinary text", () => {
    expect(parse("- [ ] A [slot::⏰ 09:00")).toMatchObject({ title: "A [slot::", time: "09:00" });
    expect(parse("- [ ] A [slot::b [goal::[[x]]]")).toMatchObject({ title: "A [slot::b", goals: ["x"] });
  });

  it("follows the configured names", () => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, estimate: "effort" });
    expect(parse("- [ ] A [effort::2h]")).toMatchObject({ title: "A", estimate: 120 });
    expect(parse("- [ ] A [effort::⏰ 09:00]")).toMatchObject({ title: "A [effort::⏰ 09:00]", time: null });
  });
});

// @tg: verifies:: [[openspec:task-file-format#Links are kept whole]]
describe("links on a task line", () => {
  it.each([
    "- [ ] Read [[Plan 📅 2026-12-03]]",
    "- [ ] Read [[Plan 📅 2026-12-03]] 📅 2026-12-10",
    "- [ ] Read [[a  ⏫#b 🔁 every day|c ⏰ 09:00]] #work",
    '- [ ] Read [a [important::yes]  b](https://example.com "⏰ 09:00  c")',
    "- [ ] Read [a](<b 🔺.md>) https://example.com/📅2026-12-03",
  ])("writes %s unchanged", (line) => {
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Links are kept whole#Time in the link of a blocker]]
  it("keeps the text in the link of a blocker", () => {
    expect(parse("- [ ] Book ⛔[[Call ⏰ 09:30]]")).toMatchObject({ title: "Book", time: null, blockedBy: ["Call ⏰ 09:30"] });
  });
});

// @tg: verifies:: [[openspec:task-file-format#Template placeholders]]
describe("template placeholders {{…}}", () => {
  // @tg: verifies:: [[openspec:task-file-format#Template placeholders#Placeholder as a time]]
  it("reads a placeholder as the time", () => {
    const line = "- [ ] Call ⏰ {{time+5m}}";
    expect(parse(line)).toMatchObject({ title: "Call", time: null, placeholders: { time: "{{time+5m}}" } });
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Template placeholders#Placeholder as a field value]]
  it("reads a placeholder as the value of a field", () => {
    setFieldNames(ENGLISH_FIELD_NAMES);
    const t = parse("- [ ] Call [estimate:: {{datesomething*3}}]");
    expect(t).toMatchObject({ title: "Call", estimate: 0, placeholders: { estimate: "{{datesomething*3}}" } });
    expect(serializeTask(t)).toBe("- [ ] Call [estimate::{{datesomething*3}}]");
  });

  it("reads and writes a placeholder for every attribute", () => {
    setFieldNames(ENGLISH_FIELD_NAMES);
    const line =
      "- [ ] A ➕ {{a}} 🛫 {{b}} 📅 {{c}} 🗓️ {{d}} ⏰ {{e}} 🔁 {{f}} [important::{{g}}] [urgent::{{h}}] [shelved::{{i}}] [proposed::{{j}}] [postponed::{{k}}] [order::{{l}}]" +
      " [goal::{{m}}] [blockedBy::{{n}}] [waiting::{{o}}] [since::{{p}}] [estimate::{{q}}] [spent::{{r}}] [source::{{s}}] [link::{{t}}] ✅ {{u}} ^id1";
    const t = parse(line);
    expect(t.title).toBe("A");
    expect(t.placeholders).toEqual({
      createdAt: "{{a}}", startDate: "{{b}}", due: "{{c}}", deadline: "{{d}}", time: "{{e}}", repeat: "{{f}}", important: "{{g}}", urgent: "{{h}}",
      shelved: "{{i}}", proposed: "{{j}}", postponed: "{{k}}", order: "{{l}}", goals: "{{m}}", blockedBy: "{{n}}", waiting: "{{o}}", since: "{{p}}",
      estimate: "{{q}}", spent: "{{r}}", source: "{{s}}", link: "{{t}}", completedAt: "{{u}}",
    });
    expect(t).toMatchObject({ due: null, important: false, goals: [], blockedBy: [], waiting: [], links: [], repeat: null, order: null });
    expect(serializeTask(t)).toBe(line);
  });

  it("reads and writes placeholders after the emoji shorthands", () => {
    setEmojiShorthands(true);
    const line = "- [ ] A 🎯{{a}} ⛔{{b}} ↪️{{c}} 🔗{{d}}";
    expect(parse(line)).toMatchObject({ title: "A", placeholders: { goals: "{{a}}", blockedBy: "{{b}}", source: "{{c}}", link: "{{d}}" } });
    expect(serializeTask(parse(line))).toBe(line);
  });

  // @tg: verifies:: [[openspec:task-file-format#Template placeholders#Nothing read from inside a placeholder]]
  it.each([
    "- [ ] Call {{ ⏰ 09:00 #home  [important::yes] }} b",
    "- [ ] A {{ 📅 2026-12-30 ] ⏫ }}",
    "- [ ] A [x:: {{ ] ⏰ 09:00 }}] b",
    "- [ ] {{ [goal::[[x]]] 🔗[[y]] 🔁 every week }}",
    "- [ ] A {{ ^id }}",
    "- [ ] A #{{tag}}",
    "- [ ] A ⏰ {{hour}}:30",
    "- [ ] A 📅 2026-12-{{day}}",
    "- [ ] A 📅 2026-12-1{{day}}",
    "- [ ] A [estimate::{{n}}h]",
    "- [ ] A [since::{{x}}]",
  ])("keeps %s", (line) => {
    const t = parse(line);
    expect(t).toMatchObject({ title: line.slice(6), time: null, due: null, tags: [], important: false, goals: [], links: [], repeat: null });
    expect(t.placeholders).toBeUndefined();
    expect(serializeTask(t)).toBe(line);
  });

  it("keeps placeholders inside values that are text", () => {
    setFieldNames(ENGLISH_FIELD_NAMES);
    const line = "- [ ] A 🔁 every {{n  * 2}} days [goal::[[Goal {{y}}]]] [blockedBy::[[{{l}}#^b]]] [waiting::Bob, {{a, b}}] [link::https://e.com/{{p q}}]";
    expect(parse(line)).toMatchObject({
      title: "A", repeat: "every {{n  * 2}} days", goals: ["Goal {{y}}"], blockedBy: ["{{l}}#^b"], waiting: ["Bob", "{{a, b}}"], links: [{ target: "https://e.com/{{p q}}" }],
    });
    expect(serializeTask(parse(line))).toBe(line);
  });

  it("reads placeholders beside real values", () => {
    setDayEmoji("⏳");
    expect(parse("- [ ] A ⏳ {{x}} 📅 2026-12-01")).toMatchObject({ title: "A", due: null, deadline: "2026-12-01", placeholders: { due: "{{x}}" } });
    for (const line of ["- [ ] A ⏳ {{x}} ⏳ 2026-12-01", "- [ ] A [estimate::2h] [estimate::{{x}}]", "- [ ] A [goal::{{x}}] [goal::{{y}}] [goal::[[z]]]", "- [ ] A ⏰ 09:00 ⏰ {{x}}"]) {
      const once = serializeTask(parse(line));
      for (const part of line.slice(8).match(/\{\{.\}\}|2026-12-01|2h|\[\[z\]\]|09:00/g)!) expect(once).toContain(part);
    }
  });

  it("reads an unclosed placeholder as ordinary text", () => {
    expect(parse("- [ ] A {{ ⏰ 09:00")).toMatchObject({ title: "A {{", time: "09:00" });
  });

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

describe("continuations of standard repeat rules", () => {
  it.each([
    "every month on the 15th",
    "every week on Sunday",
    "every week on Tuesday, Friday",
    "every tuesday",
    "every month on the last",
    "every month on the 2nd last Friday",
    "every 6 months on the 2nd Wednesday",
    "every month on the 1st and 15th",
    "every year in January on the 15th",
    "every day at 9",
    "every day when done",
    "every 10 days for 5 times when done",
    "every week until June 30, 2027",
    "every week until 2027-06-30",
  ])("keeps %s whole, before and after the date", (rule) => {
    const line = `- [ ] Rent 📅 2026-12-15 🔁 ${rule}`;
    expect(parse(line)).toMatchObject({ title: "Rent", repeat: rule });
    expect(serializeTask(parse(line))).toBe(line);
    expect(serializeTask(parse(`- [ ] Rent 🔁 ${rule} 📅 2026-12-15`))).toBe(line);
  });

  it("lower-cases only the standard rule", () => {
    expect(parse("- [ ] a 🔁 Every Week On Sunday")).toMatchObject({ title: "a", repeat: "every week On Sunday" });
  });

  it.each([
    ["#home", { tags: ["home"] }],
    ["⏫", { important: true }],
    ["⏰ 09:00", { time: "09:00" }],
    ["🗓️ 2026-12-20", { deadline: "2026-12-20" }],
    ["[order::3]", { order: 3 }],
    ["✅ 2026-12-05", { completedAt: "2026-12-05" }],
    ["^id", { blockId: "id" }],
  ])("ends the rule at %s", (marker, attributes) => {
    expect(parse(`- [ ] a 🔁 every month on the 15th ${marker}`)).toMatchObject({ title: "a", repeat: "every month on the 15th", ...attributes });
  });

  it.each([
    ["every week Foo", "every week", "a Foo"],
    ["every week on Sunday Foo", "every week on Sunday", "a Foo"],
    ["every day on the way home", "every day", "a on the way home"],
    ["every day in the morning", "every day", "a in the morning"],
    ["every week on Sundae", "every week", "a on Sundae"],
    ["every week for Anna", "every week", "a for Anna"],
    ["every week until noon", "every week", "a until noon"],
    ["every day when tired", "every day", "a when tired"],
  ])("reads other words after the rule as title text: %s", (text, repeat, title) => {
    expect(parse(`- [ ] a 🔁 ${text}`)).toMatchObject({ title, repeat });
  });

  it.each(["📅 2026-12-15", "⏫", "[order::3]", "#home"])("leaves text behind %s in the title", (marker) => {
    expect(parse(`- [ ] a 🔁 every week ${marker} on Sunday`)).toMatchObject({ title: "a on Sunday", repeat: "every week" });
  });
});

describe("created date ➕", () => {
  it("is parsed and written before the other dates", () => {
    const line = parse("- [ ] C #tag ➕ 2026-02-08 🛫 2026-02-09 📅 2026-02-10");
    expect(line).toMatchObject({ createdAt: "2026-02-08", startDate: "2026-02-09", title: "C" });
    expect(serializeTask(line)).toBe("- [ ] C #tag ➕ 2026-02-08 🛫 2026-02-09 📅 2026-02-10");
  });

  it("is recognized without a space", () => {
    expect(parse("- [ ] D ➕2026-02-08").createdAt).toBe("2026-02-08");
  });
});

describe("space after date and time emojis", () => {
  const spaced = "- [x] E ➕ 2026-02-08 🛫 2026-02-09 📅 2026-02-10 ⏰ 09:30 ✅ 2026-02-11";
  const compact = "- [x] E ➕2026-02-08 🛫2026-02-09 📅2026-02-10 ⏰09:30 ✅2026-02-11";
  const doubleSpaced = "- [x] E ➕  2026-02-08 🛫  2026-02-09 📅  2026-02-10 ⏰  09:30 ✅  2026-02-11";

  it.each([spaced, compact, doubleSpaced])("recognizes %s", (line) => {
    expect(parse(line)).toMatchObject({
      title: "E",
      createdAt: "2026-02-08",
      startDate: "2026-02-09",
      due: "2026-02-10",
      time: "09:30",
      completedAt: "2026-02-11",
    });
  });

  it("recognizes ❌ without a space", () => {
    expect(parse("- [-] F ❌2026-02-11").completedAt).toBe("2026-02-11");
  });

  it("writes without a space when disabled", () => {
    setInsertSpaceAfterDateEmoji(false);
    expect(serializeTask(parse(spaced))).toBe(compact);
    expect(serializeTask(parse("- [-] F ❌ 2026-02-11"))).toBe("- [-] F ❌2026-02-11");
  });

  it("writes with a space when enabled", () => {
    expect(serializeTask(parse(compact))).toBe(spaced);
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
