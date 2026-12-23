// UI tests for openspec/specs/import/spec.md
// The import tool is a command-line script, so these tests run it in Node against a temporary export
// directory and vault, and read its output and the files it writes.
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const TOOL = path.resolve(__dirname, "../../../../tools/import-shiguangxu.cjs");

interface Rec {
  shortTitle: string;
  todoClassifyId: string;
  finishState?: number;
  finishTime?: string;
  todoTime?: string;
  todoType?: number;
  repeatType?: number;
  importance?: number;
  remark?: string;
  tasks?: { title: string; finishState?: number; finishTime?: string; deleted?: boolean }[];
  todoPostponed?: { lastTodoTime: string };
  created?: number;
}
interface Export {
  records?: Rec[];
  categories?: { classifyId: string; classifyName: string; grade: number }[];
  memos?: { title?: string; content?: string; folderId?: string }[];
  folders?: { id: string; folderName: string }[];
}

const dirs: string[] = [];
const tmp = (name: string) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `quiet-tasks-${name}-`));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function writeExport(e: Export) {
  const dir = tmp("export");
  const records = (e.records ?? []).map((r) => ({ finishState: 0, todoType: 1, importance: 0, created: 0, ...r }));
  fs.writeFileSync(path.join(dir, "records_all.json"), JSON.stringify(records));
  fs.writeFileSync(path.join(dir, "classify.json"), JSON.stringify({ data: { list: e.categories ?? [] } }));
  fs.writeFileSync(path.join(dir, "memos.json"), JSON.stringify({ details: e.memos ?? [] }));
  fs.writeFileSync(path.join(dir, "folders.json"), JSON.stringify({ data: { summaryFolderList: e.folders ?? [] } }));
  return dir;
}
const run = (...args: string[]) => spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8" });

/** Runs the tool on an export and returns the vault, the tool's output and a reader for the vault's files. */
function importExport(e: Export) {
  const vault = tmp("vault");
  const res = run(writeExport(e), vault);
  expect(res.status, res.stderr).toBe(0);
  const read = (p: string) => fs.readFileSync(path.join(vault, p), "utf8");
  const ls = (p: string) => fs.readdirSync(path.join(vault, p)).sort();
  return { vault, stdout: res.stdout, read, ls };
}

const WORK = { classifyId: "c1", classifyName: "工作", grade: 1 };
const LIFE = { classifyId: "c2", classifyName: "生活", grade: 2 };
/** The task lines (without the heading) of the only category 工作, for one record. */
function lines(...records: Omit<Rec, "todoClassifyId">[]) {
  const { read } = importExport({ categories: [WORK], records: records.map((r) => ({ todoClassifyId: "c1", ...r })) });
  return read("时序/事项/工作.md").split("\n").slice(2).filter(Boolean);
}

