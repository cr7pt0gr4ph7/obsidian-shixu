// Unit tests of the timeline's placement helper (src/view/boards/timeline.ts) and of TaskStore.dropInTimeline
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TFile } from "obsidian";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { TaskStore } from "#obsidian-plugin/store";
import { setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { buildTimeline, placeInHours, timelineHour } from "#obsidian-plugin/view/boards/timeline";

function memoryVault(written: Map<string, string>) {
  const file = (path: string) => Object.assign(new TFile(), { path });
  return {
    getAbstractFileByPath: (p: string) => (written.has(p) ? file(p) : null),
    createFolder: async () => {},
    create: async (p: string, t: string) => void written.set(p, t),
    modify: async (f: TFile, t: string) => void written.set(f.path, t),
    read: async (f: TFile) => written.get(f.path) ?? "",
    process: async (f: TFile, fn: (data: string) => string) => {
      const next = fn(written.get(f.path) ?? "");
      written.set(f.path, next);
      return next;
    },
  };
}

const rows = (md: string) => parseMarkdown(md, "L:").map((task) => ({ task }));
const titles = (rs: { task: TaskNode }[]) => rs.map((r) => r.task.title);

describe("timeline placement", () => {
  it("clamps hours to 07:00 and 23:00", () => {
    expect(["06:30", "07:00", "12:59", "23:45", "00:10", "x"].map(timelineHour)).toEqual([7, 7, 12, 23, 7, 7]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Timeline hours#Several events in one hour]]
  it("splits untimed tasks from the hours and orders an hour's tasks by time", () => {
    const { untimed, hours } = placeInHours(rows("- [ ] a 📅 2026-12-19\n- [ ] late ⏰ 09:40\n- [ ] early ⏰ 09:10\n- [ ] b\n- [ ] night ⏰ 23:30"));
    expect(titles(untimed)).toEqual(["a", "b"]);
    expect(hours.map((h) => h.label)).toEqual(Array.from({ length: 17 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`));
    expect(titles(hours[2].items)).toEqual(["early", "late"]);
    expect(titles(hours[16].items)).toEqual(["night"]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Multi-day bars]]
  it("turns untimed multi-day tasks into bars on separate lanes, keeping an overdue one outside its range a chip", () => {
    const md = "- [ ] trip 🛫 2026-12-14 📅 2026-12-16\n- [ ] fair 🛫 2026-12-15 📅 2026-12-22\n- [ ] later 🛫 2026-12-18 📅 2026-12-19\n- [ ] single 📅 2026-12-15";
    const all = rows(md);
    const days = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"].map((d) => ({
      d,
      // trip is shown on 2026-12-19 as an overdue task as well
      rows: all.filter((r) => {
        const t = r.task;
        const covers = t.startDate ? d >= t.startDate && d <= t.due! : t.due === d;
        return covers || (d === "2026-12-19" && t.title === "trip");
      }),
    }));
    const { bars, lanes, columns } = buildTimeline(days);
    expect(bars.map((b) => [b.row.task.title, b.first, b.last, b.lane, b.before, b.after])).toEqual([
      ["trip", 0, 2, 0, false, false],
      ["fair", 1, 6, 1, false, true],
      ["later", 4, 5, 0, false, false],
    ]);
    expect(lanes).toBe(2);
    expect(titles(columns[1].chips)).toEqual(["single"]);
    expect(titles(columns[5].chips)).toEqual(["trip"]);
  });
});

describe("TaskStore.dropInTimeline", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-14T08:00:00"), toFake: ["Date"] });
    setFieldNames({ ...ENGLISH_FIELD_NAMES });
  });
  afterEach(() => vi.useRealTimers());

  const setup = (md: string) => {
    const written = new Map<string, string>();
    const store = new TaskStore({ vault: memoryVault(written) } as never, () => DEFAULT_SETTINGS);
    store.lists = [{ name: "L", path: "T/L.md", frontmatter: "", preamble: "", tasks: parseMarkdown(md, "L:") }] as never;
    const first = () => store.lists[0].tasks[0];
    const line = async () => {
      await store.whenSaved();
      return (written.get("T/L.md") ?? "").split("\n")[2];
    };
    return { store, written, first, line };
  };

  // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Move to another day and hour]]
  it("sets the day and the full hour", async () => {
    const { store, first, line } = setup("- [ ] Dentist 📅 2026-12-15 ⏰ 10:20\n");
    expect(await store.dropInTimeline(first().id, "2026-12-17", 14, "2026-12-15")).toBe(1);
    expect(await line()).toBe("- [ ] Dentist 📅 2026-12-17 ⏰ 14:00 [postponed::2]");
  });

  // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Same hour on another day keeps the minutes]]
  it("keeps the minutes within the same hour", async () => {
    const { store, first, line } = setup("- [ ] Dentist 📅 2026-12-15 ⏰ 10:20\n");
    await store.dropInTimeline(first().id, "2026-12-14", 10, "2026-12-15");
    expect(await line()).toBe("- [ ] Dentist 📅 2026-12-14 ⏰ 10:20");
  });

  // @tg: verifies:: [[openspec:planning-boards#Timeline drops#Drop on the all-day strip removes the time]]
  it("removes the time on the strip", async () => {
    const { store, first, line } = setup("- [ ] Dentist 📅 2026-12-15 ⏰ 10:20\n");
    await store.dropInTimeline(first().id, "2026-12-15", null, "2026-12-15");
    expect(await line()).toBe("- [ ] Dentist 📅 2026-12-15");
  });

  // @tg: verifies:: [[openspec:planning-boards#Timeline drops]]
  it("keeps the postponed count when only the time changes", async () => {
    const { store, first, line } = setup("- [ ] a 📅 2026-12-16 ⏰ 09:00 [postponed::3]\n");
    await store.dropInTimeline(first().id, "2026-12-16", 15, "2026-12-16");
    expect(await line()).toBe("- [ ] a 📅 2026-12-16 ⏰ 15:00 [postponed::3]");
  });

  // @tg: verifies:: [[openspec:planning-boards#Timeline drops#No reordering in the strip]]
  it("writes nothing when nothing changes", async () => {
    const { store, first, written } = setup("- [ ] a 📅 2026-12-16 ⏰ 09:40\n");
    expect(await store.dropInTimeline(first().id, "2026-12-16", 9, "2026-12-16")).toBe(0);
    await store.whenSaved();
    expect(written.size).toBe(0);
    expect(store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:planning-boards#Shelf in the board layout#Drop from the shelf]]
  it("moves a shelved multi-day task dropped from the shelf, unshelves it and records one undo step", async () => {
    const { store, first, line } = setup("- [ ] t 🛫 2026-12-14 📅 2026-12-15 ⏰ 10:20 [shelved::yes]\n");
    await store.dropInTimeline(first().id, "2026-12-18", 13, null);
    expect(await line()).toBe("- [ ] t 🛫 2026-12-17 📅 2026-12-18 ⏰ 13:00 [postponed::3]");
    expect(store.canUndo).toBe(true);
    expect(store.lastUndoLabel).toContain("t");
  });

  // @tg: verifies:: [[openspec:planning-boards#Dropping a multi-day task in the timeline#Multi-day task moves as a whole]]
  it("moves a multi-day task by the days between the columns when dragged from one of its days", async () => {
    const { store, first, line } = setup("- [ ] Trip 🛫 2026-12-14 📅 2026-12-16\n");
    await store.dropInTimeline(first().id, "2026-12-17", null, "2026-12-15");
    expect(await line()).toMatch(/^- \[ \] Trip 🛫 2026-12-16 📅 2026-12-18/);
  });

  // @tg: verifies:: [[openspec:planning-boards#Dropping a multi-day task in the timeline#Overdue multi-day task]]
  it("gives a multi-day task dragged from outside its range the drop day, moving its start along", async () => {
    const { store, first, line } = setup("- [ ] Draft 🛫 2026-12-10 📅 2026-12-11\n");
    await store.dropInTimeline(first().id, "2026-12-15", null, "2026-12-14");
    expect(await line()).toMatch(/^- \[ \] Draft 🛫 2026-12-14 📅 2026-12-15/);
  });

  // @tg: verifies:: [[openspec:planning-boards#Shelf in the board layout#Drop from the shelf]]
  it("takes a shelved task off the shelf, also on its own date", async () => {
    const { store, first, line } = setup("- [ ] b 📅 2026-12-18 [shelved::yes]\n");
    await store.dropInTimeline(first().id, "2026-12-18", 11, null);
    expect(await line()).toBe("- [ ] b 📅 2026-12-18 ⏰ 11:00");
  });
});
