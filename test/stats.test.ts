import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../src/settings";
import { computeStats } from "../src/stats";
import { parseMarkdown, TaskStore } from "../src/store";

// A Saturday; the week starts on Monday 2026-11-30
const NOW = "2026-12-05";

const makeStore = (lists: Record<string, string>) => {
  const store = new TaskStore({} as never, () => DEFAULT_SETTINGS);
  store.lists = Object.entries(lists).map(([name, md]) => ({ name, path: `T/${name}.md`, frontmatter: "", preamble: "", tasks: parseMarkdown(md, name + ":") })) as never;
  return store;
};

const store = makeStore({
  A: "- [x] done today ✅ 2026-12-05\n- [x] done yesterday ✅ 2026-12-04\n- [ ] due today 📅 2026-12-05 [重要::是] [紧急::是]\n",
  B: "- [x] done last week ✅ 2026-11-25\n- [ ] overdue 📅 2026-12-01\n- [ ] important [重要::是]\n",
});

describe("computeStats", () => {
  const s = computeStats(store, 14, NOW);

  it("computes the KPI values", () => {
    expect(s.kpis.map((k) => [k.tone, k.value])).toEqual([
      ["green", "1"],
      ["purple", "2"],
      ["orange", expect.stringContaining("2")],
      ["blue", "3"],
    ]);
    // 1 of 3 tasks due today done
    expect(s.kpis[0].sub).toContain("33");
  });

  it("counts open tasks by quadrant", () => {
    expect(s.quadrants.map((q) => [q.count, q.pct])).toEqual([
      [1, 33],
      [1, 33],
      [0, 0],
      [1, 33],
    ]);
  });

  it("builds the trend ending today", () => {
    expect(s.trend).toHaveLength(14);
    expect(s.trend.at(-1)).toMatchObject({ date: NOW, count: 1, showValue: true, height: "100%", label: "12/5" });
    expect(s.trend.at(-3)).toMatchObject({ date: "2026-12-03", count: 0, showValue: false, height: "4px" });
    expect(s.trend.every((d) => d.label)).toBe(true);
  });

  it("labels only every fifth day on the 30-day trend", () => {
    const t = computeStats(store, 30, NOW).trend;
    expect(t).toHaveLength(30);
    expect(t.filter((d) => d.label).map((d) => d.date)).toEqual(["2026-11-10", "2026-11-15", "2026-11-20", "2026-11-25", "2026-11-30", "2026-12-05"]);
  });

  it("summarizes each list", () => {
    expect(s.lists.map((l) => [l.name, l.open, l.done30, l.done, l.pct])).toEqual([
      ["A", 1, 2, 2, 67],
      ["B", 2, 1, 1, 33],
    ]);
  });

  it("lists this week's completed tasks by day, newest first", () => {
    expect(s.log.map((d) => [d.date, d.items.map((i) => i.title)])).toEqual([
      ["2026-12-05", ["done today"]],
      ["2026-12-04", ["done yesterday"]],
    ]);
  });

  it("keeps the streak while nothing is done today yet", () => {
    const streak = (now: string) => computeStats(store, 14, now).kpis[2].value;
    expect(streak("2026-12-06")).toBe(streak(NOW));
  });
});