describe("import", () => {
  describe("invocation", () => {
    // @tg: verifies:: [[openspec:import#Invocation#Missing argument]]
    it("prints its usage and exits with status 1 without arguments", () => {
      const res = run();
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("node tools/import-shiguangxu.cjs <exportDir> <vaultPath>");
    });

    // @tg: verifies:: [[openspec:import#Invocation#Only one argument]]
    it("prints its usage and exits with status 1 without a vault path", () => {
      const res = run(writeExport({}));
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("node tools/import-shiguangxu.cjs <exportDir> <vaultPath>");
    });

    // @tg: verifies:: [[openspec:import#Invocation#Export files read]]
    // @tg: verifies:: [[openspec:import#Invocation]]
    it("writes the lists and memos found in the four export files into the vault", () => {
      const { ls, read } = importExport({
        categories: [WORK],
        records: [{ todoClassifyId: "c1", shortTitle: "Report" }],
        folders: [{ id: "f1", folderName: "想法" }],
        memos: [{ title: "Plan", content: "Some text", folderId: "f1" }],
      });
      expect(ls("时序/事项")).toEqual(["工作.md"]);
      expect(read("时序/事项/工作.md")).toBe("# 工作\n\n- [ ] Report\n");
      expect(read("时序/备忘录/想法/Plan.md")).toBe("Some text\n");
    });
  });

  describe("lists", () => {
    // @tg: verifies:: [[openspec:import#Lists#Category file]]
    it("writes one list file with both tasks of a category", () => {
      const { ls, read } = importExport({
        categories: [WORK],
        records: [
          { todoClassifyId: "c1", shortTitle: "A", todoTime: "20261205000000" },
          { todoClassifyId: "c1", shortTitle: "B", todoTime: "20261206000000" },
        ],
      });
      expect(ls("时序/事项")).toEqual(["工作.md"]);
      expect(read("时序/事项/工作.md")).toBe("# 工作\n\n- [ ] A 📅 2026-12-05\n- [ ] B 📅 2026-12-06\n");
    });

    // @tg: verifies:: [[openspec:import#Lists#Illegal file name characters]]
    it("replaces illegal file name characters with _ but keeps them in the heading", () => {
      const { ls, read } = importExport({
        categories: [{ classifyId: "c1", classifyName: "A/B: C", grade: 1 }],
        records: [{ todoClassifyId: "c1", shortTitle: "x" }],
      });
      expect(ls("时序/事项")).toEqual(["A_B_ C.md"]);
      expect(read("时序/事项/A_B_ C.md").split("\n")[0]).toBe("# A/B: C");
    });

    // @tg: verifies:: [[openspec:import#Lists#Category order]]
    // @tg: verifies:: [[openspec:import#Lists]]
    it("writes the categories in their order, then categories that only appear in records", () => {
      const { stdout, ls, read } = importExport({
        // Listed out of order: the export's grade sets the order.
        categories: [LIFE, WORK],
        records: [
          { todoClassifyId: "lost", shortTitle: "Orphan" },
          { todoClassifyId: "c2", shortTitle: "Shop" },
          { todoClassifyId: "c1", shortTitle: "Report" },
        ],
      });
      const written = stdout.split("\n").filter((l) => l.includes(":")).map((l) => l.split(":")[0]);
      expect(written).toEqual(["工作", "生活", "lost"]);
      expect(ls("时序/事项")).toEqual(["lost.md", "工作.md", "生活.md"]);
      expect(read("时序/事项/lost.md")).toBe("# lost\n\n- [ ] Orphan\n");
    });

    // @tg: verifies:: [[openspec:import#Lists#Task order within a file]]
    it("lists open tasks by date, undated last, then closed tasks newest first", () => {
      expect(
        lines(
          { shortTitle: "Done 1", finishState: 1, finishTime: "20261201090000", todoTime: "20261201000000" },
          { shortTitle: "Open 10", todoTime: "20261210000000" },
          { shortTitle: "Undated", todoType: 3 },
          { shortTitle: "Done 3", finishState: 2, finishTime: "20261203090000", todoTime: "20261203000000" },
          { shortTitle: "Open 5", todoTime: "20261205000000" },
        ),
      ).toEqual([
        "- [ ] Open 5 📅 2026-12-05",
        "- [ ] Open 10 📅 2026-12-10",
        "- [ ] Undated",
        "- [-] Done 3 📅 2026-12-03 ❌ 2026-12-03",
        "- [x] Done 1 📅 2026-12-01 ✅ 2026-12-01",
      ]);
    });
  });

  describe("task conversion", () => {
    // @tg: verifies:: [[openspec:import#Task conversion#Important completed task]]
    it("writes a finished important record with [x], [重要::是] and ✅", () => {
      expect(lines({ shortTitle: "Report", finishState: 1, importance: 2, finishTime: "20261205180000", todoTime: "20261205000000" })).toEqual([
        "- [x] Report 📅 2026-12-05 [重要::是] ✅ 2026-12-05",
      ]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Open timed task]]
    it("writes the date and time of an open timed record", () => {
      expect(lines({ shortTitle: "Meeting", todoTime: "20261210143000" })).toEqual(["- [ ] Meeting 📅 2026-12-10 ⏰ 14:30"]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Postponed record]]
    it("writes the postponed date of a postponed record", () => {
      expect(lines({ shortTitle: "Call", todoTime: "20261201000000", todoPostponed: { lastTodoTime: "20261204000000" } })).toEqual([
        "- [ ] Call 📅 2026-12-04",
      ]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Undated record]]
    it("writes an undated record without date and time", () => {
      expect(lines({ shortTitle: "Someday", todoType: 3, todoTime: "20261210143000" })).toEqual(["- [ ] Someday"]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Repeating record]]
    it.each([
      [1, "every day"],
      [2, "every week"],
      [3, "every month"],
      [4, "every year"],
    ])("writes repeat type %i as 🔁 %s", (repeatType, rule) => {
      expect(lines({ shortTitle: "Gym", todoType: 2, repeatType, todoTime: "20261207000000" })).toEqual([`- [ ] Gym 📅 2026-12-07 🔁 ${rule}`]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Urgent and failed task]]
    it("writes a failed urgent record with [-], [紧急::是] and ❌", () => {
      expect(lines({ shortTitle: "Pay", finishState: 2, importance: 1, finishTime: "20261205200000", todoTime: "20261205000000" })).toEqual([
        "- [-] Pay 📅 2026-12-05 [紧急::是] ❌ 2026-12-05",
      ]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Importance 3]]
    it("writes importance 3 as both important and urgent", () => {
      expect(lines({ shortTitle: "Fire", importance: 3 })).toEqual(["- [ ] Fire [重要::是] [紧急::是]"]);
    });

    // @tg: verifies:: [[openspec:import#Task conversion#Remark and subtasks]]
    // @tg: verifies:: [[openspec:import#Task conversion]]
    it("writes the remark as note lines and the subtasks that are not deleted", () => {
      expect(
        lines({
          shortTitle: "Trip",
          remark: "line 1\nline 2",
          tasks: [
            { title: "A", finishState: 1, finishTime: "20261205100000" },
            { title: "B", finishState: 0, deleted: true },
          ],
        }),
      ).toEqual(["- [ ] Trip", "  > line 1", "  > line 2", "  - [x] A ✅ 2026-12-05"]);
    });
  });

  describe("memos", () => {
    // @tg: verifies:: [[openspec:import#Memos#Memo without a folder]]
    it("writes a memo without a folder to 未分类", () => {
      const { ls, read } = importExport({ memos: [{ title: "Loose", content: "text" }] });
      expect(ls("时序/备忘录")).toEqual(["未分类"]);
      expect(read("时序/备忘录/未分类/Loose.md")).toBe("text\n");
    });

    // @tg: verifies:: [[openspec:import#Memos#Memo in a folder]]
    it("writes a memo to the folder it is in", () => {
      const { ls } = importExport({ folders: [{ id: "f1", folderName: "想法" }], memos: [{ title: "Plan", content: "x", folderId: "f1" }] });
      expect(ls("时序/备忘录/想法")).toEqual(["Plan.md"]);
    });

    // @tg: verifies:: [[openspec:import#Memos#Untitled memo]]
    it("names a memo with an empty title 无标题", () => {
      const { ls } = importExport({ memos: [{ title: "", content: "x" }] });
      expect(ls("时序/备忘录/未分类")).toEqual(["无标题.md"]);
    });

    // @tg: verifies:: [[openspec:import#Memos#Long or illegal title]]
    it("cleans a memo title and cuts it to 80 characters", () => {
      const { ls } = importExport({ memos: [{ title: "a/b" + "x".repeat(100), content: "x" }] });
      const [name] = ls("时序/备忘录/未分类");
      expect(name.startsWith("a_b")).toBe(true);
      expect(name.endsWith(".md")).toBe(true);
      expect(name.slice(0, -3).length).toBeLessThanOrEqual(80);
    });

    // @tg: verifies:: [[openspec:import#Memos#Summary]]
    // @tg: verifies:: [[openspec:import#Memos]]
    it("prints the numbers of tasks and memos written", () => {
      const { stdout } = importExport({
        categories: [WORK],
        records: Array.from({ length: 120 }, (_, i) => ({ todoClassifyId: "c1", shortTitle: `Task ${i}` })),
        memos: Array.from({ length: 15 }, (_, i) => ({ title: `Memo ${i}`, content: "x" })),
      });
      const summary = stdout.trim().split("\n").pop()!;
      expect(summary).toMatch(/\b120\b/);
      expect(summary).toMatch(/\b15\b/);
    });
  });
});
