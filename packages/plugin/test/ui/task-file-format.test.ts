// @vitest-environment jsdom
// UI tests for openspec/specs/task-file-format/spec.md
import { describe, expect, it, vi } from "vitest";
import { EMOJIS, FIELDS } from "../emojiFields";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import type { Harness, SetupOptions } from "./harness";
import { TASKS, setup, text } from "./harness";
import { FILLER } from "./helpers";
import { openSettings, settingRow } from "./settings-page";

/** The All view, showing completed tasks; overdue dates are kept as they are written */
const ALL = { defaultSection: "all" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
const EN_FIELDS = { important: "important", urgent: "urgent", shelved: "shelved", proposed: "proposed", postponed: "postponed", order: "order", yes: "yes" };

/** Boot with the list Home holding `content` (task section) in the All view */
function boot(content: string, opts: SetupOptions = {}) {
  return setup({ ...opts, files: { Home: content, ...(opts.files ?? {}) }, settings: { ...ALL, ...(opts.settings ?? {}) } });
}

/** Obsidian's interface languages, for tests of a new installation */
const LANGUAGES = [
  { obsidian: "English", language: "en" as const },
  { obsidian: "Chinese", language: "zh" as const },
];

/**
 * Run `check` on a new installation (no settings file) in Obsidian set to `language`, with the list Home holding
 * `content` and a filler task, opened from the sidebar. The initial settings follow the interface language when the
 * settings module loads, so the plugin is loaded anew. `save` saves Home through the view and returns its task
 * lines without the filler.
 */
async function newInstall(language: "en" | "zh", content: string, check: (h: Harness, save: () => Promise<string[]>) => Promise<void>) {
  localStorage.setItem("language", language);
  vi.resetModules();
  try {
    const fresh: typeof import("./harness") = await import("./harness");
    const { DEFAULT_SETTINGS } = await import("#obsidian-plugin/settings/index");
    const path = `${DEFAULT_SETTINGS.folder}/Home.md`;
    const h = await fresh.setup({ lang: language, files: { [path]: `# Home\n\n${content}\n- [ ] ${FILLER}\n` }, rawData: undefined });
    try {
      await h.click(h.railItem("Home"));
      await check(h, async () => {
        await h.click(h.$(".qx-circle", h.row(FILLER))!);
        return h.lines(path).filter((l) => !l.includes(FILLER));
      });
    } finally {
      for (const leaf of [...h.app.workspace.leaves]) await leaf.detach();
      h.plugin.onunload();
    }
  } finally {
    localStorage.removeItem("language");
    vi.resetModules();
  }
}

/** All tasks of a list, subtasks included, in file order */
function allTasks(h: Harness, list = "Home"): TaskNode[] {
  const out: TaskNode[] = [];
  const walk = (ts: TaskNode[]) => ts.forEach((t) => (out.push(t), walk(t.children)));
  walk(h.store.list(list)!.tasks);
  return out;
}

/** The task titled `title`, after checking that the view shows a row for it */
function task(h: Harness, title: string, list = "Home"): TaskNode {
  expect(h.queryRow(title)).not.toBeNull();
  const t = allTasks(h, list).find((x) => x.title === title);
  if (!t) throw new Error(`No task "${title}"`);
  return t;
}

/** Complete the filler task in the view, so the plugin saves Home, and return the file's task lines without it */
async function save(h: Harness) {
  await h.click(h.$(".qx-circle", h.row(FILLER))!);
  return h.lines("Home").filter((l) => !l.includes(FILLER));
}

/** Read `lines` (and a filler task) from Home, save the list through the view and return what was written */
async function roundTrip(lines: string, opts: SetupOptions = {}) {
  const h = await boot(`${lines}\n- [ ] ${FILLER}`, opts);
  return save(h);
}

const m = (h: Harness) => h.modal.contentEl;

/** Create the task `title` in the "New task" dialog */
async function create(h: Harness, title: string) {
  await h.click(h.$(".qx-header-add")!);
  await h.advance(30);
  await h.type(m(h).querySelector(".qx-add-title-inp") as HTMLInputElement, title);
  await h.click(h.button("Create task", m(h)));
  expect(h.modals).toHaveLength(0);
}

/** A setting under "Folders & files", or on the page `page` linked there */
const setting = (h: Harness, name: string, ...page: string[]) => settingRow(openSettings(h, "Folders & files", ...page), name);

/** The input of a setting on the "Field names" page */
const settingInput = (h: Harness, name: string) => setting(h, name, "Field names").querySelector("input:not([type=checkbox])") as HTMLInputElement;

describe("task file format", () => {
  describe("list file layout", () => {
    // @tg: verifies:: [[openspec:task-file-format#List file layout#Writing a list without frontmatter or preamble]]
    it("writes the heading, an empty line and the tasks", async () => {
      const h = await setup({ files: { [`${TASKS}/Home.md`]: `# Home\n- [ ] a\n- [ ] ${FILLER}\n` }, settings: ALL });
      await h.contextmenu(h.row(FILLER).querySelector(":scope > .qx-task-line")!);
      await h.chooseMenu("Delete");
      expect(h.file("Home")).toBe("# Home\n\n- [ ] a\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#List file layout#List in a subfolder]]
    it("writes the heading # Projects for the list Work/Projects", async () => {
      const h = await setup({ files: { [`${TASKS}/Work/Projects.md`]: `# Old\n- [ ] a\n- [ ] ${FILLER}\n` }, settings: ALL });
      await h.contextmenu(h.row(FILLER).querySelector(":scope > .qx-task-line")!);
      await h.chooseMenu("Delete");
      expect(h.file(`${TASKS}/Work/Projects.md`)).toBe("# Projects\n\n- [ ] a\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#List file layout#Writing a list with frontmatter and preamble]]
    it("keeps the frontmatter and the preamble unchanged when saving the list", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: `---\nicon: briefcase\n---\n# Work\n\nNotes about this list\n\n- [ ] Prepare review\n- [ ] ${FILLER}\n` }, settings: ALL });
      await h.click(h.$(".qx-circle", h.row(FILLER))!);
      expect(h.file("Work")).toBe(`---\nicon: briefcase\n---\n# Work\n\nNotes about this list\n\n- [ ] Prepare review\n- [x] ${FILLER} ✅ 2026-12-05\n`);
    });

    // @tg: verifies:: [[openspec:task-file-format#List file layout]]
    it("changes only the icon and color lines of the frontmatter when an appearance is applied", async () => {
      const fm = "---\naliases: [W]\ncolor: green # old\nicon:   rocket\ncssclasses:\n  - wide\n---\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: `${fm}# Work\n\n- [ ] a\n` }, settings: { ...ALL, storeListAppearanceInFrontmatter: true } });
      await h.contextmenu(h.$('.qx-rail-lists [data-rail-key="lists:list:Work"]')!);
      await h.chooseMenu("Edit list");
      await h.click(h.modal.contentEl.querySelector(".qx-appear-swatch.c-teal")!);
      await h.click(h.button("Apply", h.modal.contentEl));
      // The icon was not changed in the dialog, so its line is left as it was
      expect(h.file("Work")).toBe("---\naliases: [W]\ncolor: teal\nicon:   rocket\ncssclasses:\n  - wide\n---\n# Work\n\n- [ ] a\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#List file layout#Wrong heading is replaced]]
    it("replaces a heading that does not match the list name", async () => {
      const h = await boot(`# Old name\n\n- [ ] a\n- [ ] ${FILLER}\n`);
      await save(h);
      expect(h.file("Home")!.split("\n")[0]).toBe("# Home");
      expect(h.file("Home")).not.toContain("Old name");
    });
    // @tg: verifies:: [[openspec:task-file-format#List file layout#Text between tasks written in place]]
    it("writes the text outside tasks between the tasks", async () => {
      const h = await boot(`- [ ] a\n\nLater:\n- [ ] b\n- [ ] ${FILLER}`);
      await save(h);
      expect(h.file("Home")).toBe(`# Home\n\n- [ ] a\n\nLater:\n- [ ] b\n- [x] ${FILLER} ✅ 2026-12-05\n`);
    });
  });

  describe("reading the task section", () => {
    // @tg: verifies:: [[openspec:task-file-format#Reading the task section#Frontmatter, heading and preamble]]
    it("keeps the frontmatter, drops the heading and keeps the text before the first task as the preamble", async () => {
      const h = await setup({ files: { [`${TASKS}/T.md`]: "---\na: 1\n---\n# T\npre\n- [ ] x\n" }, settings: ALL });
      const list = h.store.list("T")!;
      expect(list.frontmatter).toBe("---\na: 1\n---\n");
      expect(list.preamble).toBe("pre");
      expect(list.tasks.map((t) => t.title)).toEqual(["x"]);
      expect(h.titles()).toEqual(["x"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Reading the task section#Text after the first task]]
    it("reads tasks after a line of text and does not add the text to the preamble", async () => {
      const h = await setup({ files: { [`${TASKS}/T.md`]: "# T\n- [ ] a\nSome text\n- [ ] b\n" }, settings: ALL });
      const list = h.store.list("T")!;
      expect(list.tasks.map((t) => t.title)).toEqual(["a", "b"]);
      expect(list.preamble).not.toContain("Some text");
      expect(h.titles()).toEqual(["a", "b"]);
      expect(list.tasks[0].note).toEqual(["Some text"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Reading the task section#File without tasks]]
    it("keeps the text of a file without tasks as the preamble", async () => {
      const h = await setup({ files: { [`${TASKS}/T.md`]: "# T\n\nSome text\n" }, settings: ALL });
      const list = h.store.list("T")!;
      expect(list.preamble.trim()).toBe("Some text");
      expect(list.tasks).toEqual([]);
      expect(h.titles()).toEqual([]);
    });
  });

  describe("task lines", () => {
    // @tg: verifies:: [[openspec:task-file-format#Task lines#Box without a space]]
    it("reads -[ ] a as the open task a", async () => {
      const h = await boot("-[ ] a");
      expect(task(h, "a").status).toBe(" ");
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Status boxes]]
    it("reads [ ] and no box as open, [x] and [X] as completed and [-] as failed", async () => {
      const h = await boot("- [ ] a\n- [x] b\n- [X] c\n- [-] d\n- e");
      expect(allTasks(h).map((t) => [t.title, t.status])).toEqual([
        ["a", " "],
        ["b", "x"],
        ["c", "x"],
        ["d", "-"],
        ["e", " "],
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Bare dash]]
    it("reads a bare dash as an open task with an empty title", async () => {
      const h = await boot("-");
      expect(allTasks(h).map((t) => [t.title, t.status])).toEqual([["", " "]]);
      expect(h.titles()).toEqual([""]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Other horizontal rules]]
    it("does not read *** or ___ as tasks", async () => {
      const h = await boot("- [ ] a\n***\n___");
      expect(allTasks(h).map((t) => t.title)).toEqual(["a"]);
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Horizontal rule]]
    it.each(["---", "- - -"])("does not read %s as a task", async (rule) => {
      const h = await boot(`- [ ] a\n\n${rule}\n\n- [ ] b`);
      expect(allTasks(h).map((t) => t.title)).toEqual(["a", "b"]);
      expect(h.titles()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Task line in a code block]]
    it("does not read a task line in a fenced code block as a task and keeps the block", async () => {
      const h = await boot(`- [ ] a\n\n\`\`\`\n- [ ] example\n\`\`\`\n- [ ] ${FILLER}`);
      expect(allTasks(h).map((t) => t.title)).toEqual(["a", FILLER]);
      expect(await save(h)).toEqual(["- [ ] a", "```", "- [ ] example", "```"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Code block before the first task]]
    it("keeps a code block with a task line before the first task as the preamble", async () => {
      const h = await setup({ files: { [`${TASKS}/T.md`]: "# T\n```\n- [ ] example\n```\n- [ ] a\n" }, settings: ALL });
      const list = h.store.list("T")!;
      expect(list.preamble).toBe("```\n- [ ] example\n```");
      expect(list.tasks.map((t) => t.title)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Task lines#Indented task line]]
    it("reads an indented - [x] line as a completed task", async () => {
      const h = await boot("- [ ] p\n  - [x] b");
      const b = allTasks(h).find((t) => t.title === "b")!;
      expect(b.status).toBe("x");
      expect(h.store.list("Home")!.tasks[0].children).toContain(b);
    });
  });

  describe("date attributes", () => {
    // @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line#Created date]]
    it("reads ➕ as the created date and removes it from the title", async () => {
      const h = await boot("- [ ] a ➕ 2026-12-01");
      expect(task(h, "a").createdAt).toBe("2026-12-01");
    });

    // @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line#Scheduled emoji as date]]
    it("reads ⏳ as the date while 📅 is selected", async () => {
      const h = await boot("- [ ] a ⏳ 2026-12-03", { settings: { dayEmoji: "📅" } });
      expect(task(h, "a").due).toBe("2026-12-03");
    });

    // @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line#Attributes in any order]]
    it("reads the date attributes in any order", async () => {
      const h = await boot("- [ ] t ⏰ 10:00 📅 2026-12-03 🛫 2026-12-02 ➕ 2026-12-01");
      expect(task(h, "t")).toMatchObject({ createdAt: "2026-12-01", startDate: "2026-12-02", due: "2026-12-03", time: "10:00" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line#Whitespace collapsed]]
    it("collapses runs of whitespace in the title", async () => {
      const h = await boot("- [ ] Buy   milk 📅 2026-12-03   today");
      expect(task(h, "Buy milk today").due).toBe("2026-12-03");
    });

    // @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line#Full task line]]
    it("reads every attribute of a full task line and leaves the title", async () => {
      const h = await boot("- [ ] Prepare review #work 🛫 2026-12-08 📅 2026-12-10 ⏰ 14:00 🔁 every week [important::yes] [postponed::2]");
      expect(task(h, "Prepare review")).toMatchObject({
        tags: ["work"],
        startDate: "2026-12-08",
        due: "2026-12-10",
        time: "14:00",
        repeat: "every week",
        important: true,
        urgent: false,
        postponed: 2,
      });
    });
  });

  describe("status and field attributes", () => {
    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes#Priority emojis]]
    it("reads ⏫ as important and 🔺 as urgent", async () => {
      const h = await boot("- [ ] a ⏫ 🔺");
      expect(task(h, "a")).toMatchObject({ important: true, urgent: true });
    });

    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes#Order field]]
    it("reads [order::-1.5] as the manual position", async () => {
      const h = await boot("- [ ] a [order::-1.5]");
      expect(task(h, "a").order).toBe(-1.5);
    });

    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes#Completion date]]
    it("reads ✅ as the completion date of a completed task", async () => {
      const h = await boot("- [x] a ✅ 2026-12-05");
      expect(allTasks(h)[0]).toMatchObject({ title: "a", status: "x", completedAt: "2026-12-05" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes#Failed task date]]
    it("reads ❌ as the completion date of a failed task", async () => {
      const h = await boot("- [-] a ❌ 2026-12-05");
      expect(allTasks(h)[0]).toMatchObject({ title: "a", status: "-", completedAt: "2026-12-05" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes#Links stay in the title]]
    it("leaves a wikilink to a heading and a numeric # in the title", async () => {
      const h = await boot("- [ ] Read [[Note#Section]] #123");
      expect(allTasks(h)[0]).toMatchObject({ title: "Read [[Note#Section]] #123", tags: [] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes#Postponed field]]
    it("reads [postponed::3] as 3 postponed days", async () => {
      const h = await boot("- [ ] a [postponed::3]");
      expect(task(h, "a").postponed).toBe(3);
    });
  });

  describe("attribute value formats", () => {
    // @tg: verifies:: [[openspec:task-file-format#Attribute value formats#One-digit month]]
    it("normalizes a one-digit month, day and hour", async () => {
      const h = await boot("- [ ] a 📅 2026-1-5 ⏰ 9:05");
      expect(task(h, "a")).toMatchObject({ due: "2026-01-05", time: "09:05" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Attribute value formats#Compact dates]]
    it("reads a one-digit day and hour without a space after the emoji", async () => {
      const h = await boot("- [ ] a 📅2026-12-5 ⏰9:30");
      expect(task(h, "a")).toMatchObject({ due: "2026-12-05", time: "09:30" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Attribute value formats#Compact created and start dates]]
    it("reads ➕ and 🛫 without a space before the date", async () => {
      const h = await boot("- [ ] a ➕2026-12-01 🛫2026-12-02");
      expect(task(h, "a")).toMatchObject({ createdAt: "2026-12-01", startDate: "2026-12-02" });
    });
  });

  describe("repeat rule syntax", () => {
    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Upper-case single-period rule]]
    it("reads EVERY WEEKDAY as every weekday", async () => {
      const h = await boot("- [ ] a 🔁 EVERY WEEKDAY");
      expect(task(h, "a").repeat).toBe("every weekday");
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Interval in days]]
    it("reads every 3 days", async () => {
      const h = await boot("- [ ] a 🔁 every 3 days");
      expect(task(h, "a").repeat).toBe("every 3 days");
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Standard rule]]
    it("reads Every 2 Weeks as every 2 weeks", async () => {
      const h = await boot("- [ ] a 🔁 Every 2 Weeks");
      expect(task(h, "a").repeat).toBe("every 2 weeks");
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Custom rule ends at the next marker]]
    it("ends a custom rule at ⏳", async () => {
      const h = await boot("- [ ] a 🔁 每天 ⏳ 2026-12-05");
      expect(task(h, "a")).toMatchObject({ repeat: "每天", due: "2026-12-05" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Custom rule ends at a tag or priority]]
    it("ends a custom rule at a tag followed by ⏫", async () => {
      const h = await boot("- [ ] a 🔁 每天 #work ⏫");
      expect(task(h, "a")).toMatchObject({ repeat: "每天", tags: ["work"], important: true });
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Tag at the end of the line]]
    it("ends a custom rule at a tag at the end of the line and writes the tag before 🔁", async () => {
      const h = await boot(`- [ ] a 🔁 每天 #work\n- [ ] ${FILLER}`);
      expect(task(h, "a")).toMatchObject({ repeat: "每天", tags: ["work"] });
      expect(await save(h)).toEqual(["- [ ] a #work 🔁 每天"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Tag at the end of the line]]
    it("lists the tag, shows the rule without it and keeps it on the next occurrence after an edit in the editor", async () => {
      const h = await boot("- [ ] b");
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] a 📅 2026-12-05 🔁 每天 #work\n");
      await h.advance(1000);
      expect(h.$$(".qx-rail-tags .qx-rail-item").map((e) => text(e.querySelector(".qx-rail-label")))).toEqual(["work"]);
      expect(text(h.$(".qx-meta-rep", h.row("a"))).replace(/^↻\s*/, "")).toBe("每天");
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home").filter((l) => l.startsWith("- [ ] "))).toEqual(["- [ ] a #work 📅 2026-12-06 🔁 每天"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Text after a tag that ends a custom rule]]
    it("keeps the text after the tag in the title", async () => {
      const h = await boot("- [ ] a 🔁 每天 #work 晚上");
      expect(task(h, "a 晚上")).toMatchObject({ repeat: "每天", tags: ["work"] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#`#` that does not start a tag]]
    it("keeps a # inside a word and a numeric # in the rule", async () => {
      const h = await boot("- [ ] a 🔁 每周 C# 课 #3");
      expect(task(h, "a")).toMatchObject({ repeat: "每周 C# 课 #3", tags: [] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Continuation stays with the rule]]
    it("keeps on the 15th with the rule and writes the line back unchanged", async () => {
      const h = await boot(`- [ ] Rent 📅 2026-12-15 🔁 every month on the 15th\n- [ ] ${FILLER}`);
      expect(task(h, "Rent").repeat).toBe("every month on the 15th");
      expect(await save(h)).toEqual(["- [ ] Rent 📅 2026-12-15 🔁 every month on the 15th"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Continuation ends at the next marker or tag]]
    it("ends a rule with continuations at a tag", async () => {
      const h = await boot("- [ ] Rent 🔁 every week on Sunday when done #home 📅 2026-12-15");
      expect(task(h, "Rent")).toMatchObject({ repeat: "every week on Sunday when done", tags: ["home"], due: "2026-12-15" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Other words after a standard rule]]
    it("keeps other words after the rule in the title", async () => {
      const h = await boot("- [ ] a 🔁 every week on Sunday Foo");
      expect(task(h, "a Foo").repeat).toBe("every week on Sunday");
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeat rule syntax#Continuation behind another marker]]
    it("does not take text behind the date into the rule", async () => {
      const h = await boot("- [ ] Rent 🔁 every week 📅 2026-12-15 on Sunday");
      expect(task(h, "Rent on Sunday").repeat).toBe("every week");
    });
  });

  describe("tag recognition", () => {
    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Duplicate tag]]
    it("records a repeated tag once", async () => {
      const h = await boot("- [ ] a #x #x");
      expect(allTasks(h)[0].tags).toEqual(["x"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Allowed characters]]
    it("allows letters, digits, _, -, / and emojis in tags", async () => {
      const h = await boot("- [ ] a #ok_go-1/b #🎉");
      expect(allTasks(h)[0].tags).toEqual(["ok_go-1/b", "🎉"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Numeric tag]]
    it("does not read #2026 as a tag and keeps it in the title", async () => {
      const h = await boot("- [ ] a #2026");
      expect(task(h, "a #2026").tags).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Tag ends at General Punctuation]]
    it("ends a tag at an em dash", async () => {
      const h = await boot("- [ ] a #tag—more");
      expect(allTasks(h)[0].tags).toEqual(["tag"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Tag ends at punctuation]]
    it("ends a tag at a comma", async () => {
      const h = await boot("- [ ] a #tag, more");
      expect(allTasks(h)[0].tags).toEqual(["tag"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Unicode and nested tags]]
    it("reads tags with umlauts, Chinese characters and /", async () => {
      const h = await boot("- [ ] a #Übung #项目/化学");
      expect(task(h, "a").tags).toEqual(["Übung", "项目/化学"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#`#` inside a word]]
    it("does not read a # inside a word as a tag", async () => {
      const h = await boot("- [ ] see page#3\n- [ ] see page#three");
      expect(allTasks(h).map((t) => [t.title, t.tags])).toEqual([
        ["see page#3", []],
        ["see page#three", []],
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#Tag at the start]]
    it("reads a tag at the start of the text", async () => {
      const h = await boot("- [ ] #urgent call");
      expect(allTasks(h)[0].tags).toEqual(["urgent"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Tag recognition#`#` inside a link]]
    it("does not take tags out of links", async () => {
      const h = await boot("- [ ] a [[Note #Heading]] [b #c](https://example.com) #tag");
      expect(allTasks(h)[0]).toMatchObject({ title: "a [[Note #Heading]] [b #c](https://example.com)", tags: ["tag"] });
    });
  });

  describe("subtasks and note lines", () => {
    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Nested tasks and notes]]
    it("reads a > line as a note and a deeper task line as a subtask", async () => {
      const h = await boot("- [ ] Parent\n  > first note line\n  - [ ] Child");
      expect(task(h, "Parent").note).toEqual(["first note line"]);
      expect(task(h, "Parent").children.map((c) => c.title)).toEqual(["Child"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Indented plain text is a note]]
    it("reads indented plain text as a note and writes it as a > line", async () => {
      const h = await boot(`- [ ] Parent\n    first note line\n    - [ ] Child\n- [ ] ${FILLER}`);
      expect(task(h, "Parent").note).toEqual(["first note line"]);
      expect(task(h, "Parent").children.map((c) => c.title)).toEqual(["Child"]);
      expect(await save(h)).toEqual(["- [ ] Parent", "  > first note line", "  - [ ] Child"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Lazy continuation line]]
    it("reads an unindented line of text directly below a task line as its note", async () => {
      const h = await boot(`- [ ] a\nSome remark\n- [ ] b\n- [ ] ${FILLER}`);
      expect(task(h, "a").note).toEqual(["Some remark"]);
      expect(await save(h)).toEqual(["- [ ] a", "  > Some remark", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Nested list items that are not tasks]]
    it("reads nested list items that are not tasks as notes and keeps their nesting", async () => {
      const h = await boot(`- [ ] a\n  * x\n    * y\n- [ ] b\n- [ ] ${FILLER}`);
      expect(task(h, "a").note).toEqual(["* x", "  * y"]);
      expect(allTasks(h).map((t) => t.title)).toEqual(["a", "b", FILLER]);
      expect(await save(h)).toEqual(["- [ ] a", "  > * x", "  >   * y", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Tab indentation]]
    it("reads a tab-indented task line as a subtask", async () => {
      const h = await boot("- [ ] p\n\t- [ ] c");
      expect(h.store.list("Home")!.tasks.map((t) => [t.title, t.children.map((c) => c.title)])).toEqual([["p", ["c"]]]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Note after a subtask]]
    it("adds a note line indented to the parent's content after a subtask to the parent", async () => {
      const h = await boot(`- [ ] a\n  - [ ] c\n  > n\n- [ ] ${FILLER}`);
      const [a] = h.store.list("Home")!.tasks;
      expect(a.note).toEqual(["n"]);
      expect(a.children[0]).toMatchObject({ title: "c", note: [] });
      expect(await save(h)).toEqual(["- [ ] a", "  > n", "  - [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Note of a subtask]]
    it("adds a note line indented to the subtask's content to the subtask", async () => {
      const h = await boot("- [ ] a\n  - [ ] c\n    > n");
      const [a] = h.store.list("Home")!.tasks;
      expect(a.note).toEqual([]);
      expect(a.children[0]).toMatchObject({ title: "c", note: ["n"] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Note lines after an empty line]]
    it("keeps one empty note line between note lines and writes it as an empty line", async () => {
      const h = await boot(`- [ ] p\n  > n1\n\n\n  > n2\n- [ ] ${FILLER}`);
      expect(task(h, "p").note).toEqual(["n1", "", "n2"]);
      await save(h);
      expect(h.file("Home")).toContain("- [ ] p\n  > n1\n\n  > n2\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Empty line in a code block of a note]]
    it("writes an empty line in a code block of a note as >, keeping the block in one quote", async () => {
      const h = await boot(`- [ ] p\n  > ~~~\n  > a\n\n  > b\n  > ~~~\n- [ ] ${FILLER}`);
      expect(task(h, "p").note).toEqual(["~~~", "a", "", "b", "~~~"]);
      expect(await save(h)).toEqual(["- [ ] p", "  > ~~~", "  > a", "  >", "  > b", "  > ~~~"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Callout after note text]]
    it("starts a new quote for a callout that follows other note text", async () => {
      const h = await boot(`- [ ] p\n    some text\n    > [!TIP] Hint\n- [ ] ${FILLER}`);
      expect(task(h, "p").note).toEqual(["some text", "[!TIP] Hint"]);
      await save(h);
      expect(h.file("Home")).toContain("- [ ] p\n  > some text\n\n  > [!TIP] Hint\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#HTML block ends the task]]
    it("does not read an HTML block line below a task line as its note, and keeps it", async () => {
      const h = await boot(`- [ ] a\n</details>\n- [ ] b\n- [ ] ${FILLER}`);
      expect(task(h, "a").note).toEqual([]);
      expect(await save(h)).toEqual(["- [ ] a", "</details>", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Unindented quote ends the task]]
    it("does not read an unindented > line below a task as its note, and keeps it", async () => {
      const h = await boot(`- [ ] a\n> quote\n- [ ] b\n- [ ] ${FILLER}`);
      expect(task(h, "a").note).toEqual([]);
      expect(await save(h)).toEqual(["- [ ] a", "> quote", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtasks and note lines#Notes shown in the detail drawer]]
    it("shows indented plain text as a note in the detail drawer", async () => {
      const h = await boot("- [ ] p\n    plain text");
      await h.click(h.row("p").querySelector<HTMLElement>(":scope > .qx-task-line")!);
      const note = h.$('[data-focus-key="note"]', h.detail!) as unknown as HTMLTextAreaElement;
      expect(note.value).toBe("plain text");
    });
  });

  describe("text outside tasks", () => {
    const line = (h: Harness, title: string) => h.row(title).querySelector<HTMLElement>(":scope > .qx-task-line")!;

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Paragraph between tasks]]
    it("keeps a paragraph after an empty line in place when a task is completed", async () => {
      const h = await boot("- [ ] a\n\nSome remark\n- [ ] b");
      expect(task(h, "a").note).toEqual([]);
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.file("Home")).toBe("# Home\n\n- [ ] a\n\nSome remark\n- [x] b ✅ 2026-12-05\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Horizontal rule between tasks]]
    it("keeps a horizontal rule between tasks in place", async () => {
      const h = await boot(`- [ ] a\n---\n- [ ] b\n- [ ] ${FILLER}`);
      expect(allTasks(h).map((t) => [t.title, t.note])).toEqual([["a", []], ["b", []], [FILLER, []]]);
      expect(h.titles()).toEqual(["a", "b", FILLER]);
      expect(await save(h)).toEqual(["- [ ] a", "---", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Heading and quote between tasks]]
    it("keeps a heading and a quote between tasks unchanged", async () => {
      const h = await boot(`- [ ] a\n## Later\n> quoted\n- [ ] b\n- [ ] ${FILLER}`);
      expect(allTasks(h).map((t) => t.title)).toEqual(["a", "b", FILLER]);
      expect(await save(h)).toEqual(["- [ ] a", "## Later", "> quoted", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Empty lines between tasks]]
    it("keeps an empty line between tasks", async () => {
      const h = await boot(`- [ ] a\n\n- [ ] b\n- [ ] ${FILLER}`);
      await save(h);
      expect(h.file("Home")).toContain("- [ ] a\n\n- [ ] b\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Reordering keeps the text in place]]
    it("keeps the text in its place when a task is dragged above another", async () => {
      const h = await boot("- [ ] a\n---\n- [ ] b");
      await h.drag(h.row("b"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] b", "---", "- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Deleting a task keeps the text]]
    it("keeps the text when the task above it is deleted", async () => {
      const h = await boot("- [ ] a\n\nLater:\n- [ ] b");
      await h.contextmenu(line(h, "a"));
      await h.chooseMenu("Delete");
      expect(h.file("Home")).toBe("# Home\n\n- [ ] b\n\nLater:\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Moving a task to another list keeps the text]]
    it("keeps the text in the list a task is moved away from", async () => {
      const h = await boot("- [ ] a\n---\n- [ ] b", { files: { Work: "- [ ] w" } });
      await h.contextmenu(line(h, "a"));
      await h.chooseMoveToList("Work");
      expect(h.lines("Home")).toEqual(["- [ ] b", "---"]);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Text after the last task]]
    it("keeps text after the last task at the end when a task is added", async () => {
      const h = await boot("- [ ] a\n\nFooter");
      await create(h, "b");
      expect(h.file("Home")).toBe("# Home\n\n- [ ] a\n- [ ] b\n\nFooter\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept]]
    it("keeps every line that belongs to no task when tasks are edited, moved and deleted", async () => {
      const outside = ["## Section", "Some text", "", "```", "- [ ] example", "```", "> quote", "***", "    indented code"];
      const h = await boot(`- [ ] a\n  > note of a\n\n${outside.join("\n")}\n- [ ] b\n- [ ] c\n- [ ] ${FILLER}`);
      expect(allTasks(h).map((t) => t.title)).toEqual(["a", "b", "c", FILLER]);
      await h.drag(h.row("c"), h.row("a"));
      await h.contextmenu(line(h, "b"));
      await h.chooseMenu("Delete");
      await save(h);
      expect(h.file("Home")).toContain(["", ...outside].join("\n"));
    });
  });

  describe("repeated empty lines", () => {
    // @tg: verifies:: [[openspec:task-file-format#Repeated empty lines are collapsed#Run of empty lines between tasks]]
    it("writes a run of empty lines between tasks as one", async () => {
      const h = await boot(`- [ ] a\n\n\n\n- [ ] b\n- [ ] ${FILLER}`);
      await save(h);
      expect(h.file("Home")).toContain("- [ ] a\n\n- [ ] b\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeated empty lines are collapsed#Empty lines in a fenced code block]]
    it("keeps the empty lines inside a fenced code block", async () => {
      const h = await boot(`- [ ] a\n\n\`\`\`\nx\n\n\ny\n\`\`\`\n- [ ] ${FILLER}`);
      await save(h);
      expect(h.file("Home")).toContain("- [ ] a\n\n```\nx\n\n\ny\n```\n");
    });

    // @tg: verifies:: [[openspec:task-file-format#Repeated empty lines are collapsed]]
    it("collapses empty lines in the preamble but not between lines of an indented code block", async () => {
      const h = await boot(`Intro\n\n\nMore\n- [ ] a\n\nText\n\n    code 1\n\n\n    code 2\n- [ ] ${FILLER}`);
      await save(h);
      expect(h.file("Home")).toBe(`# Home\n\nIntro\n\nMore\n\n- [ ] a\n\nText\n\n    code 1\n\n\n    code 2\n- [x] ${FILLER} ✅ 2026-12-05\n`);
    });
  });

  describe("writing task lines", () => {
    // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Attribute order]]
    it("writes the attributes in a fixed order", async () => {
      expect(
        await roundTrip("- [ ] t #a 🔺 ⏫ [postponed::2] [order::3] 🔁 every day ⏰ 10:00 📅 2026-12-03 🛫 2026-12-02 ➕ 2026-12-01", {
          settings: { fieldNames: EN_FIELDS },
        })
      ).toEqual(["- [ ] t #a ➕ 2026-12-01 🛫 2026-12-02 📅 2026-12-03 ⏰ 10:00 🔁 every day [important::yes] [urgent::yes] [postponed::2] [order::3]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Zero postponed days not written]]
    it("does not write zero postponed days", async () => {
      expect(await roundTrip("- [-] f ❌ 2026-12-05 [postponed::0]")).toEqual(["- [-] f ❌ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Notes before subtasks]]
    it("writes notes before subtasks, indented by two spaces per level", async () => {
      expect(await roundTrip("- [ ] p\n\t> n\n\t- [ ] c\n\t\t- [ ] d", { settings: { subtaskIndent: "2-spaces" } })).toEqual(["- [ ] p", "  > n", "  - [ ] c", "    - [ ] d"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Tab indentation is normalized]]
    it("writes a tab-indented subtask with two spaces", async () => {
      expect(await roundTrip("- [ ] p\n\t- [ ] c", { settings: { subtaskIndent: "2-spaces" } })).toEqual(["- [ ] p", "  - [ ] c"]);
    });
  });

  describe("block ids", () => {
    // @tg: verifies:: [[openspec:task-file-format#Block ids at the end of task lines#Block id kept at the end]]
    it("keeps a block id out of the title and writes it last when the task is completed", async () => {
      const h = await boot("- [ ] Review the plan 📅 2026-12-05 ^review");
      expect(task(h, "Review the plan").blockId).toBe("review");
      await h.click(h.$(".qx-circle", h.row("Review the plan"))!);
      expect(h.lines("Home")).toEqual(["- [x] Review the plan 📅 2026-12-05 ✅ 2026-12-05 ^review"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Block ids at the end of task lines#Block id before the attributes]]
    it("moves a block id written before the attributes to the end of the line", async () => {
      const h = await boot(`- [ ] Pay rent ^rent-2026 📅 2026-12-07\n- [ ] ${FILLER}`);
      expect(task(h, "Pay rent").blockId).toBe("rent-2026");
      expect(await save(h)).toEqual(["- [ ] Pay rent 📅 2026-12-07 ^rent-2026"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Block ids at the end of task lines#Block id after a custom repeat rule]]
    it("ends a custom repeat rule at a block id", async () => {
      const h = await boot("- [ ] Gym 🔁 每周一 ^gym");
      expect(task(h, "Gym")).toMatchObject({ repeat: "每周一", blockId: "gym" });
    });

    // @tg: verifies:: [[openspec:task-file-format#Block ids at the end of task lines#Caret inside the title]]
    it("keeps a caret that is not a trailing block id in the title", async () => {
      const h = await boot("- [ ] Compute x^2 for ^ values");
      expect(task(h, "Compute x^2 for ^ values").blockId).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:task-file-format#Block ids at the end of task lines#Next occurrence without the block id]]
    it("does not give the next occurrence of a repeating task the block id", async () => {
      const h = await boot("- [ ] Water plants 📅 2026-12-05 🔁 every week ^water");
      await h.click(h.$(".qx-circle", h.row("Water plants"))!);
      expect(h.lines("Home")).toEqual([
        "- [x] Water plants 📅 2026-12-05 🔁 every week ✅ 2026-12-05 ^water",
        "- [ ] Water plants 📅 2026-12-12 🔁 every week",
      ]);
    });
  });

  describe("block ids written on request", () => {
    // @tg: verifies:: [[openspec:task-file-format#Block ids written on request#Never without a request]]
    it("writes no block id when the user adds, edits, completes, moves and reorders tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] c" }, settings: ALL });
      await create(h, "new task tomorrow");
      await h.dblclick(h.$(".qx-title-text", h.row("a"))!);
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "a renamed";
      await h.press("Enter", {}, input);
      await h.click(h.$(".qx-circle", h.row("b"))!);
      await h.contextmenu(h.row("a renamed").querySelector(":scope > .qx-task-line")!);
      await h.chooseMoveToList("Work");
      await h.store.reorderSibling(h.store.list("Work")!.tasks[1].id, h.store.list("Work")!.tasks[0].id, false);
      await h.store.whenSaved();
      const lines = [...h.lines("Home"), ...h.lines("Work")];
      expect(lines).toHaveLength(4);
      expect(lines.filter((l) => /\^[A-Za-z0-9-]+\s*$/.test(l))).toEqual([]);
    });

    /** Capture `Send the slides` from a note into Work, leaving the source link out */
    async function captureWithoutSource(replace: boolean) {
      const h = await setup({ open: false, files: { Work: "" }, settings: { ...ALL, replaceSelectionWithLink: replace } });
      await h.openNote("Meeting notes.md", "Send the slides\n", { select: "Send the slides" });
      await h.runCommand("Add to Quiet Tasks");
      await h.change(m(h).querySelector(".qx-field-list") as HTMLInputElement, "Work");
      await h.click(m(h).querySelector<HTMLElement>(".qx-add-link-remove")!);
      expect(m(h).querySelector<HTMLInputElement>(".qx-add-replace-inp")!.checked).toBe(replace);
      await h.click(h.button("Create task", m(h)));
      await h.store.whenSaved();
      return h.lines("Work");
    }

    // @tg: verifies:: [[openspec:task-file-format#Block ids written on request#Block id for a replaced selection]]
    it("adds a block id when the selection is replaced with a link", async () => {
      const lines = await captureWithoutSource(true);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatch(/^- \[ \] Send the slides \^qx-[a-z0-9]{6}$/);
    });

    // @tg: verifies:: [[openspec:task-file-format#Block ids written on request#No block id without replacing]]
    it("adds no block id when the selection is not replaced", async () => {
      expect(await captureWithoutSource(false)).toEqual(["- [ ] Send the slides"]);
    });
  });

  describe("configurable field names", () => {
    const CUSTOM = { important: "prio", urgent: "rush", postponed: "delay", order: "pos", yes: "y" };

    // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Configured names are read and written]]
    it("reads and writes the configured field names", async () => {
      const h = await boot(`- [ ] a [prio::y] [rush::yes] [delay::2] [pos::1]\n- [ ] ${FILLER}`, { settings: { fieldNames: CUSTOM } });
      expect(task(h, "a")).toMatchObject({ important: true, urgent: true, postponed: 2, order: 1 });
      expect(await save(h)).toEqual(["- [ ] a [prio::y] [rush::y] [delay::2] [pos::1]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Built-in names are always read]]
    it("reads the built-in names 重要 and urgent with custom field names", async () => {
      const h = await boot("- [ ] a [重要::是] [urgent::true]", {
        settings: { fieldNames: { important: "prio-a", urgent: "prio-b", postponed: "delayed", order: "pos", yes: "y" } },
      });
      expect(task(h, "a")).toMatchObject({ important: true, urgent: true });
    });

    // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Case-insensitive names]]
    it("reads field names and values regardless of case", async () => {
      const h = await boot("- [ ] a [Important::YES]");
      expect(task(h, "a").important).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-file-format#Configurable field names#A configured name shadows another field's built-in name]]
    it.each([
      { important: "urgent", urgent: "other", asImportant: ["urgent", "important"], asUrgent: ["紧急", "other"] },
      // The mirrored case: before configured names shadowed built-in names, important was read first and took `important`
      { important: "other", urgent: "important", asImportant: ["重要", "other"], asUrgent: ["important", "urgent"] },
    ])("reads $asImportant as important and $asUrgent as urgent when important is named $important and urgent $urgent", async (c) => {
      const names = [...c.asImportant, ...c.asUrgent];
      const h = await boot(names.map((n, i) => `- [ ] ${"abcd"[i]} [${n}::yes]`).join("\n"), {
        settings: { fieldNames: { ...EN_FIELDS, important: c.important, urgent: c.urgent } },
      });
      expect(["a", "b", "c", "d"].map((t) => [t, task(h, t).important, task(h, t).urgent])).toEqual([
        ["a", true, false],
        ["b", true, false],
        ["c", false, true],
        ["d", false, true],
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Written lines read back the same]]
    it("keeps a task marked urgent under the name 重要 urgent and not important after a restart", async () => {
      const h = await boot("- [ ] a", { settings: { fieldNames: { ...EN_FIELDS, urgent: "重要", yes: "是" } } });
      const pill = (label: string) => h.$$(".qx-pri-pill", h.detail!).find((p) => text(p.querySelector(".qx-pill-label")) === label)!;
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      await h.click(pill("Urgent"));
      expect(h.lines("Home")).toEqual(["- [ ] a [重要::是]"]);
      await h.restart();
      expect(task(h, "a")).toMatchObject({ important: false, urgent: true });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      expect(pill("Urgent").getAttribute("aria-checked")).toBe("true");
      expect(h.lines("Home")).toEqual(["- [ ] a [重要::是]"]);
    });
  });

  describe("field values and renaming", () => {
    // @tg: verifies:: [[openspec:task-file-format#Field values and renaming#Accepted values for yes]]
    it("accepts true, 1, 是, yes and the configured word as yes", async () => {
      const h = await boot(["a::true", "b::1", "c::是", "d::yes", "e::y"].map((v) => `- [ ] ${v[0]} [important${v.slice(1)}]`).join("\n"), {
        settings: { fieldNames: { ...EN_FIELDS, yes: "y" } },
      });
      expect(allTasks(h).map((t) => [t.title, t.important])).toEqual(["a", "b", "c", "d", "e"].map((t) => [t, true]));
      expect(h.titles()).toEqual(["a", "b", "c", "d", "e"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Field values and renaming#Other values are not flags]]
    it("does not take [important::no] for important", async () => {
      const h = await boot("- [ ] a [important::no]\n- [ ] b [important::yes]");
      expect(allTasks(h).map((t) => t.important)).toEqual([false, true]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Field values and renaming#Written with the configured names]]
    it("writes a field read under its built-in Chinese name with the configured name", async () => {
      expect(await roundTrip("- [ ] a [重要::是]", { settings: { fieldNames: EN_FIELDS } })).toEqual(["- [ ] a [important::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Field values and renaming#Renaming does not rewrite files]]
    it("leaves the file unchanged after renaming a field until the list is saved again", async () => {
      const h = await boot(`- [ ] a [important::yes]\n- [ ] ${FILLER}`);
      const before = h.file("Home");
      const writes = h.vault.writes.length;
      await h.change(settingInput(h, "Important field"), "prio");
      expect(h.vault.writes.length).toBe(writes);
      expect(h.file("Home")).toBe(before);
      expect(await save(h)).toEqual(["- [ ] a [prio::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Field values and renaming#Previous custom name is lost]]
    it("no longer reads a field under its previous custom name and leaves it in the title", async () => {
      const h = await boot("- [ ] a [prio::yes]", { settings: { fieldNames: { ...EN_FIELDS, important: "prio" } } });
      expect(task(h, "a").important).toBe(true);
      await h.change(settingInput(h, "Important field"), "weight");
      expect(task(h, "a [prio::yes]").important).toBe(false);
    });
  });

  describe("writing task lines", () => {
    // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Round trip]]
    it("writes a line in the standard order unchanged", async () => {
      const line = "- [ ] a #t ➕ 2026-12-01 📅 2026-12-03 ⏰ 09:30 🔁 every month [important::yes]";
      expect(await roundTrip(line)).toEqual([line]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Completed task]]
    it("ends the line of a completed task with its completion date", async () => {
      expect(await roundTrip("- [x] a ✅ 2026-12-05 #t [important::yes]")).toEqual(["- [x] a #t [important::yes] ✅ 2026-12-05"]);
    });
  });

  describe("emoji or field per attribute", () => {
    // @tg: verifies:: [[openspec:task-file-format#Emoji or field per attribute#On by default]]
    it.each([
      { ...LANGUAGES[0], line: "- [ ] a [important::yes] [urgent::yes]" },
      { ...LANGUAGES[1], line: "- [ ] a [重要::是] [紧急::是]" },
    ])("writes important and urgent as emojis in a new installation of $obsidian Obsidian", async ({ language, line }) => {
      await newInstall(language, line, async (h, save) => {
        expect(h.settings.emojiFields).toEqual(EMOJIS);
        expect(await save()).toEqual(["- [ ] a ⏫ 🔺"]);
      });
    });

    // @tg: verifies:: [[openspec:task-file-format#Emoji or field per attribute#Saved choice is kept]]
    it("keeps writing fields when the saved settings have emoji shorthands off", async () => {
      const h = await boot(`- [ ] a ⏫\n- [ ] ${FILLER}`, { settings: { emojiFields: FIELDS } });
      expect(h.settings.emojiFields).toEqual(FIELDS);
      expect(await save(h)).toEqual(["- [ ] a [important::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Emoji or field per attribute#Variation selector]]
    it("reads ⏫ and 🔺 followed by U+FE0F", async () => {
      const h = await boot("- [ ] a ⏫\uFE0F 🔺\uFE0F");
      expect(task(h, "a")).toMatchObject({ important: true, urgent: true });
    });

    // @tg: verifies:: [[openspec:task-file-format#Emoji or field per attribute#Postponed stays a field]]
    it("writes the postponed count as a field with emoji shorthands on", async () => {
      expect(await roundTrip("- [ ] a [important::yes] [urgent::yes] [postponed::2]", { settings: { emojiFields: EMOJIS } })).toEqual([
        "- [ ] a ⏫ 🔺 [postponed::2]",
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Emoji or field per attribute#Switching the form]]
    it("writes a field as its emoji the next time the list is saved after its emoji is turned on", async () => {
      const h = await boot(`- [ ] a [important::yes]\n- [ ] ${FILLER}`);
      await h.toggle(settingRow(openSettings(h, "Folders & files", "Field names"), "Important field").querySelector("input[type=checkbox]") as HTMLInputElement);
      expect(await save(h)).toEqual(["- [ ] a ⏫"]);
    });
  });

  describe("shelved marker", () => {
    // @tg: verifies:: [[openspec:task-file-format#Shelved marker#Shelved field]]
    it("reads 📑 and writes the shelved field with emoji shorthands off", async () => {
      const h = await boot("- [ ] a 📅 2026-12-03 📑\uFE0F");
      expect(task(h, "a")).toMatchObject({ shelved: true, title: "a" });
      expect(await roundTrip("- [ ] a 📅 2026-12-03 📑")).toEqual(["- [ ] a 📅 2026-12-03 [shelved::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Shelved marker#Shelved emoji]]
    it("writes 📑 after urgent with emoji shorthands on", async () => {
      expect(await roundTrip("- [ ] a [shelved::yes] [urgent::yes]", { settings: { emojiFields: EMOJIS } })).toEqual(["- [ ] a 🔺 📑"]);
    });
  });

  describe("proposed time marker", () => {
    // @tg: verifies:: [[openspec:task-file-format#Proposed time marker#Round trip of a proposed time]]
    it("reads a proposed time and writes the line unchanged", async () => {
      const h = await boot("- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]");
      expect(task(h, "a")).toMatchObject({ time: "10:10", proposed: true, title: "a" });
      expect(await roundTrip("- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]")).toEqual(["- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Proposed time marker#Marker with emoji shorthands]]
    it("writes the marker as a field with emoji shorthands on", async () => {
      expect(await roundTrip("- [ ] a ⏰ 10:10 [important::yes] [proposed::yes]", { settings: { emojiFields: EMOJIS } })).toEqual(["- [ ] a ⏰ 10:10 ⏫ [proposed::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Proposed time marker#Marker without a time]]
    it("ignores and drops the marker on a task without a time", async () => {
      const h = await boot("- [ ] a 📅 2026-12-21 [proposed::yes]");
      expect(task(h, "a")).toMatchObject({ time: null, proposed: false, title: "a" });
      expect(await roundTrip("- [ ] a 📅 2026-12-21 [proposed::yes]")).toEqual(["- [ ] a 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Proposed time marker#Position of the marker]]
    // @tg: verifies:: [[openspec:task-file-format#Writing task lines]]
    it("writes the marker after shelved and before the postponed count", async () => {
      expect(await roundTrip("- [ ] a [order::3] [proposed::yes] [postponed::2] [shelved::yes] ⏰ 10:10")).toEqual([
        "- [ ] a ⏰ 10:10 [shelved::yes] [proposed::yes] [postponed::2] [order::3]",
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Proposed field under a configured name]]
    // @tg: verifies:: [[openspec:task-file-format#Status and field attributes]]
    it("reads the built-in Chinese name and writes the configured one", async () => {
      expect(await roundTrip("- [ ] a ⏰ 10:10 [建议::是]", { settings: { fieldNames: { ...EN_FIELDS, proposed: "auto", yes: "y" } } })).toEqual(["- [ ] a ⏰ 10:10 [auto::y]"]);
    });
  });

  describe("selectable date emoji", () => {
    // @tg: verifies:: [[openspec:task-file-format#Selectable date emoji#Default date emoji]]
    it.each(LANGUAGES)("writes dates with 📅 in a new installation of $obsidian Obsidian", async ({ language }) => {
      await newInstall(language, "- [ ] a ⏳ 2026-12-12", async (h, save) => {
        expect(h.settings.dayEmoji).toBe("📅");
        expect(await save()).toEqual(["- [ ] a 📅 2026-12-12"]);
      });
    });

    // @tg: verifies:: [[openspec:task-file-format#Selectable date emoji#Write with the scheduled emoji]]
    it("writes dates with ⏳ when it is selected", async () => {
      expect(await roundTrip("- [ ] a 📅 2026-12-02", { settings: { dayEmoji: "⏳" } })).toEqual(["- [ ] a ⏳ 2026-12-02"]);
    });
  });

  describe("subtask indentation", () => {
    // @tg: verifies:: [[openspec:task-file-format#Subtask indentation#Default indentation]]
    it.each(LANGUAGES)("indents subtasks with a tab in a new installation of $obsidian Obsidian", async ({ language }) => {
      await newInstall(language, "- [ ] p\n  - [ ] c", async (h, save) => {
        expect(h.settings.subtaskIndent).toBe("obsidian");
        expect(await save()).toEqual(["- [ ] p", "\t- [ ] c"]);
      });
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtask indentation#Like Obsidian]]
    it("follows Obsidian's Indent using tabs at each save", async () => {
      const h = await boot(`- [ ] p\n  - [ ] c\n    > n\n- [ ] ${FILLER}\n- [ ] second`, { settings: { subtaskIndent: "obsidian" } });
      h.vault.config.useTab = false;
      await h.click(h.$(".qx-circle", h.row(FILLER))!);
      expect(h.lines("Home").slice(0, 3)).toEqual(["- [ ] p", "    - [ ] c", "      > n"]);
      h.vault.config.useTab = true;
      await h.click(h.$(".qx-circle", h.row("second"))!);
      expect(h.lines("Home").slice(0, 3)).toEqual(["- [ ] p", "\t- [ ] c", "\t  > n"]);
    });

    it("writes a tab like Obsidian when Obsidian's setting cannot be read", async () => {
      const h = await boot(`- [ ] p\n  - [ ] c\n- [ ] ${FILLER}`, { settings: { subtaskIndent: "obsidian" } });
      h.vault.getConfig = undefined;
      expect(await save(h)).toEqual(["- [ ] p", "\t- [ ] c"]);
    });

    it.each([
      ["2-spaces", "  "],
      ["4-spaces", "    "],
      ["tab", "\t"],
    ] as const)("writes notes and links at every level with %s", async (subtaskIndent, unit) => {
      const lines = ["- [ ] a", "  > n", "- [ ] p", `${unit}- [ ] c`, `${unit}  > n`, `${unit}${unit}- [ ] d`, `${unit}${unit}  > n`, `${unit}- [link::[[Plan]]]`];
      expect(await roundTrip(lines.join("\n"), { settings: { subtaskIndent } })).toEqual(lines);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtask indentation#Four spaces]]
    it("indents subtasks with four spaces and writes their notes at their content column", async () => {
      expect(await roundTrip("- [ ] p\n  - [ ] c\n    > n\n    - [ ] d", { settings: { subtaskIndent: "4-spaces" } })).toEqual([
        "- [ ] p",
        "    - [ ] c",
        "      > n",
        "        - [ ] d",
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtask indentation#One tab]]
    it("indents subtasks with one tab per level and writes their notes after the tabs", async () => {
      const lines = await roundTrip("- [ ] p\n  > m\n  - [ ] c\n    > n\n    - [ ] d", { settings: { subtaskIndent: "tab" } });
      expect(lines).toEqual(["- [ ] p", "  > m", "\t- [ ] c", "\t  > n", "\t\t- [ ] d"]);
      const h = await boot(`${lines.join("\n")}\n- [ ] ${FILLER}`, { settings: { subtaskIndent: "tab" } });
      const p = task(h, "p");
      expect(p.note).toEqual(["m"]);
      expect(p.children.map((x) => [x.title, x.note, x.children.map((y) => y.title)])).toEqual([["c", ["n"], ["d"]]]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Subtask indentation#Other indentation read]]
    it("reads subtasks indented with spaces while tabs are chosen", async () => {
      const h = await boot(`- [ ] p\n  - [ ] c\n- [ ] ${FILLER}`, { settings: { subtaskIndent: "tab" } });
      expect(task(h, "p").children.map((x) => x.title)).toEqual(["c"]);
      expect(await save(h)).toEqual(["- [ ] p", "\t- [ ] c"]);
    });
  });

  describe("space after date emojis", () => {
    // @tg: verifies:: [[openspec:task-file-format#Space after date emojis#Default writing]]
    it.each(LANGUAGES)("writes a space after each date emoji in a new installation of $obsidian Obsidian", async ({ language }) => {
      await newInstall(language, "- [ ] a ➕2026-12-01 📅2026-12-05 ⏰09:30", async (h, save) => {
        expect(h.settings.insertSpaceAfterDateEmoji).toBe(true);
        expect(await save()).toEqual(["- [ ] a ➕ 2026-12-01 📅 2026-12-05 ⏰ 09:30"]);
      });
    });

    // @tg: verifies:: [[openspec:task-file-format#Space after date emojis#Compact completed task]]
    it("writes ✅ without a space when the setting is off", async () => {
      const [line] = await roundTrip("- [x] a ✅ 2026-12-05", { settings: { insertSpaceAfterDateEmoji: false } });
      expect(line.endsWith("✅2026-12-05")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-file-format#Space after date emojis#Compact writing]]
    it("writes the date and the time without a space when the setting is off", async () => {
      const lines = await roundTrip("- [ ] a 📅 2026-12-05 ⏰ 09:30", { settings: { insertSpaceAfterDateEmoji: false } });
      expect(lines).toEqual(["- [ ] a 📅2026-12-05 ⏰09:30"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Space after date emojis#Both forms read]]
    it("reads a date without a space while the setting is on", async () => {
      const h = await boot("- [ ] a 📅2026-12-05", { settings: { insertSpaceAfterDateEmoji: true } });
      expect(task(h, "a").due).toBe("2026-12-05");
    });
  });

  describe("created date", () => {
    // @tg: verifies:: [[openspec:task-file-format#Created date#Setting off]]
    it("writes a new task without ➕ when the setting is off", async () => {
      const h = await boot("", { settings: { setCreatedDate: false } });
      await create(h, "a");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Created date#New task gets a created date]]
    it("writes a new task with today's date after ➕ when the setting is on", async () => {
      const h = await boot("", { now: "2026-02-08T10:00", settings: { setCreatedDate: true } });
      await create(h, "a");
      expect(h.lines("Home")).toEqual(["- [ ] a ➕ 2026-02-08"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Created date#Next occurrence gets a created date]]
    it("gives the next occurrence of a repeating task and its subtasks today's created date", async () => {
      const h = await boot("- [ ] a 📅 2026-02-08 🔁 every day\n  - [ ] b", { now: "2026-02-08T10:00", settings: { setCreatedDate: true } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      const lines = h.lines("Home");
      const next = lines.findIndex((l) => l.startsWith("- [ ] a "));
      expect(next).toBeGreaterThanOrEqual(0);
      expect(lines[next]).toContain("➕ 2026-02-08");
      expect(lines[next + 1]).toBe("  - [ ] b ➕ 2026-02-08");
    });

    // @tg: verifies:: [[openspec:task-file-format#Created date#Existing tasks unchanged]]
    it("does not add a created date to existing tasks", async () => {
      const h = await boot("- [ ] old", { settings: { setCreatedDate: true } });
      await create(h, "new");
      expect(h.lines("Home")).toEqual(["- [ ] old", "- [ ] new ➕ 2026-12-05"]);
    });
  });

  describe("goal field", () => {
    const EMOJI = { settings: { emojiFields: EMOJIS } };

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Goal field is read]]
    it("reads the goal field out of the title", async () => {
      const h = await boot("- [ ] Write release notes [goal::[[Ship v2]]] 📅 2026-12-20");
      expect(task(h, "Write release notes")).toMatchObject({ due: "2026-12-20", goals: ["Ship v2"] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Place in the written line]]
    it("writes the goal fields after the order field", async () => {
      expect(await roundTrip("- [ ] Write notes [goal::[[Ship v2]]] #work 📅 2026-12-20 [important::yes]")).toEqual([
        "- [ ] Write notes #work 📅 2026-12-20 [important::yes] [goal::[[Ship v2]]]",
      ]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Before the completion date and the block id]]
    it("writes the goal fields before the completion date and the block id", async () => {
      expect(await roundTrip("- [x] a [goal::[[Ship v2]]] ✅ 2026-12-19 ^abc")).toEqual(["- [x] a [goal::[[Ship v2]]] ✅ 2026-12-19 ^abc"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Several goal fields]]
    it("keeps several goal fields in their order", async () => {
      const h = await boot(`- [ ] a [goal::[[Learn Rust]]] [goal::[[Ship v2]]]\n- [ ] ${FILLER}`);
      expect(task(h, "a").goals).toEqual(["Learn Rust", "Ship v2"]);
      expect(await save(h)).toEqual(["- [ ] a [goal::[[Learn Rust]]] [goal::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Path and alias are kept]]
    it("keeps a path and an alias", async () => {
      expect(await roundTrip("- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]")).toEqual(["- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Chinese field name]]
    it("reads the built-in Chinese field name and writes the configured one", async () => {
      const h = await boot(`- [ ] a [目标::[[Ship v2]]]\n- [ ] ${FILLER}`);
      expect(task(h, "a").goals).toEqual(["Ship v2"]);
      expect(await save(h)).toEqual(["- [ ] a [goal::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Configured field name]]
    it("reads and writes a configured field name", async () => {
      const opts = { settings: { fieldNames: { ...EN_FIELDS, goal: "aim" } } };
      const h = await boot(`- [ ] a [aim::[[Ship v2]]]\n- [ ] ${FILLER}`, opts);
      expect(task(h, "a").goals).toEqual(["Ship v2"]);
      expect(await save(h)).toEqual(["- [ ] a [aim::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Plain-text value]]
    it("reads a plain-text value and writes it as a wikilink", async () => {
      const h = await boot(`- [ ] a [goal::Ship v2]\n- [ ] ${FILLER}`);
      expect(task(h, "a").goals).toEqual(["Ship v2"]);
      expect(await save(h)).toEqual(["- [ ] a [goal::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Several links in one field]]
    it("reads several links in one field and writes one field per goal", async () => {
      expect(await roundTrip("- [ ] a [goal::[[Ship v2]], [[Learn Rust]]]")).toEqual(["- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Empty value]]
    it("leaves a field without a value in the title", async () => {
      const h = await boot("- [ ] a [goal::]");
      expect(task(h, "a [goal::]").goals).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Repeated link]]
    it("drops a second link to the same note", async () => {
      expect(await roundTrip("- [ ] a [goal::[[Ship v2]]] [goal::[[Ship v2]]]")).toEqual(["- [ ] a [goal::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Text in the link is not a tag]]
    it("does not read text inside the link as a tag", async () => {
      const h = await boot("- [ ] a [goal::[[Plans/Q1 #urgent fixes]]]");
      expect(task(h, "a")).toMatchObject({ tags: [], goals: ["Plans/Q1 #urgent fixes"] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Goal field on a subtask]]
    it("reads and writes the goal field of a subtask", async () => {
      const h = await boot(`- [ ] Release\n  - [ ] Write changelog [goal::[[Ship v2]]]\n- [ ] ${FILLER}`);
      expect(allTasks(h).find((t) => t.title === "Write changelog")!.goals).toEqual(["Ship v2"]);
      expect(await save(h)).toEqual(["- [ ] Release", "  - [ ] Write changelog [goal::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal field#Other wikilinks stay in the title]]
    it("leaves other wikilinks in the title", async () => {
      const h = await boot("- [ ] Review [[Ship v2]] with Ana");
      expect(allTasks(h)[0]).toMatchObject({ title: "Review [[Ship v2]] with Ana", goals: [] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Shorthand is read]]
    it("reads goal shorthands out of the title", async () => {
      const h = await boot("- [ ] Port the parser 🎯[[Ship v2]] 🎯[[Learn Rust]] 📅 2026-12-20");
      expect(task(h, "Port the parser")).toMatchObject({ due: "2026-12-20", goals: ["Ship v2", "Learn Rust"] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Written as shorthands]]
    it("writes shorthands with emoji shorthands on", async () => {
      expect(await roundTrip("- [ ] a [goal::[[Ship v2]], [[Learn Rust]]] [important::yes]", EMOJI)).toEqual(["- [ ] a ⏫ 🎯[[Ship v2]] 🎯[[Learn Rust]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Written as fields]]
    it("writes fields with emoji shorthands off", async () => {
      expect(await roundTrip("- [ ] a 🎯[[Ship v2]] 🎯[[Learn Rust]]")).toEqual(["- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Space and variation selector]]
    it("reads a shorthand with a space or a variation selector", async () => {
      const h = await boot("- [ ] a 🎯 [[Ship v2]] 🎯\uFE0F[[Learn Rust]]");
      expect(task(h, "a").goals).toEqual(["Ship v2", "Learn Rust"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Mixed forms]]
    it("reads both forms in one line in their order", async () => {
      expect(await roundTrip("- [ ] a 🎯[[Ship v2]] [goal::[[Learn Rust]]]", EMOJI)).toEqual(["- [ ] a 🎯[[Ship v2]] 🎯[[Learn Rust]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Path and alias are kept]]
    it("keeps a path and an alias in a shorthand", async () => {
      expect(await roundTrip("- [ ] Finish Dune 🎯[[Projects/Goals/2027/Read 12 books|Books]]", EMOJI)).toEqual(["- [ ] Finish Dune 🎯[[Projects/Goals/2027/Read 12 books|Books]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Before the completion date and the block id]]
    it("writes shorthands before the completion date and the block id", async () => {
      expect(await roundTrip("- [x] a 🎯[[Ship v2]] ✅ 2026-12-19 ^abc", EMOJI)).toEqual(["- [x] a 🎯[[Ship v2]] ✅ 2026-12-19 ^abc"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Emoji without a link]]
    it("leaves the emoji without a link in the title", async () => {
      const h = await boot("- [ ] Hit the 🎯 in May");
      expect(task(h, "Hit the 🎯 in May").goals).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#After a custom repeat rule]]
    it("reads a shorthand after a custom repeat rule", async () => {
      const h = await boot("- [ ] Long run 🔁 every Sunday 🎯[[Half marathon]]");
      expect(task(h, "Long run")).toMatchObject({ repeat: "every Sunday", goals: ["Half marathon"] });
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Shorthand on a subtask]]
    it("reads and writes the shorthand of a subtask", async () => {
      const h = await boot(`- [ ] Release\n  - [ ] Write changelog 🎯[[Ship v2]]\n- [ ] ${FILLER}`, EMOJI);
      expect(allTasks(h).find((t) => t.title === "Write changelog")!.goals).toEqual(["Ship v2"]);
      expect(await save(h)).toEqual(["- [ ] Release", "  - [ ] Write changelog 🎯[[Ship v2]]"]);
    });

    // @tg: verifies:: [[openspec:task-file-format#Goal emoji shorthand#Setting does not rewrite files]]
    it("does not rewrite files when the setting is turned on", async () => {
      const h = await boot(`- [ ] a [goal::[[Ship v2]]]\n- [ ] ${FILLER}`);
      const before = h.file("Home");
      await h.store.applyFieldFormat({ emoji: EMOJIS });
      h.settings.emojiFields = EMOJIS;
      await h.advance(300);
      expect(h.file("Home")).toBe(before);
      expect(await save(h)).toEqual(["- [ ] a 🎯[[Ship v2]]"]);
    });
  });
});

describe("deadlines in task lines", () => {
  /** Read `content` and save it through the view (completing a filler task); the task lines without the filler */
  async function roundTrip(content: string, settings: SetupOptions["settings"] = {}) {
    const h = await boot(`${content}\n- [ ] ${FILLER}`, { settings });
    await h.click(h.$(".qx-circle", h.row(FILLER))!);
    return { h, lines: h.lines("Home").filter((l) => !l.includes(FILLER)) };
  }
  const first = (h: Harness): TaskNode => h.store.list("Home")!.tasks[0];

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute#Deadline only]]
  it("reads and writes a deadline without a date", async () => {
    const { h, lines } = await roundTrip("- [ ] Tax return 🗓️ 2026-12-31");
    expect(first(h)).toMatchObject({ title: "Tax return", due: null, deadline: "2026-12-31" });
    expect(lines).toEqual(["- [ ] Tax return 🗓️ 2026-12-31"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute#Without the variation selector]]
  it("reads 🗓 without the variation selector and space, and writes 🗓️ with a space", async () => {
    const { h, lines } = await roundTrip("- [ ] a \u{1F5D3}2026-12-31");
    expect(first(h).deadline).toBe("2026-12-31");
    expect(lines).toEqual(["- [ ] a 🗓️ 2026-12-31"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute#Deadline with the scheduled emoji]]
  it("writes the date with ⏳ before the deadline when ⏳ is selected", async () => {
    const { lines } = await roundTrip("- [ ] a ⏳ 2026-12-08 🗓️ 2026-12-11", { dayEmoji: "⏳" });
    expect(lines).toEqual(["- [ ] a ⏳ 2026-12-08 🗓️ 2026-12-11"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute#Deadline with the due emoji]]
  it("writes the date with 📅 before the deadline when 📅 is selected", async () => {
    const { lines } = await roundTrip("- [ ] a ⏳ 2026-12-08 🗓️ 2026-12-11");
    expect(lines).toEqual(["- [ ] a 📅 2026-12-08 🗓️ 2026-12-11"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute#No space after date emojis]]
  it("follows Space after date emojis", async () => {
    const { lines } = await roundTrip("- [ ] a 🗓️ 2026-12-11", { insertSpaceAfterDateEmoji: false });
    expect(lines).toEqual(["- [ ] a 🗓️2026-12-11"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute#Completed task keeps its deadline]]
  it("keeps the deadline of a completed task", async () => {
    const { lines } = await roundTrip("- [x] a 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09");
    expect(lines).toEqual(["- [x] a 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Deadline attribute]]
  it("keeps a second deadline in the title and reads deadlines of subtasks", async () => {
    const { h, lines } = await roundTrip("- [ ] a 🗓️ 2026-12-11 🗓️ 2026-12-12\n  - [ ] s 🗓️ 2026-12-10");
    expect(first(h)).toMatchObject({ title: "a 🗓️ 2026-12-12", deadline: "2026-12-11" });
    expect(first(h).children[0].deadline).toBe("2026-12-10");
    expect(lines).toEqual(["- [ ] a 🗓️ 2026-12-12 🗓️ 2026-12-11", "  - [ ] s 🗓️ 2026-12-10"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line#Date and deadline]]
  it("reads a date and a deadline", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11");
    expect(first(h)).toMatchObject({ title: "Report", due: "2026-12-08", deadline: "2026-12-11" });
  });

  // @tg: verifies:: [[openspec:task-file-format#Selectable date emoji#Due emoji beside the scheduled emoji]]
  it("reads 📅 beside ⏳ as the deadline when ⏳ is selected and writes it as 🗓️", async () => {
    const { h, lines } = await roundTrip("- [ ] a ⏳ 2026-12-02 📅 2026-12-04", { dayEmoji: "⏳" });
    expect(first(h)).toMatchObject({ title: "a", due: "2026-12-02", deadline: "2026-12-04" });
    expect(lines).toEqual(["- [ ] a ⏳ 2026-12-02 🗓️ 2026-12-04"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Selectable date emoji#Due emoji beside the scheduled emoji and a deadline]]
  it("keeps 📅 in the title when the line also has a 🗓️ deadline", async () => {
    const h = await boot("- [ ] a ⏳ 2026-12-02 📅 2026-12-03 🗓️ 2026-12-04", { settings: { dayEmoji: "⏳" } });
    expect(first(h)).toMatchObject({ title: "a 📅 2026-12-03", due: "2026-12-02", deadline: "2026-12-04" });
  });

  // @tg: verifies:: [[openspec:task-file-format#Selectable date emoji#Both emojis present]]
  it("keeps ⏳ in the title beside 📅 when 📅 is selected, without a deadline", async () => {
    const h = await boot("- [ ] a 📅 2026-12-01 ⏳ 2026-12-02");
    expect(first(h)).toMatchObject({ title: "a ⏳ 2026-12-02", due: "2026-12-01", deadline: null });
  });

  // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Deadline after the date]]
  it("writes the deadline after the date and before the time", async () => {
    const { lines } = await roundTrip("- [ ] t 🗓️ 2026-12-11 ⏰ 10:00 📅 2026-12-08");
    expect(lines).toEqual(["- [ ] t 📅 2026-12-08 🗓️ 2026-12-11 ⏰ 10:00"]);
  });
});
