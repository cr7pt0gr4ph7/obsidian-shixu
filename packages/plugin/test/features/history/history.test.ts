// Unit tests for the codecs of the deleted tasks file and the activity log (src/features/history)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { daysLeft, isExpired, normalizeFilePath, toRetention } from "#obsidian-plugin/features/history/file";
import { entriesOf, formatEntry, insertEntry, parseDeletedFile, serializeDeletedFile } from "#obsidian-plugin/features/history/deleted";
import { appendLogEntry, dropLogDays, formatLogEntry, logRecords, parseLogFile, serializeLogFile, type LogEntry } from "#obsidian-plugin/features/history/log";
import { revertKind } from "#obsidian-plugin/features/history/describe";
import { entriesAfter, followRenames, isDeletionOf } from "#obsidian-plugin/features/history/renames";

describe("history files", () => {
  describe("retention", () => {
    it.each([
      ["2026-12-20", "2026-11-19", "30", true],
      ["2026-12-20", "2026-11-20", "30", false],
      ["2026-12-20", "2026-12-12", "7", true],
      ["2026-12-20", "2025-01-10", "forever", false],
      ["2026-12-20", "2025-01-10", "off", false],
    ] as const)("on %s an entry of %s with %s days is expired: %s", (today, day, r, expired) => {
      expect(isExpired(day, today, r)).toBe(expired);
    });

    it("counts the days left", () => {
      expect(daysLeft("2026-12-17", "2026-12-20", "30")).toBe(27);
      expect(daysLeft("2026-12-17", "2026-12-20", "forever")).toBeNull();
    });

    it("reads unknown saved values as 30 days", () => {
      expect(toRetention("90")).toBe("90");
      expect(toRetention(12)).toBe("30");
      expect(toRetention(undefined)).toBe("30");
    });

    it.each([
      ["", ""],
      ["  ", ""],
      ["Projects/Deleted", "Projects/Deleted.md"],
      ["Projects/Deleted.md", "Projects/Deleted.md"],
      ["/Projects//Log", "Projects/Log.md"],
    ])("normalizes the path %j to %j", (input, out) => {
      expect(normalizeFilePath(input)).toBe(out);
    });
  });

  describe("deleted tasks file", () => {
    const FILE = [
      "# Deleted tasks",
      "",
      "## 2026-12-20 14:02",
      "list:: Work",
      "",
      "```markdown",
      "- [ ] Send invoice 📅 2026-12-21",
      "  > ask Kim",
      "```",
      "",
      "A paragraph of mine.",
      "",
      "## 2026-12-20 15:00",
      "list:: Work",
      "parent:: Send invoice",
      "",
      "```markdown",
      "- [ ] Attach timesheet",
      "```",
      "",
    ].join("\n");

    it("parses entries and keeps other text in place", () => {
      const file = parseDeletedFile(FILE);
      expect(entriesOf(file)).toEqual([
        { time: "2026-12-20 14:02", list: "Work", parent: null, lines: ["- [ ] Send invoice 📅 2026-12-21", "  > ask Kim"] },
        { time: "2026-12-20 15:00", list: "Work", parent: "Send invoice", lines: ["- [ ] Attach timesheet"] },
      ]);
      expect(serializeDeletedFile(file, "Deleted tasks")).toBe(FILE);
    });

    it("treats a heading without the entry's form as text", () => {
      const text = "# Deleted tasks\n\n## 2026-12-20 14:02\n\nJust a note.\n";
      const file = parseDeletedFile(text);
      expect(entriesOf(file)).toEqual([]);
      expect(serializeDeletedFile(file, "Deleted tasks")).toBe(text);
    });

    it("fences a block longer than the backticks inside it", () => {
      const out = formatEntry({ time: "2026-12-20 14:02", list: "Home", parent: null, lines: ["- [ ] a", "  > ````js", "  > ````"] });
      expect(out.split("\n").filter((l) => /^`+(markdown)?$/.test(l))).toEqual(["`````markdown", "`````"]);
      expect(entriesOf(parseDeletedFile(`# D\n\n${out}\n`))[0].lines).toEqual(["- [ ] a", "  > ````js", "  > ````"]);
    });

    it("inserts an entry in the order of the times", () => {
      const file = parseDeletedFile(FILE);
      insertEntry(file, { time: "2026-12-20 14:30", list: "Home", parent: null, lines: ["- [ ] b"] });
      expect(entriesOf(file).map((e) => e.time)).toEqual(["2026-12-20 14:02", "2026-12-20 14:30", "2026-12-20 15:00"]);
    });

    it("starts a new file with the heading", () => {
      const file = parseDeletedFile(null);
      file.blocks.push({ kind: "entry", entry: { time: "2026-12-20 14:02", list: "Home", parent: null, lines: ["- [ ] a"] } });
      expect(serializeDeletedFile(file, "Deleted tasks")).toBe("# Deleted tasks\n\n## 2026-12-20 14:02\nlist:: Home\n\n```markdown\n- [ ] a\n```\n");
    });
  });

  describe("activity log", () => {
    const entry = (e: Partial<LogEntry>): LogEntry => ({ time: "09:15", kind: "add", title: "a", count: null, fields: {}, tasks: [], ...e });

    it("round-trips titles and fields with quotes, backslashes and brackets", () => {
      const e = entry({ kind: "move", title: 'Say "hi" \\ [now]', fields: { from: "A]B", to: "C\\D" } });
      const lines = formatLogEntry(e);
      expect(lines).toEqual(['- 09:15 move "Say \\"hi\\" \\\\ [now]" [from:: A\\]B] [to:: C\\\\D]']);
      const parsed = parseLogFile(`# Log\n\n## 2026-12-05\n\n${lines.join("\n")}\n`);
      expect(parsed.days[0].lines.find((l) => l.kind === "entry")).toEqual({ kind: "entry", entry: e });
    });

    it("round-trips a batch entry with nested tasks", () => {
      const e = entry({ kind: "move", title: null, count: 2, fields: { to: "Work" }, tasks: [{ title: "a", fields: { from: "Home" } }, { title: 'b"', fields: { from: "Inbox" } }] });
      const text = `# Log\n\n## 2026-12-05\n\n${formatLogEntry(e).join("\n")}\n`;
      expect(text).toContain('- 09:15 move 2 tasks [to:: Work]\n  - "a" [from:: Home]\n  - "b\\"" [from:: Inbox]');
      const file = parseLogFile(text);
      expect(file.days[0].lines.find((l) => l.kind === "entry")).toEqual({ kind: "entry", entry: e });
      expect(serializeLogFile(file, "Log")).toBe(text);
      expect(logRecords(e)).toEqual([
        { title: "a", fields: { to: "Work", from: "Home" } },
        { title: 'b"', fields: { to: "Work", from: "Inbox" } },
      ]);
    });

    it("appends to today's day or starts it, and keeps text below the entries", () => {
      const file = parseLogFile('# Log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n\nMy note.\n');
      appendLogEntry(file, "2026-12-05", entry({ time: "10:00", title: "b" }));
      appendLogEntry(file, "2026-12-06", entry({ time: "08:00", title: "c" }));
      expect(serializeLogFile(file, "Log")).toBe(
        '# Log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n\nMy note.\n- 10:00 add "b"\n\n## 2026-12-06\n\n- 08:00 add "c"\n'
      );
    });

    it("drops expired days, keeping a day's own text", () => {
      const file = parseLogFile('# Log\n\n## 2026-11-01\n\n- 09:00 add "a"\n\n## 2026-11-02\n\n- 09:00 add "b"\n\nKeep me.\n\n## 2026-12-05\n\n- 09:00 add "c"\n');
      dropLogDays(file, (d) => d < "2026-12-01");
      expect(serializeLogFile(file, "Log")).toBe('# Log\n\n## 2026-11-02\n\nKeep me.\n\n## 2026-12-05\n\n- 09:00 add "c"\n');
    });

    it.each([
      [entry({ kind: "reschedule", fields: { list: "W", from: "2026-12-18", to: "2026-12-21" } }), "date"],
      [entry({ kind: "complete", fields: { list: "W", from: "open", to: "done" } }), "status"],
      [entry({ kind: "complete", fields: { list: "W", from: "open", to: "done", next: "2026-12-06" } }), null],
      [entry({ kind: "move", fields: { from: "A", to: "B" } }), "list"],
      [entry({ kind: "add", fields: { list: "W" } }), null],
      [entry({ kind: "delete-list", title: "Old", fields: { tasks: "3" } }), null],
    ] as const)("knows what Revert sets back (%#)", (e, kind) => {
      expect(revertKind(e)).toBe(kind);
    });

    // @tg: verifies:: [[openspec:activity-log#Logging changes#Every undoable change]]
    it("has no store operation that adds an undo step without logging its change", () => {
      const source = readFileSync("src/store.ts", "utf8");
      const methods = source.split(/\n {2}}\n/).filter((m) => m.includes("this.pushUndo("));
      expect(methods.length).toBeGreaterThan(30);
      const silent = methods
        // A call of `this.log`, or a change (`{ kind: … }`) given to each `pushUndo`
        .filter((m) => !m.includes("this.log(") && m.split("this.pushUndo(").slice(1).some((call) => !call.slice(0, call.indexOf(";\n")).includes("{ kind")))
        .map((m) => /(?:async|private) (?:async )?(\w+)\(/.exec(m)?.[1]);
      expect(silent).toEqual([]);
    });
  });
});

describe("lists renamed since", () => {
  const day = (d: string, ...lines: string[]) => `## ${d}\n\n${lines.join("\n")}\n`;
  const days = (...parts: string[]) => parseLogFile(["# Activity log", ...parts].join("\n\n")).days;
  const now = (log: ReturnType<typeof days>, at: { day: string; time: string }, name: string) => followRenames(entriesAfter(log, { ...at, is: () => false }), name);

  // @tg: verifies:: [[openspec:activity-log#Lists renamed since]]
  it("follows the renames after a time, also over days, and none before", () => {
    const log = days(day("2026-12-18", '- 09:00 rename-list "Work" [from:: Old]'), day("2026-12-19", '- 10:00 rename-list "Job" [from:: Work]'), day("2026-12-20", '- 08:00 rename-list "Office" [from:: Job]'));
    expect(now(log, { day: "2026-12-18", time: "09:30" }, "Work")).toBe("Office");
    expect(now(log, { day: "2026-12-19", time: "10:01" }, "Job")).toBe("Office");
    expect(now(log, { day: "2026-12-19", time: "10:01" }, "Work")).toBe("Work");
    expect(now(log, { day: "2026-12-21", time: "10:00" }, "Job")).toBe("Job");
    expect(now(log, { day: "2026-12-18", time: "08:00" }, "Old")).toBe("Office");
  });

  // @tg: verifies:: [[openspec:activity-log#Lists renamed since]]
  it("starts after the entry itself when a rename has the same minute", () => {
    const log = days(day("2026-12-18", '- 09:00 rename-list "Work" [from:: Home]', '- 09:00 delete "a" [list:: Home]', '- 09:00 rename-list "Family" [from:: Home]'));
    expect(followRenames(entriesAfter(log, { day: "2026-12-18", time: "09:00", is: isDeletionOf("a", "Home") }), "Home")).toBe("Family");
  });

  // @tg: verifies:: [[openspec:activity-log#Lists renamed since]]
  it("stops at a deletion of the list and goes on once that is undone", () => {
    const deleted = ['- 09:00 delete-list "A" [tasks:: 1]', '- 09:01 add-list "A"', '- 09:02 rename-list "B" [from:: A]'];
    const at = { day: "2026-12-18", time: "08:00" };
    expect(now(days(day(at.day, ...deleted)), at, "A")).toBe("A");
    expect(now(days(day(at.day, ...deleted, '- 09:03 undo "A" [of:: delete-list]', '- 09:04 rename-list "C" [from:: A]')), at, "A")).toBe("C");
    expect(now(days(day(at.day, deleted[0], deleted[1], '- 09:03 undo "A" [of:: delete-list] [list:: A 2]')), at, "A")).toBe("A 2");
  });
});
